import { HttpException } from '@nestjs/common';
import { PricingService } from '../pricing/pricing.service';
import { JsonDataService } from '../../support/data-access/json-data.service';
import { API_ERROR_CODES } from '../../support/errors/error-codes';
import { SeriesStore } from './series.store';
import { SeriesService } from './series.service';

function createSeriesService() {
  const jsonDataService = new JsonDataService();
  const seriesStore = new SeriesStore(jsonDataService);
  const pricingService = new PricingService();

  seriesStore.onModuleInit();

  return new SeriesService(seriesStore, pricingService);
}

function getSeededUser(userId: string) {
  const jsonDataService = new JsonDataService();
  const user = jsonDataService.loadUsers().users.find((entry) => entry.id === userId);

  if (!user) {
    throw new Error(`Expected seeded user ${userId} to exist`);
  }

  return user;
}

function getErrorResponse(error: unknown) {
  if (!(error instanceof HttpException)) {
    throw error;
  }

  return error.getResponse() as {
    code: string;
    context?: Record<string, string>;
  };
}

describe('SeriesService', () => {
  it('returns EPISODE_NOT_FOUND when the episode does not exist', () => {
    const seriesService = createSeriesService();

    try {
      seriesService.getEpisode('missing-episode');
      throw new Error('Expected getEpisode to throw');
    } catch (error) {
      expect(getErrorResponse(error)).toMatchObject({
        code: API_ERROR_CODES.EPISODE_NOT_FOUND,
        context: {
          episodeId: 'missing-episode',
        },
      });
    }
  });

  it('returns SERIES_NOT_FOUND when the series does not exist', () => {
    const seriesService = createSeriesService();

    try {
      seriesService.getSeries('missing-series');
      throw new Error('Expected getSeries to throw');
    } catch (error) {
      expect(getErrorResponse(error)).toMatchObject({
        code: API_ERROR_CODES.SERIES_NOT_FOUND,
        context: {
          seriesId: 'missing-series',
        },
      });
    }
  });

  it('returns free, unlocked, and locked episode statuses', () => {
    const seriesService = createSeriesService();
    const user = getSeededUser('user-1');
    const series = seriesService.getSeries('series-1');
    const firstEpisode = series.episodes[0];
    const thirdEpisode = series.episodes[2];
    const fourthEpisode = series.episodes[3];

    if (!firstEpisode || !thirdEpisode || !fourthEpisode) {
      throw new Error('Expected seeded series episodes to exist');
    }

    expect(seriesService.getEpisodeStatus(user, firstEpisode)).toBe('free');
    expect(seriesService.getEpisodeStatus(user, thirdEpisode)).toBe('unlocked');
    expect(seriesService.getEpisodeStatus(user, fourthEpisode)).toBe('locked');
  });

  it('allows unlocking when all previous episodes are completed or already unlocked', () => {
    const seriesService = createSeriesService();
    const user = getSeededUser('user-1');
    const series = seriesService.getSeries('series-1');
    const episode = series.episodes[3];

    if (!episode) {
      throw new Error('Expected seeded episode to exist');
    }

    expect(seriesService.canUnlockEpisode(user, series, episode)).toBe(true);
  });

  it('returns only the premium episodes that remain locked', () => {
    const seriesService = createSeriesService();
    const user = getSeededUser('user-1');
    const series = seriesService.getSeries('series-1');

    expect(seriesService.getRemainingPremiumEpisodes(user, series).map((episode) => episode.id)).toEqual([
      'ep-104',
      'ep-105',
    ]);
  });

  it('builds the user feed with ordered episodes and unlock costs', () => {
    const seriesService = createSeriesService();
    const user = getSeededUser('user-1');

    const feed = seriesService.getFeedForUser(
      user,
      'series-1',
      new Date('2025-03-05T10:00:00Z'),
    );

    expect(feed.seriesId).toBe('series-1');
    expect(feed.episodes.map((episode) => episode.episodeId)).toEqual([
      'ep-101',
      'ep-102',
      'ep-103',
      'ep-104',
      'ep-105',
    ]);
    expect(feed.episodes[0]).toMatchObject({
      episodeId: 'ep-101',
      status: 'free',
      completedPercent: 100,
      unlockCost: null,
    });
    expect(feed.episodes[2]).toMatchObject({
      episodeId: 'ep-103',
      status: 'unlocked',
      completedPercent: 45,
      unlockCost: null,
    });
    expect(feed.episodes[3]).toMatchObject({
      episodeId: 'ep-104',
      status: 'locked',
      completedPercent: 0,
      unlockCost: 10,
    });
    expect(feed.batchUnlockCost).toBe(14);
  });
});
