import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { JwtAuthGuard } from '../../guards/jwt-auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { AuthenticatedUser } from '../auth/auth.constants';
import { BannersService } from './banners.service';
import {
  CreateBannerDto,
  ListAdminBannersQueryDto,
  UpdateBannerDto,
} from './dto/banner-input.dto';
import { BannerResponseDto } from './dto/banner-response.dto';

/** Admin banner management endpoints accessible to STAFF and ADMIN (CP-13). */
@ApiTags('admin-banners')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleCode.STAFF, RoleCode.ADMIN)
@Controller('admin/banners')
export class AdminBannersController {
  constructor(private readonly bannersService: BannersService) {}

  /** Returns paginated list of all banners. */
  @Get()
  @ApiOperation({ summary: 'List banners (STAFF, ADMIN)' })
  @ApiOkResponse({ type: [BannerResponseDto], description: 'Paginated banner list' })
  listAdmin(
    @Query() query: ListAdminBannersQueryDto,
  ): Promise<PaginatedResult<BannerResponseDto[]>> {
    return this.bannersService.listAdmin(query);
  }

  /** Creates a new banner referencing a verified uploaded banner.webp asset. */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create banner (STAFF, ADMIN)' })
  @ApiCreatedResponse({ type: BannerResponseDto, description: 'Created banner' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateBannerDto,
  ): Promise<BannerResponseDto> {
    return this.bannersService.create(user.userId, dto);
  }

  /** Updates a banner and validates its merged [startsAt, endsAt) window. */
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update banner (STAFF, ADMIN)' })
  @ApiParam({ name: 'id', example: '1' })
  @ApiOkResponse({ type: BannerResponseDto, description: 'Updated banner' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateBannerDto,
  ): Promise<BannerResponseDto> {
    return this.bannersService.update(user.userId, id, dto);
  }

  /** Deletes a banner record while keeping the shared WebP file on disk. */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete banner (STAFF, ADMIN)' })
  @ApiParam({ name: 'id', example: '1' })
  @ApiNoContentResponse({ description: 'Banner deleted' })
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<void> {
    await this.bannersService.remove(user.userId, id);
  }
}
