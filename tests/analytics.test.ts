import { expect, test } from "vitest";
import { aggregate } from "../src/lib/analytics/aggregate";
import { loadUsage } from "../src/lib/data/load-usage";
import { getUsage } from "../src/lib/usage-service";
import { services } from "../src/lib/data/schema";

const all = await getUsage({ service: services });

test("weighted baseline uses all eligible service-days exactly once", () => {
  expect(all.summary).toEqual({
    totalRequests: 44229319, totalErrors: 167518, errorRate: 167518 / 44229319,
    validCostCents: 1671325, averageDailyP95Ms: 70132 / 237, serviceCount: 8,
  });
  expect(all.coverage).toMatchObject({ expected: 240, observed: 239, validLatency: 237, validCost: 238 });
  expect(all.services.reduce((sum, r) => sum + r.validCostCents!, 0)).toBe(1671325);
  expect(all.series).toHaveLength(30);
  expect(all.series[18]).toMatchObject({ observedObservations: 7, expectedObservations: 8 });
});

test("Search has independent cost coverage and weighted metrics", () => {
  expect(all.services.find(r => r.service === "search")).toMatchObject({
    totalRequests: 6930654, totalErrors: 79002, errorRate: 79002 / 6930654,
    averageDailyP95Ms: 13651 / 30, validCostCents: 331421,
    coverage: { observed: 30, validCost: 29, validLatency: 30 },
  });
});

test("Search compares disjoint calendar weeks with weighted rates", () => {
  expect(all.insights).toMatchObject([{
    type: "search-degradation",
    first: {
      from: "2026-10-01", to: "2026-10-07", totalRequests: 1636265,
      totalErrors: 10272, errorRate: 10272 / 1636265, averageDailyP95Ms: 1671 / 7,
    },
    last: {
      from: "2026-10-24", to: "2026-10-30", totalRequests: 1564182,
      totalErrors: 42156, errorRate: 42156 / 1564182, averageDailyP95Ms: 7411 / 7,
    },
  }]);
  expect(all.insights[0]?.errorRateChangePercentagePoints).toBeCloseTo(2.0673116, 6);
});

test("no eligible observations yield no measurements", async () => {
  const { rows } = await loadUsage();
  expect(aggregate(rows.filter(r => r.service === "web-gateway" && r.date === "2026-10-19")))
    .toEqual({ totalRequests: null, totalErrors: null, errorRate: null,
      validCostCents: null, averageDailyP95Ms: null });
});
