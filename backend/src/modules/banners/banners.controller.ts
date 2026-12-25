import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BannersService } from './banners.service';
import { ListPublicBannersQueryDto } from './dto/banner-input.dto';
import { BannerResponseDto } from './dto/banner-response.dto';

/** Public banner listing endpoint (CP-13). */
@ApiTags('banners')
@Controller('banners')
export class BannersController {
  constructor(private readonly bannersService: BannersService) {}

  /** Returns active banners visible within [startsAt, endsAt), sorted by sortOrder ASC, id ASC. */
  @Get()
  @ApiOperation({ summary: 'List currently active public banners' })
  @ApiOkResponse({ type: [BannerResponseDto], description: 'Active banners' })
  listPublic(@Query() query: ListPublicBannersQueryDto): Promise<BannerResponseDto[]> {
    return this.bannersService.listPublic(query.position);
  }
}
