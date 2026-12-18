import type { Prepared } from "../data/schema";
import { aggregate } from "./aggregate";

export function searchInsights(rows: readonly Prepared[], dates: readonly string[]) {
  if (dates.length < 14) return [];

  function windowMetrics(days: string[]) {
    const observations = rows.filter(r => r.service === "search" && days.includes(r.date));
    if (observations.length !== 7 || observations.some(r => r.p95_ms === null)) return null;
    const { totalRequests, totalErrors, errorRate, averageDailyP95Ms } = aggregate(observations);
    if (errorRate === null || averageDailyP95Ms === null) return null;
    return {
      from: days[0]!, to: days[6]!, totalRequests, totalErrors, errorRate, averageDailyP95Ms,
    };
  }

  const first = windowMetrics(dates.slice(0, 7));
  const last = windowMetrics(dates.slice(-7));
  if (!first || !last) return [];

  // Product heuristics, independent of any service-level objective.
  const change = last.errorRate - first.errorRate;
  if (last.errorRate < 2 * first.errorRate || change < 0.005 ||
      last.averageDailyP95Ms < 1.5 * first.averageDailyP95Ms) return [];

  return [{
    type: "search-degradation",
    service: "search",
    method: "First and last seven calendar days. Each window uses total errors divided by total requests and the arithmetic mean of seven daily Search P95 measurements.",
    first, last,
    errorRateChangePercentagePoints: change * 100,
    latencyMultiplier: last.averageDailyP95Ms / first.averageDailyP95Ms,
  }];
}
