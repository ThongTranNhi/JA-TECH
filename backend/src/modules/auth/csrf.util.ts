import { ForbiddenException } from '@nestjs/common';
import { Request } from 'express';

/** Extracts the normalized origin (scheme://host[:port]) from an Origin or Referer header. */
function extractRequestOrigin(request: Request): string | null {
  const originHeader = request.headers.origin;
  if (typeof originHeader === 'string' && originHeader.trim()) {
    try {
      return new URL(originHeader.trim()).origin;
    } catch {
      return null;
    }
  }
  const refererHeader = request.headers.referer;
  if (typeof refererHeader === 'string' && refererHeader.trim()) {
    try {
      return new URL(refererHeader.trim()).origin;
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Verifies that cookie-authenticated state-changing auth requests originate
 * from an explicitly allowed origin in CORS_ORIGINS (CSRF defense).
 */
export function assertAllowedOrigin(request: Request, allowedOrigins: readonly string[]): void {
  const requestOrigin = extractRequestOrigin(request);
  if (!requestOrigin || !allowedOrigins.includes(requestOrigin)) {
    throw new ForbiddenException({
      code: 'CSRF_ORIGIN_DENIED',
      message: 'Request origin is not allowed',
    });
  }
}
