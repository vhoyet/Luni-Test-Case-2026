import { Injectable } from '@nestjs/common';
import { PricingService } from '../pricing/pricing.service';
import { User } from '../../support/entities/entities';
import { createApiError } from '../../support/errors/api.error';
import { API_ERROR_CODES } from '../../support/errors/error-codes';
import { SeriesService } from '../series/series.service';
import { UsersStore } from './users.store';

export interface UnlockEpisodeResponse {
  unlockedEpisode: string;
  cost: number;
  newBalance: number;
}

export interface UnlockBatchResponse {
  unlockedEpisodes: string[];
  costPerEpisode: number;
  totalCost: number;
  newBalance: number;
}

export interface NextEpisodeItem {
  seriesId: string;
  seriesTitle: string;
  episode: {
    episodeId: string;
    number: number;
    title: string;
    status: 'free' | 'unlocked' | 'locked';
    completedPercent: number;
  };
}

export interface NextEpisodesResponse {
  nextEpisodes: NextEpisodeItem[];
}

@Injectable()
export class UsersService {
  constructor(
    private readonly usersStore: UsersStore,
    private readonly seriesService: SeriesService,
    private readonly pricingService: PricingService,
  ) {}

  getUser(userId: string): User {
    const user = this.usersStore.findById(userId);
    if (!user) {
      throw createApiError(API_ERROR_CODES.USER_NOT_FOUND, {
        context: { userId },
      });
    }

    return user;
  }

  unlockEpisode(userId: string, episodeId: string, requestDate: Date = new Date()): UnlockEpisodeResponse {
    const user = this.getUser(userId);
    const { series, episode } = this.seriesService.getEpisode(episodeId);

    if (episode.tier === 'free' || user.unlockedEpisodes.includes(episode.id)) {
      throw createApiError(API_ERROR_CODES.ALREADY_UNLOCKED, {
        context: { userId, seriesId: series.id, episodeId: episode.id },
      });
    }

    if (!this.seriesService.canUnlockEpisode(user, series, episode)) {
      throw createApiError(API_ERROR_CODES.PREREQUISITE_NOT_MET, {
        context: { userId, seriesId: series.id, episodeId: episode.id },
      });
    }

    const cost = this.pricingService.getSingleUnlockCost(requestDate);
    this.ensureBalance(user, cost);

    user.coinBalance -= cost;
    user.unlockedEpisodes = [...user.unlockedEpisodes, episode.id];
    this.usersStore.save(user);

    return {
      unlockedEpisode: episode.id,
      cost,
      newBalance: user.coinBalance,
    };
  }

  unlockBatch(userId: string, seriesId: string): UnlockBatchResponse {
    const user = this.getUser(userId);
    const series = this.seriesService.getSeries(seriesId);
    const remainingPremiumEpisodes = this.seriesService.getRemainingPremiumEpisodes(user, series);

    if (remainingPremiumEpisodes.length === 0) {
      throw createApiError(API_ERROR_CODES.NO_EPISODES_TO_UNLOCK, {
        context: { userId, seriesId },
      });
    }

    const totalCost = this.pricingService.getBatchUnlockCost(remainingPremiumEpisodes.length);
    this.ensureBalance(user, totalCost);

    const unlockedEpisodes = [
      ...user.unlockedEpisodes,
      ...remainingPremiumEpisodes.map((episode) => episode.id),
    ];

    user.coinBalance -= totalCost;
    user.unlockedEpisodes = unlockedEpisodes;
    this.usersStore.save(user);

    return {
      unlockedEpisodes: remainingPremiumEpisodes.map((episode) => episode.id),
      costPerEpisode: this.pricingService.getBatchUnlockCostPerEpisode(),
      totalCost,
      newBalance: user.coinBalance,
    };
  }

  getNextEpisodes(userId: string): NextEpisodesResponse {
    const user = this.getUser(userId);
    const activeSeries = this.collectActiveSeries(user);

    const nextEpisodes = activeSeries
      .map((series) => {
        const nextEpisode = series.episodes.find(
          (episode) => !this.seriesService.isEpisodeCompleted(user, episode.id),
        );

        if (!nextEpisode) {
          return undefined;
        }

        return {
          seriesId: series.id,
          seriesTitle: series.title,
          episode: {
            episodeId: nextEpisode.id,
            number: nextEpisode.number,
            title: nextEpisode.title,
            status: this.seriesService.getEpisodeStatus(user, nextEpisode),
            completedPercent: this.seriesService.getCompletedPercent(user, nextEpisode.id),
          },
        };
      })
      .filter((item): item is NextEpisodeItem => item !== undefined);

    return { nextEpisodes };
  }

  private ensureBalance(user: User, cost: number): void {
    if (user.coinBalance < cost) {
      throw createApiError(API_ERROR_CODES.INSUFFICIENT_BALANCE, {
        context: { userId: user.id },
      });
    }
  }

  private collectActiveSeries(user: User) {
    const activeEpisodeIds = new Set<string>([
      ...user.unlockedEpisodes,
      ...user.watchHistory.map((entry) => entry.episodeId),
    ]);

    return this.seriesService
      .getAllSeries()
      .filter((series) => series.episodes.some((episode) => activeEpisodeIds.has(episode.id)));
  }
}
