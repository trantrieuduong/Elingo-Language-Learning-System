import { describe, it, expect } from 'vitest';
import { getBestValuePlan, getPlanPriceMetrics } from '@/modules/premium/utils/format';

describe('premium format utils', () => {
  const samplePlans = [
    { id: 1, name: '1 Month', price: 100000, currency: 'VND', durationDays: 30 },
    { id: 2, name: '3 Months', price: 240000, currency: 'VND', durationDays: 90 },
    { id: 3, name: '1 Year', price: 720000, currency: 'VND', durationDays: 365 },
  ];

  describe('getBestValuePlan', () => {
    it('selects the paid plan with the lowest monthly price', () => {
      const best = getBestValuePlan(samplePlans);
      expect(best?.id).toBe(3);
    });

    it('returns null when there are no valid paid plans', () => {
      expect(getBestValuePlan([{ id: 1, price: 0, durationDays: 30 }])).toBeNull();
      expect(getBestValuePlan([{ id: 2, price: 500000, durationDays: 0 }])).toBeNull();
    });
  });

  describe('getPlanPriceMetrics', () => {
    it('calculates pricePerMonth and savingsPercent relative to the shortest plan', () => {
      const metrics = getPlanPriceMetrics(samplePlans);

      expect(metrics[1]).toEqual({
        pricePerMonth: 100000,
        months: 1,
        savingsPercent: null,
        currency: 'VND',
      });
      expect(metrics[2]).toEqual({
        pricePerMonth: 80000,
        months: 3,
        savingsPercent: 20,
        currency: 'VND',
      });
      expect(metrics[3]).toEqual({
        pricePerMonth: 60000,
        months: 12,
        savingsPercent: 40,
        currency: 'VND',
      });
    });

    it('omits savingsPercent when only one paid plan exists or currency differs', () => {
      const single = getPlanPriceMetrics([samplePlans[0]]);
      expect(single[1].savingsPercent).toBeNull();

      const mixedCurrency = getPlanPriceMetrics([
        samplePlans[0],
        { id: 4, name: 'USD Year', price: 30, currency: 'USD', durationDays: 365 },
      ]);
      expect(mixedCurrency[4].savingsPercent).toBeNull();
    });

    it('ignores free or lifetime plans', () => {
      const metrics = getPlanPriceMetrics([
        { id: 10, price: 0, currency: 'VND', durationDays: 30 },
        { id: 11, price: 990000, currency: 'VND', durationDays: 0 },
        ...samplePlans,
      ]);
      expect(metrics[10]).toBeUndefined();
      expect(metrics[11]).toBeUndefined();
      expect(metrics[2].savingsPercent).toBe(20);
    });
  });
});
