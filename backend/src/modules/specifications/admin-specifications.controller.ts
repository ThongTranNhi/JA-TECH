import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { JwtAuthGuard } from '../../guards/jwt-auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { CreateSpecDefinitionDto } from './dto/create-spec-definition.dto';
import { ListSpecDefinitionsQueryDto } from './dto/list-spec-definitions-query.dto';
import { SpecDefinitionResponseDto } from './dto/spec-definition-response.dto';
import { UpdateSpecDefinitionDto } from './dto/update-spec-definition.dto';
import { SpecificationsService } from './specifications.service';

/** Admin specification definition endpoints accessible to STAFF and ADMIN. */
@ApiTags('admin-specifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleCode.STAFF, RoleCode.ADMIN)
@Controller('admin/spec-definitions')
export class AdminSpecificationsController {
  constructor(private readonly specificationsService: SpecificationsService) {}

  /** Lists paginated spec definitions with optional categoryId filter. */
  @Get()
  @ApiOperation({ summary: 'List spec definitions (STAFF, ADMIN)' })
  @ApiOkResponse({ description: 'Paginated spec definitions' })
  list(@Query() query: ListSpecDefinitionsQueryDto): Promise<PaginatedResult<SpecDefinitionResponseDto[]>> {
    return this.specificationsService.listAdmin(query);
  }

  /** Creates a new typed spec definition. */
  @Post()
  @ApiOperation({ summary: 'Create spec definition (STAFF, ADMIN)' })
  @ApiCreatedResponse({ type: SpecDefinitionResponseDto, description: 'Created spec definition' })
  create(@Body() dto: CreateSpecDefinitionDto): Promise<SpecDefinitionResponseDto> {
    return this.specificationsService.create(dto);
  }

  /** Updates a spec definition (validates merged state and reference constraints). */
  @Patch(':id')
  @ApiOperation({ summary: 'Update spec definition (STAFF, ADMIN)' })
  @ApiOkResponse({ type: SpecDefinitionResponseDto, description: 'Updated spec definition' })
  update(@Param('id') id: string, @Body() dto: UpdateSpecDefinitionDto): Promise<SpecDefinitionResponseDto> {
    return this.specificationsService.update(id, dto);
  }

  /** Deletes an unreferenced spec definition (returns 204 with empty body). */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete spec definition (STAFF, ADMIN)' })
  @ApiNoContentResponse({ description: 'Specification definition deleted' })
  async remove(@Param('id') id: string): Promise<void> {
    await this.specificationsService.remove(id);
  }
}
