import type { Prepared } from "../data/schema";

export function aggregate(rows: readonly Prepared[]) {
  let requests = 0;
  let errors = 0;
  let validCostCents: number | null = null;
  let latencySum = 0;
  let latencyCount = 0;

  for (const row of rows) {
    requests += row.requests;
    errors += row.errors;
    if (row.costCents !== null) {
      validCostCents = (validCostCents ?? 0) + row.costCents;
    }
    if (row.p95_ms !== null) {
      latencySum += row.p95_ms;
      latencyCount++;
    }
  }

  return {
    totalRequests: rows.length ? requests : null,
    totalErrors: rows.length ? errors : null,
    errorRate: requests ? errors / requests : null,
    validCostCents,
    averageDailyP95Ms: latencyCount ? latencySum / latencyCount : null,
  };
}
