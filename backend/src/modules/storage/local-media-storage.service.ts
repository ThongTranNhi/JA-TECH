import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import * as path from 'node:path';
import {
  MediaObjectMetadata,
  MediaObjectNotFoundError,
  MediaStorageDriver,
  MediaStorageUpstreamError,
  StoredMediaObject,
  isValidMediaObjectKey,
} from './media-storage.interface';

function isNodeErrno(error: unknown, code: string): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === code;
}

/**
 * Local filesystem media storage driver used by default for development and tests.
 * Stores objects at `<uploadDir>/<storageKey>/<variant>.webp`.
 */
export class LocalMediaStorageService implements MediaStorageDriver {
  readonly driverName = 'local' as const;
  private readonly resolvedRoot: string;

  constructor(uploadDir: string) {
    this.resolvedRoot = path.resolve(uploadDir);
  }

  private resolveSafePath(objectKey: string): string {
    if (!isValidMediaObjectKey(objectKey)) {
      throw new MediaObjectNotFoundError(objectKey, `Invalid media object key "${objectKey}"`);
    }
    const resolvedPath = path.resolve(this.resolvedRoot, objectKey);
    if (!resolvedPath.startsWith(`${this.resolvedRoot}${path.sep}`)) {
      throw new MediaObjectNotFoundError(objectKey, `Invalid media object key "${objectKey}"`);
    }
    return resolvedPath;
  }

  async putObject(objectKey: string, body: Buffer, contentType: string): Promise<void> {
    void contentType;
    const filePath = this.resolveSafePath(objectKey);
    try {
      await mkdir(path.dirname(filePath), { recursive: true });
      await writeFile(filePath, body);
    } catch (error) {
      throw new MediaStorageUpstreamError('putObject', objectKey, 'Failed to write local media file', {
        cause: error,
      });
    }
  }

  async headObject(objectKey: string): Promise<MediaObjectMetadata> {
    const filePath = this.resolveSafePath(objectKey);
    try {
      const info = await stat(filePath);
      if (!info.isFile()) {
        throw new MediaObjectNotFoundError(objectKey);
      }
      return {
        contentType: 'image/webp',
        contentLength: info.size,
      };
    } catch (error) {
      if (error instanceof MediaObjectNotFoundError) {
        throw error;
      }
      if (isNodeErrno(error, 'ENOENT') || isNodeErrno(error, 'ENOTDIR')) {
        throw new MediaObjectNotFoundError(objectKey);
      }
      throw new MediaStorageUpstreamError('headObject', objectKey, 'Failed to stat local media file', {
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
    const filePath = this.resolveSafePath(objectKey);
    try {
      const body = await readFile(filePath);
      return {
        body,
        contentType: 'image/webp',
        contentLength: body.length,
      };
    } catch (error) {
      if (isNodeErrno(error, 'ENOENT') || isNodeErrno(error, 'ENOTDIR')) {
        throw new MediaObjectNotFoundError(objectKey);
      }
      throw new MediaStorageUpstreamError('getObject', objectKey, 'Failed to read local media file', {
        cause: error,
      });
    }
  }

  async deleteObject(objectKey: string): Promise<void> {
    if (!isValidMediaObjectKey(objectKey)) {
      return;
    }
    const filePath = this.resolveSafePath(objectKey);
    try {
      await rm(filePath, { force: true });
      // Attempt to remove parent folder if it is now empty; ignore ENOTEMPTY/ENOENT.
      await rm(path.dirname(filePath), { recursive: false }).catch(() => undefined);
    } catch (error) {
      throw new MediaStorageUpstreamError('deleteObject', objectKey, 'Failed to delete local media file', {
        cause: error,
      });
    }
  }
}
