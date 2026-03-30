import { Injectable, OnModuleInit } from '@nestjs/common';
import { JsonDataService } from '../../support/data-access/json-data.service';
import { Episode, Series } from '../../support/entities/entities';

@Injectable()
export class SeriesStore implements OnModuleInit {
  private series: Series[] = [];

  constructor(private readonly jsonDataService: JsonDataService) {}

  onModuleInit(): void {
    this.series = this.jsonDataService.loadCatalog().series;
  }

  findSeriesById(seriesId: string): Series | undefined {
    return this.series.find((series) => series.id === seriesId);
  }

  findEpisodeById(episodeId: string): { series: Series; episode: Episode } | undefined {
    for (const series of this.series) {
      const episode = series.episodes.find((currentEpisode) => currentEpisode.id === episodeId);
      if (episode) {
        return { series, episode };
      }
    }

    return undefined;
  }

  getAllSeries(): Series[] {
    return this.series;
  }
}
