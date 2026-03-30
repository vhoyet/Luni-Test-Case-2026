import { PricingService } from './pricing.service';

describe('PricingService', () => {
  let pricingService: PricingService;

  beforeEach(() => {
    pricingService = new PricingService();
  });

  it('returns false before the happy hour window', () => {
    expect(pricingService.isHappyHour(new Date('2025-03-05T17:59:59Z'))).toBe(false);
  });

  it('returns true at the start of the happy hour window', () => {
    expect(pricingService.isHappyHour(new Date('2025-03-05T18:00:00Z'))).toBe(true);
  });

  it('returns false at the end of the happy hour window', () => {
    expect(pricingService.isHappyHour(new Date('2025-03-05T20:00:00Z'))).toBe(false);
  });

  it('applies the discounted single unlock cost during happy hour', () => {
    expect(pricingService.getSingleUnlockCost(new Date('2025-03-05T18:30:00Z'))).toBe(8);
  });

  it('returns the standard single unlock cost outside happy hour', () => {
    expect(pricingService.getSingleUnlockCost(new Date('2025-03-05T10:00:00Z'))).toBe(10);
  });

  it('computes the batch cost at seven coins per episode', () => {
    expect(pricingService.getBatchUnlockCost(3)).toBe(21);
    expect(pricingService.getBatchUnlockCostPerEpisode()).toBe(7);
  });
});
