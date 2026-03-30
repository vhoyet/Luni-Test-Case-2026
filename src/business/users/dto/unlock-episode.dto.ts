import { IsString } from 'class-validator';

export class UnlockEpisodeDto {
  @IsString()
  episodeId!: string;
}
