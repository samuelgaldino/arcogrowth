import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

const SAFE_URL_PROTOCOLS = new Set(['http:', 'https:']);

export function resolveJwtSecret(envValue?: string): { secret: string; isEphemeral: boolean } {
  const trimmed = typeof envValue === 'string' ? envValue.trim() : '';
  if (trimmed.length >= 16) {
    return { secret: trimmed, isEphemeral: false };
  }
  return { secret: crypto.randomBytes(32).toString('hex'), isEphemeral: true };
}

export function isValidEmail(email: unknown): email is string {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (trimmed.length < 5 || trimmed.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function parsePositiveIntId(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isSafeInteger(raw) && raw > 0) return raw;
  if (typeof raw !== 'string' || !/^\d+$/.test(raw.trim())) return null;
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function sanitizeSafeUrl(raw: unknown, options: { allowRelative?: boolean } = {}): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Block control chars or protocol-relative URLs (//evil.com)
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return null;

  if (trimmed.startsWith('/')) {
    if (!options.allowRelative || trimmed.startsWith('//')) return null;
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (!SAFE_URL_PROTOCOLS.has(parsed.protocol)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeVideoUrlOrIframe(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const iframeMatch = trimmed.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  const candidate = iframeMatch && iframeMatch[1] ? iframeMatch[1].trim() : trimmed;
  return sanitizeSafeUrl(candidate, { allowRelative: true });
}

export function hasValidImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;

  switch (mimeType) {
    case 'image/png':
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    case 'image/jpeg':
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case 'image/gif': {
      const header = buffer.subarray(0, 6).toString('ascii');
      return header === 'GIF87a' || header === 'GIF89a';
    }
    case 'image/webp': {
      const riff = buffer.subarray(0, 4).toString('ascii');
      const webp = buffer.subarray(8, 12).toString('ascii');
      return riff === 'RIFF' && webp === 'WEBP';
    }
    case 'image/avif': {
      const ftyp = buffer.subarray(4, 8).toString('ascii');
      const brand = buffer.subarray(8, 12).toString('ascii');
      return ftyp === 'ftyp' && (brand === 'avif' || brand === 'avis' || brand === 'mif1' || brand === 'msf1');
    }
    default:
      return false;
  }
}

export function buildAllowedOrigins(appUrl?: string, isProduction = false): Set<string> {
  const allowed = new Set<string>();
  if (appUrl) {
    try {
      allowed.add(new URL(appUrl.trim()).origin);
    } catch {
      // Ignore malformed APP_URL
    }
  }
  if (!isProduction) {
    allowed.add('http://localhost:3000');
    allowed.add('http://127.0.0.1:3000');
    allowed.add('http://localhost:5173');
    allowed.add('http://127.0.0.1:5173');
  }
  return allowed;
}

export function isAllowedCorsOrigin(
  origin: string | undefined,
  requestHost: string | undefined,
  allowedOrigins: Set<string>
): boolean {
  // Non-browser or same-origin requests without Origin header
  if (!origin) return true;
  if (allowedOrigins.has(origin)) return true;

  if (requestHost) {
    try {
      const originUrl = new URL(origin);
      if (originUrl.host === requestHost) return true;
    } catch {
      return false;
    }
  }
  return false;
}

export const SESSION_COOKIE_NAME = 'arco_session';
const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days

const COMMON_WEAK_PASSWORDS = new Set([
  '12345678',
  '123456789',
  '1234567890',
  '87654321',
  '00000000',
  '11111111',
  'password',
  'password1',
  'senha123',
  'senha1234',
  'qwerty123',
  'abc12345',
  'admin123',
  'admin1234',
  'arcogrowth',
]);

export function validateStrongPassword(password: unknown): { ok: boolean; error?: string } {
  if (typeof password !== 'string') {
    return { ok: false, error: 'A senha deve ter entre 8 e 128 caracteres.' };
  }
  if (password.length < 8 || password.length > 128) {
    return { ok: false, error: 'A senha deve ter entre 8 e 128 caracteres.' };
  }
  if (!password.trim()) {
    return { ok: false, error: 'A senha não pode conter apenas espaços.' };
  }
  if (COMMON_WEAK_PASSWORDS.has(password.toLowerCase())) {
    return { ok: false, error: 'Escolha uma senha menos comum e mais segura.' };
  }
  return { ok: true };
}

export function hashResetToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;

  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const rawValue = part.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawValue);
    } catch {
      cookies[key] = rawValue;
    }
  }
  return cookies;
}

export function serializeSessionCookie(token: string, isSecure: boolean): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  ];
  if (isSecure) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  return parts.join('; ');
}

export function clearSessionCookie(isSecure: boolean): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'HttpOnly',
    'Path=/',
    'Max-Age=0',
  ];
  if (isSecure) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  return parts.join('; ');
}

export function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader || typeof authHeader !== 'string') return null;
  if (!authHeader.startsWith('Bearer ')) return null;
  const candidate = authHeader.slice(7).trim();
  if (!candidate || candidate === 'null' || candidate === 'undefined' || candidate === 'cookie') {
    return null;
  }
  return candidate;
}

export function extractRequestToken(req: Request): { token: string | null; source: 'bearer' | 'cookie' | null } {
  const bearer = extractBearerToken(req.headers.authorization);
  if (bearer) return { token: bearer, source: 'bearer' };

  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) return { token: cookieToken, source: 'cookie' };

  return { token: null, source: null };
}

export function isTrustedCsrfRequest(params: {
  method: string;
  origin: string | undefined;
  referer: string | undefined;
  secFetchSite: string | undefined;
  requestHost: string | undefined;
  allowedOrigins: Set<string>;
}): boolean {
  const method = params.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  if (params.secFetchSite === 'same-origin') return true;

  if (params.origin) {
    return isAllowedCorsOrigin(params.origin, params.requestHost, params.allowedOrigins);
  }

  if (params.referer) {
    try {
      const refererOrigin = new URL(params.referer).origin;
      return isAllowedCorsOrigin(refererOrigin, params.requestHost, params.allowedOrigins);
    } catch {
      return false;
    }
  }

  if (params.secFetchSite === 'cross-site') {
    return false;
  }

  return true;
}

export function buildContentSecurityPolicy(isProduction: boolean): string {
  const scriptSrc = isProduction
    ? "script-src 'self' 'unsafe-inline' https://www.youtube.com https://s.ytimg.com"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.youtube.com https://s.ytimg.com";

  const connectSrc = isProduction
    ? "connect-src 'self' https:"
    : "connect-src 'self' http: https: ws: wss:";

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' data: blob: https:",
    "worker-src 'self' blob:",
    "frame-src 'self' https:",
    connectSrc,
  ].join('; ');
}

export function buildEmailIpKey(req: Request): string {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (rawEmail && rawEmail.length <= 254) {
    return `${ip}:${rawEmail}`;
  }
  return ip;
}

type RateLimitBucket = { count: number; resetAt: number };

export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  message?: string;
  keyFn?: (req: Request) => string;
}) {
  const buckets = new Map<string, RateLimitBucket>();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    // Periodic cleanup to keep memory bounded
    if (buckets.size > 5000) {
      for (const [key, entry] of buckets.entries()) {
        if (entry.resetAt <= now) buckets.delete(key);
      }
    }

    const key = options.keyFn
      ? options.keyFn(req)
      : (req.ip || req.socket.remoteAddress || 'unknown');
    const current = buckets.get(key);

    if (!current || current.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }

    if (current.count >= options.maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({
        error: options.message || 'Muitas tentativas. Aguarde alguns instantes e tente novamente.',
      });
    }

    current.count += 1;
    return next();
  };
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
