import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import {
  MediaObjectMetadata,
  MediaObjectNotFoundError,
  MediaStorageDriver,
  MediaStorageUpstreamError,
  StoredMediaObject,
  isValidMediaObjectKey,
} from './media-storage.interface';

export interface R2StorageConfig {
  endpoint: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

/** Validates required Cloudflare R2 configuration values at startup. */
export function assertR2Config(config: Partial<R2StorageConfig>): R2StorageConfig {
  const missing: string[] = [];
  const endpoint = config.endpoint?.trim() ?? '';
  const bucket = config.bucket?.trim() ?? '';
  const accessKeyId = config.accessKeyId?.trim() ?? '';
  const secretAccessKey = config.secretAccessKey?.trim() ?? '';

  if (!endpoint) missing.push('R2_ENDPOINT');
  if (!bucket) missing.push('R2_BUCKET');
  if (!accessKeyId) missing.push('R2_ACCESS_KEY_ID');
  if (!secretAccessKey) missing.push('R2_SECRET_ACCESS_KEY');

  if (missing.length > 0) {
    throw new Error(`MEDIA_STORAGE_DRIVER=r2 requires environment variables: ${missing.join(', ')}`);
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(endpoint);
  } catch {
    throw new Error('R2_ENDPOINT must be a valid HTTP/HTTPS URL');
  }
  if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
    throw new Error('R2_ENDPOINT must use http or https protocol');
  }

  return { endpoint, bucket, accessKeyId, secretAccessKey };
}

function getS3ErrorCode(error: unknown): string {
  if (typeof error !== 'object' || error === null) {
    return '';
  }
  const err = error as { name?: string; Code?: string };
  return err.Code ?? err.name ?? '';
}

function getS3HttpStatus(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) {
    return undefined;
  }
  return (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
}

function isBucketError(error: unknown): boolean {
  const code = getS3ErrorCode(error);
  return code === 'NoSuchBucket' || code === 'BucketNotFound' || code === 'InvalidBucketName';
}

function isS3ObjectNotFoundError(error: unknown): boolean {
  if (isBucketError(error)) {
    return false;
  }
  const code = getS3ErrorCode(error);
  return code === 'NoSuchKey' || (code === 'NotFound' && getS3HttpStatus(error) === 404);
}

async function readBodyToBuffer(body: unknown): Promise<Buffer> {
  if (!body) {
    return Buffer.alloc(0);
  }
  if (Buffer.isBuffer(body)) {
    return body;
  }
  if (typeof body === 'object' && 'transformToByteArray' in body) {
    const fn = (body as { transformToByteArray: () => Promise<Uint8Array> }).transformToByteArray;
    if (typeof fn === 'function') {
      const bytes = await fn.call(body);
      return Buffer.from(bytes);
    }
  }
  if (body && typeof (body as AsyncIterable<Uint8Array>)[Symbol.asyncIterator] === 'function') {
    const chunks: Buffer[] = [];
    for await (const chunk of body as AsyncIterable<Uint8Array>) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    return Buffer.concat(chunks);
  }
  throw new Error('Unsupported S3 response body stream');
}

/**
 * Cloudflare R2 media storage driver using the S3-compatible API.
 * Objects remain private inside the configured bucket and are served through `/media`.
 */
export class R2MediaStorageService implements MediaStorageDriver {
  readonly driverName = 'r2' as const;
  private readonly bucket: string;
  private readonly client: Pick<S3Client, 'send'>;

  constructor(config: R2StorageConfig, injectedClient?: Pick<S3Client, 'send'>) {
    const validated = assertR2Config(config);
    this.bucket = validated.bucket;
    this.client =
      injectedClient ??
      new S3Client({
        region: 'auto',
        endpoint: validated.endpoint,
        credentials: {
          accessKeyId: validated.accessKeyId,
          secretAccessKey: validated.secretAccessKey,
        },
        forcePathStyle: true,
      });
  }

  private assertValidKey(objectKey: string): void {
    if (!isValidMediaObjectKey(objectKey)) {
      throw new MediaObjectNotFoundError(objectKey, `Invalid media object key "${objectKey}"`);
    }
  }

  async putObject(objectKey: string, body: Buffer, contentType: string): Promise<void> {
    this.assertValidKey(objectKey);
    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: objectKey,
          Body: body,
          ContentType: contentType,
        }),
      );
    } catch (error) {
      throw new MediaStorageUpstreamError('putObject', objectKey, 'Failed to upload object to R2 storage', {
        cause: error,
      });
    }
  }

  async headObject(objectKey: string): Promise<MediaObjectMetadata> {
    this.assertValidKey(objectKey);
    try {
      const response = await this.client.send(
        new HeadObjectCommand({
          Bucket: this.bucket,
          Key: objectKey,
        }),
      );
      return {
        contentType: response.ContentType ?? 'image/webp',
        contentLength: response.ContentLength ?? 0,
        etag: response.ETag,
      };
    } catch (error) {
      if (isBucketError(error)) {
        throw new MediaStorageUpstreamError('headObject', objectKey, 'Configured R2 bucket is missing or invalid', {
          cause: error,
        });
      }
      const code = getS3ErrorCode(error);
      if (code === 'NoSuchKey') {
        throw new MediaObjectNotFoundError(objectKey);
      }
      if (code === 'NotFound' || getS3HttpStatus(error) === 404) {
        // S3/R2 HEAD often returns generic 404 NotFound for both missing object and missing bucket.
        try {
          await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
          throw new MediaObjectNotFoundError(objectKey);
        } catch (bucketErr) {
          if (bucketErr instanceof MediaObjectNotFoundError) {
            throw bucketErr;
          }
          throw new MediaStorageUpstreamError(
            'headObject',
            objectKey,
            'Failed to verify R2 bucket existence after HEAD 404',
            { cause: bucketErr },
          );
        }
      }
      throw new MediaStorageUpstreamError('headObject', objectKey, 'Failed to check object in R2 storage', {
        cause: error,
      });
    }
  }

  async exists(objectKey: string): Promise<boolean> {
    try {
      await this.headObject(objectKey);
      return true;
    } catch (error) {
      if (error instanceof MediaObjectNotFoundError) {
        return false;
      }
      throw error;
    }
  }

  async getObject(objectKey: string): Promise<StoredMediaObject> {
    this.assertValidKey(objectKey);
    try {
      const response = await this.client.send(
        new GetObjectCommand({
          Bucket: this.bucket,
          Key: objectKey,
        }),
      );
      const body = await readBodyToBuffer(response.Body);
      return {
        body,
        contentType: response.ContentType ?? 'image/webp',
        contentLength: response.ContentLength ?? body.length,
        etag: response.ETag,
      };
    } catch (error) {
      if (isS3ObjectNotFoundError(error)) {
        throw new MediaObjectNotFoundError(objectKey);
      }
      throw new MediaStorageUpstreamError('getObject', objectKey, 'Failed to read object from R2 storage', {
        cause: error,
      });
    }
  }

  async deleteObject(objectKey: string): Promise<void> {
    if (!isValidMediaObjectKey(objectKey)) {
      return;
    }
    try {
      await this.client.send(
        new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: objectKey,
        }),
      );
    } catch (error) {
      if (isS3ObjectNotFoundError(error)) {
        return;
      }
      throw new MediaStorageUpstreamError('deleteObject', objectKey, 'Failed to delete object from R2 storage', {
        cause: error,
      });
    }
  }
}
