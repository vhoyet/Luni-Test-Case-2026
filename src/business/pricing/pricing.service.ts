import { Injectable } from '@nestjs/common';

const HAPPY_HOUR_START_UTC = 18;
const HAPPY_HOUR_END_UTC = 20;
const STANDARD_SINGLE_UNLOCK_COST = 10;
const HAPPY_HOUR_SINGLE_UNLOCK_COST = 8;
const BATCH_UNLOCK_COST_PER_EPISODE = 7;

@Injectable()
export class PricingService {
  isHappyHour(date: Date = new Date()): boolean {
    const hour = date.getUTCHours();
    return hour >= HAPPY_HOUR_START_UTC && hour < HAPPY_HOUR_END_UTC;
  }

  getSingleUnlockCost(date: Date = new Date()): number {
    return this.isHappyHour(date)
      ? HAPPY_HOUR_SINGLE_UNLOCK_COST
      : STANDARD_SINGLE_UNLOCK_COST;
  }

  getBatchUnlockCost(episodeCount: number): number {
    return episodeCount * BATCH_UNLOCK_COST_PER_EPISODE;
  }

  getBatchUnlockCostPerEpisode(): number {
    return BATCH_UNLOCK_COST_PER_EPISODE;
  }
}
