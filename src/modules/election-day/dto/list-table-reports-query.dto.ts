import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, Min } from 'class-validator';
import { PaginationQueryDto } from '../../voters/dto/pagination-query.dto';

export class ListTableReportsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Filtrar por puesto de votación',
    type: Number,
    example: 12,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  votingBoothId?: number;

  @ApiPropertyOptional({
    description: 'Filtrar por número de mesa',
    type: Number,
    example: 3,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  tableNumber?: number;

  @ApiPropertyOptional({
    description: 'Filtrar por usuario que creó el reporte',
    type: Number,
    example: 45,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  userId?: number;

  @ApiPropertyOptional({
    description: 'Filtrar por formulario E-14',
    type: Boolean,
    example: true,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  @IsBoolean()
  isE14?: boolean;
}
