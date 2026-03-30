import { HttpStatus, Injectable } from '@nestjs/common';
import { PricingService } from '../pricing/pricing.service';
import { User } from '../../support/entities/entities';
import { ApiError } from '../../support/errors/api.error';
import { SeriesService } from '../series/series.service';
import { UsersStore } from './users.store';

export interface UnlockEpisodeResponse {
  unlockedEpisode: string;
  cost: number;
  newBalance: number;
  happyHour: boolean;
}

export interface UnlockBatchResponse {
  unlockedEpisodes: string[];
  costPerEpisode: number;
  totalCost: number;
  newBalance: number;
  happyHour: boolean;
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

  getUserOrFail(userId: string): User {
    const user = this.usersStore.findById(userId);
    if (!user) {
      throw new ApiError('USER_NOT_FOUND', `User ${userId} was not found.`, HttpStatus.NOT_FOUND);
    }

    return user;
  }

  unlockEpisode(userId: string, episodeId: string, requestDate: Date = new Date()): UnlockEpisodeResponse {
    const user = this.getUserOrFail(userId);
    const { series, episode } = this.seriesService.getEpisodeOrFail(episodeId);

    if (episode.tier === 'free' || user.unlockedEpisodes.includes(episode.id)) {
      throw new ApiError(
        'ALREADY_UNLOCKED',
        `Episode ${episode.id} is already accessible for this user.`,
        HttpStatus.BAD_REQUEST,
      );
    }

    if (!this.seriesService.canUnlockEpisode(user, series, episode)) {
      throw new ApiError(
        'PREREQUISITE_NOT_MET',
        `Episode ${episode.id} cannot be unlocked before previous episodes are completed or unlocked.`,
        HttpStatus.BAD_REQUEST,
      );
    }

    const cost = this.pricingService.getSingleUnlockCost(requestDate);
    const happyHour = this.pricingService.isHappyHour(requestDate);
    this.ensureBalance(user, cost);

    user.coinBalance -= cost;
    user.unlockedEpisodes = [...user.unlockedEpisodes, episode.id];
    this.usersStore.save(user);

    return {
      unlockedEpisode: episode.id,
      cost,
      newBalance: user.coinBalance,
      happyHour,
    };
  }

  unlockBatch(userId: string, seriesId: string): UnlockBatchResponse {
    const user = this.getUserOrFail(userId);
    const series = this.seriesService.getSeriesOrFail(seriesId);
    const remainingPremiumEpisodes = this.seriesService.getRemainingPremiumEpisodes(user, series);

    if (remainingPremiumEpisodes.length === 0) {
      throw new ApiError(
        'NO_EPISODES_TO_UNLOCK',
        `Series ${series.id} has no remaining premium episodes to unlock.`,
        HttpStatus.BAD_REQUEST,
      );
    }

    const totalCost = this.pricingService.getBatchUnlockCost(remainingPremiumEpisodes.length);
    this.ensureBalance(user, totalCost);

    const unlockedEpisodes = [...user.unlockedEpisodes];
    for (const episode of remainingPremiumEpisodes) {
      if (!unlockedEpisodes.includes(episode.id)) {
        unlockedEpisodes.push(episode.id);
      }
    }

    user.coinBalance -= totalCost;
    user.unlockedEpisodes = unlockedEpisodes;
    this.usersStore.save(user);

    return {
      unlockedEpisodes: remainingPremiumEpisodes.map((episode) => episode.id),
      costPerEpisode: this.pricingService.getBatchUnlockCostPerEpisode(),
      totalCost,
      newBalance: user.coinBalance,
      happyHour: false,
    };
  }

  getNextEpisodes(userId: string): NextEpisodesResponse {
    const user = this.getUserOrFail(userId);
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
      throw new ApiError(
        'INSUFFICIENT_BALANCE',
        `User ${user.id} does not have enough coins.`,
        HttpStatus.BAD_REQUEST,
      );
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
