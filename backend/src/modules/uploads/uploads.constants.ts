/** Supported source image MIME types per IMAGE_RULES.md. */
export const ALLOWED_IMAGE_MIME_TYPES: ReadonlySet<string> = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

/** Maximum accepted width or height in pixels. */
export const MAX_IMAGE_DIMENSION_PX = 4000;

/** WebP compression quality for all generated variants. */
export const WEBP_QUALITY = 80;

/** Exact dimensions for the four generated WebP variants (fit: 'inside', withoutEnlargement: true). */
export const IMAGE_VARIANTS = [
  { key: 'thumb', width: 300, height: 300 },
  { key: 'medium', width: 800, height: 800 },
  { key: 'large', width: 1600, height: 1600 },
  { key: 'banner', width: 1920, height: 600 },
] as const;

export type ImageVariantKey = (typeof IMAGE_VARIANTS)[number]['key'];

/** Strict pattern validating public /media/<storageKey>/<variant>.webp paths. */
export const SAFE_MEDIA_PATH_PATTERN = /^\/([a-z0-9]+(?:-[a-z0-9]+)*)\/(thumb|medium|large|banner)\.webp$/;
