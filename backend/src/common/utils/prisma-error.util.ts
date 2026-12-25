/**
 * Detects whether a Prisma / raw MySQL error represents a UNIQUE constraint violation
 * (Prisma P2002 or MySQL errno 1062 / Duplicate entry wrapped in P2010).
 */
export function isDuplicateKeyError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const err = error as { code?: unknown; message?: unknown; meta?: { code?: unknown; message?: unknown } };
  if (err.code === 'P2002') {
    return true;
  }
  if (err.meta?.code === '1062' || err.meta?.code === 1062) {
    return true;
  }
  const msg = typeof err.message === 'string' ? err.message : '';
  const metaMsg = typeof err.meta?.message === 'string' ? err.meta.message : '';
  return msg.includes('1062') || msg.includes('Duplicate entry') || metaMsg.includes('1062') || metaMsg.includes('Duplicate entry');
}
