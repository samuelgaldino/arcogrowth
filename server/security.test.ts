import test from 'node:test';
import assert from 'node:assert/strict';
import type { Request, Response } from 'express';
import {
  resolveJwtSecret,
  isValidEmail,
  parsePositiveIntId,
  sanitizeSafeUrl,
  hasValidImageMagicBytes,
  buildAllowedOrigins,
  isAllowedCorsOrigin,
  createRateLimiter,
  escapeHtml,
} from './security.ts';

test('resolveJwtSecret uses configured secret when >= 16 chars and falls back to ephemeral random key otherwise', () => {
  const configured = resolveJwtSecret('super-strong-secret-key-value');
  assert.equal(configured.isEphemeral, false);
  assert.equal(configured.secret, 'super-strong-secret-key-value');

  const short = resolveJwtSecret('too-short');
  assert.equal(short.isEphemeral, true);
  assert.equal(short.secret.length, 64);

  const missing1 = resolveJwtSecret(undefined);
  const missing2 = resolveJwtSecret('');
  assert.equal(missing1.isEphemeral, true);
  assert.equal(missing2.isEphemeral, true);
  assert.notEqual(missing1.secret, missing2.secret);
});

test('isValidEmail validates format and length bounds', () => {
  assert.equal(isValidEmail('user@example.com'), true);
  assert.equal(isValidEmail('  aluno@dominio.com.br  '), true);
  assert.equal(isValidEmail('invalid-email'), false);
  assert.equal(isValidEmail('a@b'), false);
  assert.equal(isValidEmail('user@domain.'), false);
  assert.equal(isValidEmail(''), false);
  assert.equal(isValidEmail(123), false);
});

test('parsePositiveIntId accepts only positive safe integers', () => {
  assert.equal(parsePositiveIntId('1'), 1);
  assert.equal(parsePositiveIntId('42'), 42);
  assert.equal(parsePositiveIntId(7), 7);
  assert.equal(parsePositiveIntId('0'), null);
  assert.equal(parsePositiveIntId('-5'), null);
  assert.equal(parsePositiveIntId('12abc'), null);
  assert.equal(parsePositiveIntId('1; DROP TABLE users'), null);
  assert.equal(parsePositiveIntId(null), null);
});

test('sanitizeSafeUrl blocks dangerous protocols, protocol-relative URLs, and control characters', () => {
  assert.equal(sanitizeSafeUrl('https://example.com/curso'), 'https://example.com/curso');
  assert.equal(sanitizeSafeUrl('http://localhost:3000/test'), 'http://localhost:3000/test');
  assert.equal(sanitizeSafeUrl(''), '');
  assert.equal(sanitizeSafeUrl('   '), '');

  assert.equal(sanitizeSafeUrl('/biblioteca', { allowRelative: true }), '/biblioteca');
  assert.equal(sanitizeSafeUrl('/biblioteca', { allowRelative: false }), null);
  assert.equal(sanitizeSafeUrl('//evil.example/phish', { allowRelative: true }), null);

  assert.equal(sanitizeSafeUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeSafeUrl('JAVASCRIPT:alert(1)'), null);
  assert.equal(sanitizeSafeUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(sanitizeSafeUrl('vbscript:msgbox(1)'), null);
  assert.equal(sanitizeSafeUrl('https://example.com/\nheader'), null);
});

test('hasValidImageMagicBytes accepts genuine image headers and rejects spoofed payloads', () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
  assert.equal(hasValidImageMagicBytes(png, 'image/png'), true);
  assert.equal(hasValidImageMagicBytes(png, 'image/jpeg'), false);

  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
  assert.equal(hasValidImageMagicBytes(jpeg, 'image/jpeg'), true);

  const gif = Buffer.from('GIF89a\x01\x00\x01\x00\x00\x00', 'ascii');
  assert.equal(hasValidImageMagicBytes(gif, 'image/gif'), true);

  const webp = Buffer.concat([Buffer.from('RIFF', 'ascii'), Buffer.alloc(4), Buffer.from('WEBP', 'ascii')]);
  assert.equal(hasValidImageMagicBytes(webp, 'image/webp'), true);

  const avif = Buffer.concat([Buffer.alloc(4), Buffer.from('ftypavif', 'ascii')]);
  assert.equal(hasValidImageMagicBytes(avif, 'image/avif'), true);

  const fakeHtml = Buffer.from('<html><script>alert(1)</script></html>', 'utf8');
  assert.equal(hasValidImageMagicBytes(fakeHtml, 'image/png'), false);
  assert.equal(hasValidImageMagicBytes(fakeHtml, 'image/svg+xml'), false);

  const tiny = Buffer.from([0x89, 0x50, 0x4e]);
  assert.equal(hasValidImageMagicBytes(tiny, 'image/png'), false);
});

test('buildAllowedOrigins and isAllowedCorsOrigin allow configured and same-host origins only', () => {
  const prodOrigins = buildAllowedOrigins('https://app.exemplo.com/dashboard', true);
  assert.equal(prodOrigins.has('https://app.exemplo.com'), true);
  assert.equal(prodOrigins.has('http://localhost:3000'), false);

  assert.equal(isAllowedCorsOrigin(undefined, 'app.exemplo.com', prodOrigins), true);
  assert.equal(isAllowedCorsOrigin('https://app.exemplo.com', 'app.exemplo.com', prodOrigins), true);
  assert.equal(isAllowedCorsOrigin('https://evil.example', 'app.exemplo.com', prodOrigins), false);

  const devOrigins = buildAllowedOrigins(undefined, false);
  assert.equal(isAllowedCorsOrigin('http://localhost:3000', 'localhost:3000', devOrigins), true);
  assert.equal(isAllowedCorsOrigin('https://evil.example', 'localhost:3000', devOrigins), false);
});

test('createRateLimiter enforces maxRequests and sets Retry-After on HTTP 429', () => {
  const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 2 });

  const makeReq = (ip: string) =>
    ({ ip, socket: { remoteAddress: ip } }) as unknown as Request;

  const makeRes = () => {
    const headers: Record<string, string> = {};
    let statusCode = 200;
    let body: unknown;
    const res = {
      setHeader(key: string, val: string) {
        headers[key] = val;
      },
      status(code: number) {
        statusCode = code;
        return res;
      },
      json(payload: unknown) {
        body = payload;
        return res;
      },
      get statusCode() {
        return statusCode;
      },
      get headers() {
        return headers;
      },
      get body() {
        return body;
      },
    };
    return res as unknown as Response & {
      statusCode: number;
      headers: Record<string, string>;
      body: unknown;
    };
  };

  let passed = 0;
  const r1 = makeRes();
  limiter(makeReq('10.0.0.1'), r1, () => { passed += 1; });
  const r2 = makeRes();
  limiter(makeReq('10.0.0.1'), r2, () => { passed += 1; });
  const r3 = makeRes();
  limiter(makeReq('10.0.0.1'), r3, () => { passed += 1; });

  assert.equal(passed, 2);
  assert.equal(r3.statusCode, 429);
  assert.ok(Number(r3.headers['Retry-After']) >= 1);

  // Different IP is unaffected
  const other = makeRes();
  limiter(makeReq('10.0.0.2'), other, () => { passed += 1; });
  assert.equal(passed, 3);
});

test('escapeHtml neutralizes special HTML characters', () => {
  assert.equal(
    escapeHtml('<a href="x" onclick=\'y\'>&</a>'),
    '&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;&lt;/a&gt;'
  );
});
