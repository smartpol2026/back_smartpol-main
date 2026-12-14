import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export const TABLE_REPORT_STATUSES = [
  'apertura',
  'en_operacion',
  'cierre',
  'operativo',
  'sin_novedad',
] as const;

export class CreateTableReportDto {
  @ApiProperty({
    enum: TABLE_REPORT_STATUSES,
    example: 'en_operacion',
  })
  @IsString()
  @IsIn(TABLE_REPORT_STATUSES)
  status: (typeof TABLE_REPORT_STATUSES)[number];

  @ApiPropertyOptional({
    example: 350,
    description: 'Conteo de personas (p. ej. votos/asistencia), no porcentaje',
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === '' || value === null || value === undefined) {
      return undefined;
    }
    return Number(value);
  })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  estimatedParticipation?: number;

  @ApiPropertyOptional({ example: 'Sin novedades relevantes' })
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @MaxLength(2000)
  observations?: string;

  @ApiPropertyOptional({
    example: false,
    description: 'Indica si el reporte corresponde a un formulario E-14',
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === '' || value === null || value === undefined) {
      return undefined;
    }
    if (typeof value === 'boolean') {
      return value;
    }
    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase();
      if (['true', '1', 'yes', 'si', 'sí'].includes(normalized)) {
        return true;
      }
      if (['false', '0', 'no'].includes(normalized)) {
        return false;
      }
    }
    return value;
  })
  @IsBoolean()
  isE14?: boolean;
}
