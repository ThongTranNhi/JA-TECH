import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LocalMediaStorageService } from './local-media-storage.service';
import { MEDIA_STORAGE_DRIVER, MediaStorageDriver } from './media-storage.interface';
import { R2MediaStorageService } from './r2-media-storage.service';

/** Factory building the active media storage driver from runtime configuration. */
export function createMediaStorageDriver(configService: ConfigService): MediaStorageDriver {
  const rawDriver = (configService.get<string>('mediaStorageDriver') ?? 'local').trim().toLowerCase();

  if (rawDriver === 'local') {
    const uploadDir = configService.get<string>('uploadDir') ?? './storage/uploads';
    return new LocalMediaStorageService(uploadDir);
  }

  if (rawDriver === 'r2') {
    return new R2MediaStorageService({
      endpoint: configService.get<string>('r2Endpoint') ?? '',
      bucket: configService.get<string>('r2Bucket') ?? '',
      accessKeyId: configService.get<string>('r2AccessKeyId') ?? '',
      secretAccessKey: configService.get<string>('r2SecretAccessKey') ?? '',
    });
  }

  throw new Error(`Unsupported MEDIA_STORAGE_DRIVER "${rawDriver}". Expected "local" or "r2".`);
}

/** Global module providing the configured media storage driver (`local` or `r2`). */
@Global()
@Module({
  providers: [
    {
      provide: MEDIA_STORAGE_DRIVER,
      inject: [ConfigService],
      useFactory: createMediaStorageDriver,
    },
  ],
  exports: [MEDIA_STORAGE_DRIVER],
})
export class MediaStorageModule {}
