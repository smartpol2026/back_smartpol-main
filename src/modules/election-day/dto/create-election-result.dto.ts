import { Transform } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

const POSTGRES_INTEGER_MAX = 2_147_483_647;

const ParseFormInteger = () =>
  Transform(({ value }) =>
    typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value,
  );

export class CreateElectionResultDto {
  @ParseFormInteger()
  @IsInt()
  @Min(1)
  @Max(POSTGRES_INTEGER_MAX)
  campaignId: number;

  @ParseFormInteger()
  @IsInt()
  @Min(1)
  @Max(POSTGRES_INTEGER_MAX)
  candidateId: number;

  @ParseFormInteger()
  @IsInt()
  @Min(1)
  @Max(POSTGRES_INTEGER_MAX)
  votingBoothId: number;

  @ParseFormInteger()
  @IsInt()
  @Min(1)
  @Max(POSTGRES_INTEGER_MAX)
  tableNumber: number;

  @ParseFormInteger()
  @IsInt()
  @Min(0)
  @Max(POSTGRES_INTEGER_MAX)
  votes: number;
}
