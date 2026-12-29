import test from 'node:test';
import assert from 'node:assert/strict';
import type { Request, Response } from 'express';
import {
  resolveJwtSecret,
  isValidEmail,
  parsePositiveIntId,
  sanitizeSafeUrl,
  sanitizeVideoUrlOrIframe,
  hasValidImageMagicBytes,
  buildAllowedOrigins,
  isAllowedCorsOrigin,
  createRateLimiter,
  escapeHtml,
  validateStrongPassword,
  hashResetToken,
  parseCookies,
  serializeSessionCookie,
  clearSessionCookie,
  extractBearerToken,
  extractRequestToken,
  isTrustedCsrfRequest,
  buildContentSecurityPolicy,
  buildEmailIpKey,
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

test('createRateLimiter enforces maxRequests and supports custom keyFn (IP + email)', () => {
  const limiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 2,
    keyFn: buildEmailIpKey,
  });

  const makeReq = (ip: string, email?: string) =>
    ({ ip, socket: { remoteAddress: ip }, body: email ? { email } : {} }) as unknown as Request;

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
  limiter(makeReq('10.0.0.1', 'a@exemplo.com'), makeRes(), () => { passed += 1; });
  limiter(makeReq('10.0.0.1', 'A@EXEMPLO.COM'), makeRes(), () => { passed += 1; });
  const blocked = makeRes();
  limiter(makeReq('10.0.0.1', 'a@exemplo.com'), blocked, () => { passed += 1; });

  assert.equal(passed, 2);
  assert.equal(blocked.statusCode, 429);
  assert.ok(Number(blocked.headers['Retry-After']) >= 1);

  // Different email on same IP has its own bucket
  limiter(makeReq('10.0.0.1', 'b@exemplo.com'), makeRes(), () => { passed += 1; });
  assert.equal(passed, 3);
});

test('escapeHtml neutralizes special HTML characters', () => {
  assert.equal(
    escapeHtml('<a href="x" onclick=\'y\'>&</a>'),
    '&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;&lt;/a&gt;'
  );
});

test('validateStrongPassword enforces min length 8 and rejects weak/blank passwords', () => {
  assert.equal(validateStrongPassword('Arco@2026!').ok, true);
  assert.equal(validateStrongPassword('1234567').ok, false);
  assert.equal(validateStrongPassword('12345678').ok, false);
  assert.equal(validateStrongPassword('senha123').ok, false);
  assert.equal(validateStrongPassword('        ').ok, false);
  assert.equal(validateStrongPassword('a'.repeat(129)).ok, false);
  assert.equal(validateStrongPassword(null).ok, false);
});

test('hashResetToken produces deterministic 64-char SHA-256 hex digest different from input', () => {
  const raw = 'a'.repeat(64);
  const hashed = hashResetToken(raw);
  assert.equal(hashed.length, 64);
  assert.match(hashed, /^[a-f0-9]{64}$/);
  assert.notEqual(hashed, raw);
  assert.equal(hashed, hashResetToken(raw));
});

test('cookie serialization, clearing, parsing, and token extraction work safely', () => {
  const prodCookie = serializeSessionCookie('jwt.abc.def', true);
  assert.ok(prodCookie.includes('arco_session=jwt.abc.def'));
  assert.ok(prodCookie.includes('HttpOnly'));
  assert.ok(prodCookie.includes('SameSite=None'));
  assert.ok(prodCookie.includes('Secure'));
  assert.ok(prodCookie.includes('Partitioned'));

  const devCookie = serializeSessionCookie('jwt.abc.def', false);
  assert.ok(devCookie.includes('HttpOnly'));
  assert.ok(devCookie.includes('SameSite=Lax'));
  assert.ok(!devCookie.includes('Secure'));

  const cleared = clearSessionCookie(true);
  assert.ok(cleared.includes('Max-Age=0'));
  assert.ok(cleared.includes('HttpOnly'));

  const parsed = parseCookies('foo=bar; arco_session=tok%2E123; bad=%E0%A4%A');
  assert.equal(parsed.foo, 'bar');
  assert.equal(parsed.arco_session, 'tok.123');
  assert.equal(parsed.bad, '%E0%A4%A');

  assert.equal(extractBearerToken('Bearer null'), null);
  assert.equal(extractBearerToken('Bearer cookie'), null);
  assert.equal(extractBearerToken('Bearer undefined'), null);
  assert.equal(extractBearerToken('Bearer real.jwt.token'), 'real.jwt.token');

  const reqWithSentinelAndCookie = {
    headers: { authorization: 'Bearer cookie', cookie: 'arco_session=cookie.jwt.token' },
  } as unknown as Request;
  assert.deepEqual(extractRequestToken(reqWithSentinelAndCookie), {
    token: 'cookie.jwt.token',
    source: 'cookie',
  });

  const reqWithRealBearer = {
    headers: { authorization: 'Bearer api.jwt.token', cookie: 'arco_session=cookie.jwt.token' },
  } as unknown as Request;
  assert.deepEqual(extractRequestToken(reqWithRealBearer), {
    token: 'api.jwt.token',
    source: 'bearer',
  });
});

test('isTrustedCsrfRequest blocks cross-site state changes and allows safe/same-origin requests', () => {
  const allowed = buildAllowedOrigins('https://app.exemplo.com', true);

  assert.equal(
    isTrustedCsrfRequest({
      method: 'GET',
      origin: 'https://evil.example',
      referer: undefined,
      secFetchSite: 'cross-site',
      requestHost: 'app.exemplo.com',
      allowedOrigins: allowed,
    }),
    true
  );

  assert.equal(
    isTrustedCsrfRequest({
      method: 'POST',
      origin: 'https://evil.example',
      referer: undefined,
      secFetchSite: 'cross-site',
      requestHost: 'app.exemplo.com',
      allowedOrigins: allowed,
    }),
    false
  );

  assert.equal(
    isTrustedCsrfRequest({
      method: 'POST',
      origin: undefined,
      referer: 'https://evil.example/form',
      secFetchSite: undefined,
      requestHost: 'app.exemplo.com',
      allowedOrigins: allowed,
    }),
    false
  );

  assert.equal(
    isTrustedCsrfRequest({
      method: 'POST',
      origin: undefined,
      referer: undefined,
      secFetchSite: 'cross-site',
      requestHost: 'app.exemplo.com',
      allowedOrigins: allowed,
    }),
    false
  );

  assert.equal(
    isTrustedCsrfRequest({
      method: 'POST',
      origin: 'https://app.exemplo.com',
      referer: undefined,
      secFetchSite: 'same-origin',
      requestHost: 'app.exemplo.com',
      allowedOrigins: allowed,
    }),
    true
  );

  assert.equal(
    isTrustedCsrfRequest({
      method: 'POST',
      origin: 'https://app-behind-proxy.example',
      referer: undefined,
      secFetchSite: 'same-origin',
      requestHost: 'localhost:3000',
      allowedOrigins: allowed,
    }),
    true
  );
});

test('sanitizeVideoUrlOrIframe extracts safe iframe src URLs and rejects unsafe schemes', () => {
  assert.equal(
    sanitizeVideoUrlOrIframe('<iframe src="https://player.vimeo.com/video/123456" allowfullscreen></iframe>'),
    'https://player.vimeo.com/video/123456'
  );
  assert.equal(
    sanitizeVideoUrlOrIframe('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
  );
  assert.equal(
    sanitizeVideoUrlOrIframe('<iframe src="javascript:alert(1)"></iframe>'),
    null
  );
  assert.equal(sanitizeVideoUrlOrIframe(''), '');
});

test('buildContentSecurityPolicy sets safe baseline directives and allows video embeds', () => {
  const prod = buildContentSecurityPolicy(true);
  assert.ok(prod.includes("object-src 'none'"));
  assert.ok(prod.includes("base-uri 'self'"));
  assert.ok(prod.includes("script-src 'self' 'unsafe-inline' https://www.youtube.com https://s.ytimg.com"));
  assert.ok(prod.includes("frame-src 'self' https:"));
  assert.ok(prod.includes("img-src 'self' data: blob: https:"));
  assert.ok(!prod.includes('unsafe-eval'));
  assert.ok(!prod.includes('frame-ancestors'));

  const dev = buildContentSecurityPolicy(false);
  assert.ok(dev.includes("'unsafe-eval'"));
  assert.ok(dev.includes('https://www.youtube.com'));
  assert.ok(dev.includes('https://s.ytimg.com'));
});
