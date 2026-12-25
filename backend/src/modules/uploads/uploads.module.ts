import { Module } from '@nestjs/common';
import { SingleImageUploadInterceptor } from './single-image-upload.interceptor';
import { UploadsController } from './uploads.controller';
import { UploadsService } from './uploads.service';

/** Uploads module handling secure image validation and Sharp WebP processing. */
@Module({
  controllers: [UploadsController],
  providers: [UploadsService, SingleImageUploadInterceptor],
  exports: [UploadsService],
})
export class UploadsModule {}
