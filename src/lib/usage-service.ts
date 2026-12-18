import { aggregate } from "./analytics/aggregate";
import { calendar, coverage } from "./analytics/coverage";
import { searchInsights } from "./analytics/insights";
import { loadUsage } from "./data/load-usage";
import { inventory, services } from "./data/schema";
import type { Filters } from "./filters";

export async function getUsage(filters: Filters) {
  const data = await loadUsage();
  const selected = filters.service;
  const from = filters.from && filters.from > data.from ? filters.from : data.from;
  const to = filters.to && filters.to < data.to ? filters.to : data.to;
  const dates = calendar(from, to);
  const rows = data.rows.filter(r =>
    selected.includes(r.service) && r.date >= from && r.date <= to
  );

  return {
    meta: {
      available: { from: data.from, to: data.to, services },
      filters, effectiveRange: dates.length ? { from, to } : null,
      averageDailyP95Ms: "Arithmetic mean of eligible service-day P95 measurements in milliseconds.",
      errorRate: "Total errors divided by total requests (ratio).",
    },
    summary: { ...aggregate(rows), serviceCount: new Set(rows.map(r => r.service)).size },
    coverage: coverage(rows, dates, selected),
    series: dates.map(date => {
      const day = rows.filter(r => r.date === date);
      const metrics = aggregate(day);
      return {
        date, validCostCents: metrics.validCostCents, requests: metrics.totalRequests, errors: metrics.totalErrors,
        errorRate: metrics.errorRate, averageDailyP95Ms: metrics.averageDailyP95Ms,
        expectedObservations: selected.length, observedObservations: day.length,
        validLatencyObservations: day.filter(r => r.p95_ms !== null).length,
      };
    }),
    services: selected.map(service => {
      const subset = rows.filter(r => r.service === service);
      return {
        service, region: inventory[service], ...aggregate(subset),
        coverage: coverage(subset, dates, [service]),
      };
    }),
    insights: searchInsights(rows, dates),
    quality: {
      sourceCount: data.sourceCount,
      unresolved: data.unresolved,
      issues: data.issues.map(issue => ({
        ...issue,
        inSelection: selected.some(s => s === issue.service) && dates.includes(issue.date),
      })),
    },
  };
}
