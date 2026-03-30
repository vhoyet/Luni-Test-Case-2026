import { IsString } from 'class-validator';

export class UnlockBatchDto {
  @IsString()
  seriesId!: string;
}
