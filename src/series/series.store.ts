import { Injectable, OnModuleInit } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CatalogData, Episode, Series } from '../domain/entities';

@Injectable()
export class SeriesStore implements OnModuleInit {
  private series: Series[] = [];

  onModuleInit(): void {
    const filePath = join(process.cwd(), 'data', 'catalog.json');
    const fileContents = readFileSync(filePath, 'utf-8');
    const parsedData = JSON.parse(fileContents) as CatalogData;
    this.series = parsedData.series;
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
