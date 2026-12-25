import { RoleCode } from '@prisma/client';

/** Authenticated user principal attached to Express Request after JWT + DB verification. */
export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: RoleCode;
}

/** Signed access JWT payload adhering to RFC 8725 §3 claim validation. */
export interface AccessTokenPayload {
  sub: string;
  typ: 'access';
  iss: string;
  aud: string;
}

/** Name of the HttpOnly cookie carrying the opaque refresh token. */
export const REFRESH_TOKEN_COOKIE_NAME = 'refresh_token';

/** Restricted cookie path so the refresh token is only sent to auth endpoints. */
export const REFRESH_TOKEN_COOKIE_PATH = '/api/v1/auth';

/** Allowed JWT signing/verification algorithm (pinned per RFC 8725 §3.1). */
export const JWT_ALGORITHM = 'HS256' as const;
