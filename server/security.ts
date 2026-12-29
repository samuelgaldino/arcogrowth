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

type RateLimitBucket = { count: number; resetAt: number };

export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  message?: string;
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

    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const current = buckets.get(ip);

    if (!current || current.resetAt <= now) {
      buckets.set(ip, { count: 1, resetAt: now + options.windowMs });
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
