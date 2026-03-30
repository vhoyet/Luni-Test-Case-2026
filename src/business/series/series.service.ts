import { Injectable } from '@nestjs/common';
import { PricingService } from '../pricing/pricing.service';
import { Episode, EpisodeStatus, Series, User } from '../../support/entities/entities';
import { createApiError } from '../../support/errors/api.error';
import { API_ERROR_CODES } from '../../support/errors/error-codes';
import { SeriesStore } from './series.store';

export interface FeedEpisodeView {
  episodeId: string;
  number: number;
  title: string;
  durationSec: number;
  status: EpisodeStatus;
  completedPercent: number;
  unlockCost: number | null;
}

export interface SeriesFeedView {
  seriesId: string;
  seriesTitle: string;
  happyHour: boolean;
  episodes: FeedEpisodeView[];
  batchUnlockCost: number;
}

@Injectable()
export class SeriesService {
  constructor(
    private readonly seriesStore: SeriesStore,
    private readonly pricingService: PricingService,
  ) {}

  getSeries(seriesId: string): Series {
    const series = this.seriesStore.findSeriesById(seriesId);
    if (!series) {
      throw createApiError(API_ERROR_CODES.SERIES_NOT_FOUND, {
        context: { seriesId },
      });
    }

    return series;
  }

  getEpisode(episodeId: string): { series: Series; episode: Episode } {
    const match = this.seriesStore.findEpisodeById(episodeId);
    if (!match) {
      throw createApiError(API_ERROR_CODES.EPISODE_NOT_FOUND, {
        context: { episodeId },
      });
    }

    return match;
  }

  getFeedForUser(user: User, seriesId: string, requestDate: Date = new Date()): SeriesFeedView {
    const series = this.getSeries(seriesId);
    const happyHour = this.pricingService.isHappyHour(requestDate);
    const singleUnlockCost = this.pricingService.getSingleUnlockCost(requestDate);

    const episodes = series.episodes.map((episode) => {
      const status = this.getEpisodeStatus(user, episode);
      const completedPercent = this.getCompletedPercent(user, episode.id);

      return {
        episodeId: episode.id,
        number: episode.number,
        title: episode.title,
        durationSec: episode.durationSec,
        status,
        completedPercent,
        unlockCost: status === 'locked' ? singleUnlockCost : null,
      };
    });

    const remainingPremiumEpisodes = this.getRemainingPremiumEpisodes(user, series);

    return {
      seriesId: series.id,
      seriesTitle: series.title,
      happyHour,
      episodes,
      batchUnlockCost: this.pricingService.getBatchUnlockCost(remainingPremiumEpisodes.length),
    };
  }

  getEpisodeStatus(user: User, episode: Episode): EpisodeStatus {
    if (episode.tier === 'free') {
      return 'free';
    }

    return user.unlockedEpisodes.includes(episode.id) ? 'unlocked' : 'locked';
  }

  getCompletedPercent(user: User, episodeId: string): number {
    const watchEntry = user.watchHistory.find((entry) => entry.episodeId === episodeId);
    return watchEntry?.completedPercent ?? 0;
  }

  isEpisodeCompleted(user: User, episodeId: string): boolean {
    return this.getCompletedPercent(user, episodeId) >= 80;
  }

  canUnlockEpisode(user: User, series: Series, targetEpisode: Episode): boolean {
    const previousEpisodes = series.episodes.filter(
      (episode) => episode.number < targetEpisode.number,
    );

    return previousEpisodes.every(
      (episode) =>
        this.isEpisodeCompleted(user, episode.id) || user.unlockedEpisodes.includes(episode.id),
    );
  }

  getRemainingPremiumEpisodes(user: User, series: Series): Episode[] {
    return series.episodes.filter(
      (episode) =>
        episode.tier === 'premium' && !user.unlockedEpisodes.includes(episode.id),
    );
  }

  getAllSeries(): Series[] {
    return this.seriesStore.getAllSeries();
  }
}
