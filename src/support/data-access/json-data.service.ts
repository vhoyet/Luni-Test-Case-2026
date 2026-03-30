import { Injectable } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CatalogData, Series, UsersData } from '../entities/entities';

@Injectable()
export class JsonDataService {
  loadCatalog(): CatalogData {
    const catalog = this.readJsonFile<CatalogData>('catalog.json');

    return {
      series: catalog.series.map((series) => this.sortSeriesEpisodes(series)),
    };
  }

  loadUsers(): UsersData {
    return this.readJsonFile<UsersData>('users.json');
  }

  private readJsonFile<T>(fileName: string): T {
    const filePath = join(process.cwd(), 'data', fileName);
    const fileContents = readFileSync(filePath, 'utf-8');
    return JSON.parse(fileContents) as T;
  }

  private sortSeriesEpisodes(series: Series): Series {
    return {
      ...series,
      episodes: [...series.episodes].sort((leftEpisode, rightEpisode) => leftEpisode.number - rightEpisode.number),
    };
  }
}
