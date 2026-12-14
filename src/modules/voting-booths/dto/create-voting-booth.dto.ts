import {
  IsString,
  IsNumber,
  IsNotEmpty,
  IsOptional,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateVotingBoothDto {
  @ApiProperty({ example: 'SEC. ESC. LA ESPERANZA No 2' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'VB-ANTIOQUIA-MEDELLIN-001' })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsNotEmpty()
  @IsNumber()
  municipalityId: number;

  @ApiProperty({ example: 5 })
  @Type(() => Number)
  @IsNotEmpty()
  @IsNumber()
  mesas: number;

  @ApiPropertyOptional({
    example: 6.2476,
    description:
      'Latitud WGS84 en decimal (número). Rango -90 a 90. No usar texto ni símbolo °.',
    nullable: true,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber(
    {},
    { message: 'latitude debe ser un número decimal WGS84 (ej. 6.2476)' },
  )
  @Min(-90)
  @Max(90)
  latitude?: number;

  @ApiPropertyOptional({
    example: -75.5658,
    description:
      'Longitud WGS84 en decimal (número). Rango -180 a 180. No usar texto ni símbolo °.',
    nullable: true,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber(
    {},
    { message: 'longitude debe ser un número decimal WGS84 (ej. -75.5658)' },
  )
  @Min(-180)
  @Max(180)
  longitude?: number;
}
