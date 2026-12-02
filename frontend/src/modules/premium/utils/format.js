import { getDurationParts } from '../../../utils/utils';

/**
 * Quy đổi thời hạn ngày sang số tháng tương đương để so sánh đơn giá.
 * @param {number} durationDays
 * @returns {number|null}
 */
const getPlanDurationInMonths = (durationDays) => {
  const numericDays = Number(durationDays);
  if (!Number.isFinite(numericDays) || numericDays <= 0) return null;

  const { unit, count } = getDurationParts(numericDays);
  if (unit === 'year') return count * 12;
  if (unit === 'month') return count;
  return numericDays / 30;
};

const getPaidPlanCandidates = (plans = []) =>
  plans
    .map((plan) => {
      const price = Number(plan?.price);
      const durationDays = Number(plan?.durationDays);
      const months = getPlanDurationInMonths(durationDays);
      const pricePerMonth = months ? price / months : Number.NaN;

      return {
        plan,
        durationDays,
        months,
        pricePerMonth,
        currency: String(plan?.currency ?? '').trim().toUpperCase(),
      };
    })
    .filter(
      ({ plan, pricePerMonth, months }) =>
        Number(plan?.price) > 0 &&
        months !== null &&
        Number.isFinite(pricePerMonth)
    );

/**
 * Chọn gói trả phí có chi phí trung bình mỗi tháng thấp nhất trong cùng loại tiền tệ.
 * @param {Array<Object>} plans
 * @returns {Object|null}
 */
export const getBestValuePlan = (plans = []) => {
  const candidates = getPaidPlanCandidates(plans);
  if (candidates.length === 0) return null;

  const comparisonCurrency = candidates[0].currency;

  return candidates
    .filter(({ currency }) => currency === comparisonCurrency)
    .reduce(
      (best, candidate) =>
        candidate.pricePerMonth < best.pricePerMonth ? candidate : best,
      candidates[0]
    ).plan;
};

/**
 * Tính toán đơn giá mỗi tháng và phần trăm tiết kiệm cho từng gói trả phí.
 * Gói mốc là gói có thời hạn ngắn nhất trong cùng loại tiền tệ chính.
 * @param {Array<Object>} plans
 * @returns {Object<string, { pricePerMonth: number, months: number, savingsPercent: number|null, currency: string }>}
 */
export const getPlanPriceMetrics = (plans = []) => {
  const candidates = getPaidPlanCandidates(plans);
  if (candidates.length === 0) return {};

  const comparisonCurrency = candidates[0].currency;
  const sameCurrencyCandidates = candidates.filter(
    ({ currency }) => currency === comparisonCurrency
  );

  const baseline =
    sameCurrencyCandidates.length >= 2
      ? sameCurrencyCandidates.reduce((shortest, candidate) => {
          if (candidate.durationDays < shortest.durationDays) return candidate;
          if (
            candidate.durationDays === shortest.durationDays &&
            candidate.pricePerMonth > shortest.pricePerMonth
          ) {
            return candidate;
          }
          return shortest;
        }, sameCurrencyCandidates[0])
      : null;

  return candidates.reduce((acc, candidate) => {
    const planId = candidate.plan?.id;
    if (planId === undefined || planId === null) return acc;

    let savingsPercent = null;
    if (
      baseline &&
      candidate.currency === comparisonCurrency &&
      candidate.durationDays > baseline.durationDays &&
      baseline.pricePerMonth > 0
    ) {
      const computedSavings = Math.round(
        (1 - candidate.pricePerMonth / baseline.pricePerMonth) * 100
      );
      if (computedSavings > 0) {
        savingsPercent = computedSavings;
      }
    }

    acc[planId] = {
      pricePerMonth: candidate.pricePerMonth,
      months: candidate.months,
      savingsPercent,
      currency: candidate.currency,
    };
    return acc;
  }, {});
};

/**
 * Format ngày giờ thành chuỗi dd/MM/yyyy HH:mm theo locale.
 * @param {string|Date} dateInput
 * @param {string} locale
 * @returns {string}
 */
export const formatDateTime = (dateInput, locale = 'vi-VN') => {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
};
