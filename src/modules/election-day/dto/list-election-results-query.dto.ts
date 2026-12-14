import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';
import { PaginationQueryDto } from '../../voters/dto/pagination-query.dto';

export class ListElectionResultsQueryDto extends PaginationQueryDto {
  @ApiProperty({ example: 2, description: 'Campaña activa de la organización' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  campaignId: number;
}
