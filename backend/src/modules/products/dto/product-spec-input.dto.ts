import { ApiProperty } from '@nestjs/swagger';
import { IsDefined, IsString, Matches } from 'class-validator';

/** Input payload assigning a typed value to a specification definition on a product. */
export class ProductSpecInputDto {
  @ApiProperty({ example: '1', description: 'SpecDefinition ID (positive integer string)' })
  @IsString()
  @Matches(/^[1-9]\d*$/, { message: 'specDefinitionId must be a positive integer string' })
  specDefinitionId!: string;

  @ApiProperty({
    description: 'Typed value matching the definition dataType (string for TEXT/ENUM, number/string for NUMBER, boolean for BOOLEAN)',
    example: 'AM5',
  })
  @IsDefined()
  value!: string | number | boolean;
}
