import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class VotingBoothResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'SEC. ESC. LA ESPERANZA No 2' })
  name: string;

  @ApiPropertyOptional({ example: 'VB-ANTIOQUIA-MEDELLIN-001' })
  code?: string;

  @ApiProperty({ example: 1 })
  municipalityId: number;

  @ApiProperty({ example: 5 })
  mesas: number;

  @ApiPropertyOptional({
    example: 6.2476,
    nullable: true,
    description: 'Latitud WGS84 decimal (-90 a 90)',
  })
  latitude?: number | null;

  @ApiPropertyOptional({
    example: -75.5658,
    nullable: true,
    description: 'Longitud WGS84 decimal (-180 a 180)',
  })
  longitude?: number | null;
}
