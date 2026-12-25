import { randomBytes } from 'node:crypto';

export type DetectedImageFormat = 'jpeg' | 'png' | 'webp';

/**
 * Inspects leading file magic bytes to identify genuine JPEG, PNG, or WebP content.
 * Returns null for any unrecognized or truncated buffer.
 */
export function detectImageFormat(buffer: Buffer): DetectedImageFormat | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

/** Checks whether the declared MIME type matches the detected binary image format. */
export function mimeMatchesFormat(mimeType: string, format: DetectedImageFormat): boolean {
  const mapping: Readonly<Record<DetectedImageFormat, string>> = {
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
  };
  return mapping[format] === mimeType.toLowerCase();
}

/**
 * Generates a collision-resistant kebab-case storage key on the server,
 * discarding unsafe characters from the original filename.
 */
export function generateStorageKey(originalName?: string): string {
  const rawBase = (originalName ?? 'image').replace(/\.[^.]+$/, '');
  const slug = rawBase
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)
    .replace(/-+$/g, '');
  const suffix = randomBytes(8).toString('hex');
  return slug ? `${slug}-${suffix}` : `image-${suffix}`;
}
