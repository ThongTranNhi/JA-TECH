import { Controller, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../guards/jwt-auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { UploadImageResponseDto } from './dto/upload-image-response.dto';
import { SingleImageUploadInterceptor } from './single-image-upload.interceptor';
import { UploadsService } from './uploads.service';

/** Admin image upload endpoint accessible to STAFF and ADMIN. */
@ApiTags('admin-uploads')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleCode.STAFF, RoleCode.ADMIN)
@Controller('admin/uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  /** Accepts a single multipart file field named `file` and generates four WebP variants. */
  @Post('images')
  @UseInterceptors(SingleImageUploadInterceptor)
  @ApiOperation({ summary: 'Upload and convert image to four WebP variants (STAFF, ADMIN)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary', description: 'JPEG, PNG, or WebP image (max 5 MB, max 4000x4000 px)' },
      },
    },
  })
  @ApiCreatedResponse({ type: UploadImageResponseDto, description: 'Processed WebP variants stored' })
  @ApiServiceUnavailableResponse({
    description: 'Two image uploads are already in progress. Retry after the time indicated by the Retry-After header.',
    headers: {
      'Retry-After': { description: 'Seconds before retrying', schema: { type: 'integer', example: 2 } },
    },
  })
  uploadImage(@UploadedFile() file: Express.Multer.File | undefined): Promise<UploadImageResponseDto> {
    return this.uploadsService.processAndStoreImage(file);
  }
}
