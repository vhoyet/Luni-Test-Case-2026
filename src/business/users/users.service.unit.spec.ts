import { HttpException } from '@nestjs/common';
import { PricingService } from '../pricing/pricing.service';
import { SeriesService } from '../series/series.service';
import { SeriesStore } from '../series/series.store';
import { UsersStore } from './users.store';
import { UsersService } from './users.service';
import { JsonDataService } from '../../support/data-access/json-data.service';
import { API_ERROR_CODES } from '../../support/errors/error-codes';

function createTestingServices() {
  const jsonDataService = new JsonDataService();
  const usersStore = new UsersStore(jsonDataService);
  const seriesStore = new SeriesStore(jsonDataService);
  const pricingService = new PricingService();

  usersStore.onModuleInit();
  seriesStore.onModuleInit();

  const seriesService = new SeriesService(seriesStore, pricingService);
  const usersService = new UsersService(usersStore, seriesService, pricingService);

  return {
    usersService,
    usersStore,
  };
}

function getErrorResponse(error: unknown) {
  if (!(error instanceof HttpException)) {
    throw error;
  }

  return error.getResponse() as {
    code: string;
    message: string;
    context?: Record<string, string>;
  };
}

function expectApiError(
  action: () => unknown,
  expected: {
    code: string;
    context?: Record<string, string>;
  },
) {
  try {
    action();
    throw new Error('Expected action to throw an HttpException');
  } catch (error) {
    expect(getErrorResponse(error)).toMatchObject(expected);
  }
}

describe('UsersService', () => {
  it('applies happy hour pricing for a single unlock', () => {
    const { usersService, usersStore } = createTestingServices();

    const response = usersService.unlockEpisode(
      'user-2',
      'ep-202',
      new Date('2025-03-05T18:30:00Z'),
    );

    expect(response).toEqual({
      unlockedEpisode: 'ep-202',
      cost: 8,
      newBalance: 2,
    });
    expect(usersStore.findById('user-2')?.unlockedEpisodes).toContain('ep-202');
  });

  it('returns USER_NOT_FOUND when the user does not exist', () => {
    const { usersService } = createTestingServices();

    expectApiError(
      () => usersService.unlockEpisode('missing-user', 'ep-202'),
      {
        code: API_ERROR_CODES.USER_NOT_FOUND,
        context: {
          userId: 'missing-user',
        },
      },
    );
  });

  it('returns EPISODE_NOT_FOUND when the episode does not exist', () => {
    const { usersService } = createTestingServices();

    expectApiError(
      () => usersService.unlockEpisode('user-1', 'missing-episode'),
      {
        code: API_ERROR_CODES.EPISODE_NOT_FOUND,
        context: {
          episodeId: 'missing-episode',
        },
      },
    );
  });

  it('returns ALREADY_UNLOCKED when unlocking an already accessible episode', () => {
    const { usersService } = createTestingServices();

    expectApiError(
      () => usersService.unlockEpisode('user-1', 'ep-103'),
      {
        code: API_ERROR_CODES.ALREADY_UNLOCKED,
        context: {
          userId: 'user-1',
          seriesId: 'series-1',
          episodeId: 'ep-103',
        },
      },
    );
  });

  it('returns PREREQUISITE_NOT_MET when previous episodes are not completed or unlocked', () => {
    const { usersService } = createTestingServices();

    expectApiError(
      () => usersService.unlockEpisode('user-1', 'ep-105', new Date('2025-03-05T10:00:00Z')),
      {
        code: API_ERROR_CODES.PREREQUISITE_NOT_MET,
        context: {
          userId: 'user-1',
          seriesId: 'series-1',
          episodeId: 'ep-105',
        },
      },
    );
  });

  it('returns INSUFFICIENT_BALANCE when a user cannot afford a single unlock', () => {
    const { usersService, usersStore } = createTestingServices();
    const user = usersStore.findById('user-2');

    if (!user) {
      throw new Error('Expected seeded user to exist');
    }

    usersStore.save({
      ...user,
      coinBalance: 9,
    });

    expectApiError(
      () => usersService.unlockEpisode('user-2', 'ep-202', new Date('2025-03-05T10:00:00Z')),
      {
        code: API_ERROR_CODES.INSUFFICIENT_BALANCE,
        context: {
          userId: 'user-2',
        },
      },
    );
  });

  it('unlocks all remaining premium episodes in batch and updates the balance', () => {
    const { usersService, usersStore } = createTestingServices();

    const response = usersService.unlockBatch('user-1', 'series-1');

    expect(response).toEqual({
      unlockedEpisodes: ['ep-104', 'ep-105'],
      costPerEpisode: 7,
      totalCost: 14,
      newBalance: 36,
    });
    expect(usersStore.findById('user-1')?.unlockedEpisodes).toEqual([
      'ep-103',
      'ep-104',
      'ep-105',
    ]);
  });

  it('returns SERIES_NOT_FOUND when batch unlocking an unknown series', () => {
    const { usersService } = createTestingServices();

    expectApiError(
      () => usersService.unlockBatch('user-1', 'missing-series'),
      {
        code: API_ERROR_CODES.SERIES_NOT_FOUND,
        context: {
          seriesId: 'missing-series',
        },
      },
    );
  });

  it('returns NO_EPISODES_TO_UNLOCK when all premium episodes are already unlocked', () => {
    const { usersService, usersStore } = createTestingServices();
    const user = usersStore.findById('user-1');

    if (!user) {
      throw new Error('Expected seeded user to exist');
    }

    usersStore.save({
      ...user,
      unlockedEpisodes: ['ep-103', 'ep-104', 'ep-105'],
    });

    expectApiError(
      () => usersService.unlockBatch('user-1', 'series-1'),
      {
        code: API_ERROR_CODES.NO_EPISODES_TO_UNLOCK,
        context: {
          userId: 'user-1',
          seriesId: 'series-1',
        },
      },
    );
  });

  it('returns INSUFFICIENT_BALANCE when a user cannot afford a batch unlock', () => {
    const { usersService } = createTestingServices();

    expectApiError(
      () => usersService.unlockBatch('user-2', 'series-2'),
      {
        code: API_ERROR_CODES.INSUFFICIENT_BALANCE,
        context: {
          userId: 'user-2',
        },
      },
    );
  });

  it('returns the first incomplete episode for each active series', () => {
    const { usersService } = createTestingServices();

    const response = usersService.getNextEpisodes('user-1');

    expect(response).toEqual({
      nextEpisodes: [
        {
          seriesId: 'series-1',
          seriesTitle: 'Le Piège',
          episode: {
            episodeId: 'ep-103',
            number: 3,
            title: 'Le doute',
            status: 'unlocked',
            completedPercent: 45,
          },
        },
      ],
    });
  });
});
