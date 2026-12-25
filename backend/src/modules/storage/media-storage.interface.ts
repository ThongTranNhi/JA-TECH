import { ImageVariantKey } from '../uploads/uploads.constants';

/** Injection token for the active media storage driver (`local` or `r2`). */
export const MEDIA_STORAGE_DRIVER = Symbol('MEDIA_STORAGE_DRIVER');

/** Valid object key pattern: `<storageKey>/<variant>.webp`. */
export const MEDIA_OBJECT_KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*\/(thumb|medium|large|banner)\.webp$/;

/** Valid storage key pattern without variant suffix. */
export const STORAGE_KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Raised when a requested media object does not exist in the storage backend (maps to HTTP 404). */
export class MediaObjectNotFoundError extends Error {
  constructor(public readonly objectKey: string, message?: string) {
    super(message ?? `Media object "${objectKey}" not found`);
    this.name = 'MediaObjectNotFoundError';
  }
}

/** Raised when the storage backend fails due to connectivity, auth, timeout, or upstream errors. */
export class MediaStorageUpstreamError extends Error {
  constructor(
    public readonly operation: string,
    public readonly objectKey: string,
    message?: string,
    options?: { cause?: unknown },
  ) {
    super(message ?? `Media storage ${operation} failed for "${objectKey}"`, options);
    this.name = 'MediaStorageUpstreamError';
  }
}

/** Metadata returned by `headObject`. */
export interface MediaObjectMetadata {
  contentType: string;
  contentLength: number;
  etag?: string;
}

/** Full object payload returned by `getObject`. */
export interface StoredMediaObject extends MediaObjectMetadata {
  body: Buffer;
}

/** Shared interface implemented by local filesystem and Cloudflare R2 media storage drivers. */
export interface MediaStorageDriver {
  readonly driverName: 'local' | 'r2';

  /** Writes a media object with explicit Content-Type. */
  putObject(objectKey: string, body: Buffer, contentType: string): Promise<void>;

  /** Returns object metadata or throws MediaObjectNotFoundError / MediaStorageUpstreamError. */
  headObject(objectKey: string): Promise<MediaObjectMetadata>;

  /** Checks whether an object exists. Propagates MediaStorageUpstreamError on backend failures. */
  exists(objectKey: string): Promise<boolean>;

  /** Reads an object buffer or throws MediaObjectNotFoundError / MediaStorageUpstreamError. */
  getObject(objectKey: string): Promise<StoredMediaObject>;

  /** Deletes an object. Treats already-missing objects as a no-op. */
  deleteObject(objectKey: string): Promise<void>;
}

/** Builds a canonical object key `<storageKey>/<variant>.webp`. */
export function buildMediaObjectKey(storageKey: string, variant: ImageVariantKey): string {
  return `${storageKey}/${variant}.webp`;
}

/** Ensures a storageKey contains only safe lowercase slug segments. */
export function isValidStorageKey(storageKey: string): boolean {
  return STORAGE_KEY_PATTERN.test(storageKey);
}

/** Ensures an objectKey matches `<storageKey>/(thumb|medium|large|banner).webp`. */
export function isValidMediaObjectKey(objectKey: string): boolean {
  return MEDIA_OBJECT_KEY_PATTERN.test(objectKey);
}
