import { Controller, Get, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SpecDefinitionResponseDto } from './dto/spec-definition-response.dto';
import { SpecificationsService } from './specifications.service';

/** Public endpoint exposing filterable specification definitions for a visible category. */
@ApiTags('specifications')
@Controller('categories')
export class SpecificationsController {
  constructor(private readonly specificationsService: SpecificationsService) {}

  /** Returns filterable spec definitions ordered by sortOrder, id for a visible category. */
  @Get(':slug/spec-definitions')
  @ApiOperation({ summary: 'List filterable spec definitions for a visible category' })
  @ApiOkResponse({ type: [SpecDefinitionResponseDto], description: 'Filterable spec definitions' })
  listByCategorySlug(@Param('slug') slug: string): Promise<SpecDefinitionResponseDto[]> {
    return this.specificationsService.listPublicByCategorySlug(slug);
  }
}
