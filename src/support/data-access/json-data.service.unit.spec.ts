jest.mock('node:fs', () => ({
  readFileSync: jest.fn(),
}));

import { readFileSync } from 'node:fs';
import { JsonDataService } from './json-data.service';

const mockedReadFileSync = jest.mocked(readFileSync);

describe('JsonDataService', () => {
  beforeEach(() => {
    mockedReadFileSync.mockReset();
  });

  it('sorts series episodes by episode number when loading the catalog', () => {
    mockedReadFileSync.mockReturnValue(
      JSON.stringify({
        series: [
          {
            id: 'series-1',
            title: 'Test Series',
            genre: 'thriller',
            episodes: [
              {
                id: 'ep-102',
                number: 2,
                title: 'Episode 2',
                durationSec: 120,
                tier: 'premium',
              },
              {
                id: 'ep-101',
                number: 1,
                title: 'Episode 1',
                durationSec: 90,
                tier: 'free',
              },
            ],
          },
        ],
      }),
    );

    const service = new JsonDataService();
    const catalog = service.loadCatalog();
    const firstSeries = catalog.series[0];

    expect(firstSeries).toBeDefined();
    expect(firstSeries?.episodes.map((episode) => episode.id)).toEqual([
      'ep-101',
      'ep-102',
    ]);
  });
});
