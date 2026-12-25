import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

/** Self-service DTO restricting profile updates to fullName and phone only. */
export class UpdateProfileDto {
  @ApiPropertyOptional({ minLength: 1, maxLength: 150, example: 'Nguyen Van A' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  fullName?: string;

  @ApiPropertyOptional({ maxLength: 30, nullable: true, example: '0901234567' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string | null;
}
