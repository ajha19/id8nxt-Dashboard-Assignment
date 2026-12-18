import { calendar, coverage } from "../analytics/coverage";
import { dataset, inventory, type Prepared, type Service, type Source } from "./schema";

type Issue = Pick<Source, "date" | "service" | "region"> & {
  type: "duplicate" | "unresolved" | "negative-cost" | "missing-latency" | "missing-day";
  sourceIndexes: number[];
  field?: keyof Source;
  originalValue?: string | number | null;
  action: string;
};

function confirmed(service: string): service is Service {
  return Object.hasOwn(inventory, service);
}

export function prepareUsage(input: unknown) {
  const source = dataset.parse(input);
  const rows: Prepared[] = [];
  const unresolved: (Source & { sourceIndex: number })[] = [];
  const issues: Issue[] = [];
  const first = new Map<string, number>();
  const days = new Set<string>();

  source.forEach((row, sourceIndex) => {
    const { date, service, region, requests, errors, p95_ms, cost_usd } = row;
    const identity = { date, service, region };
    const location = { ...identity, sourceIndexes: [sourceIndex] };
    const key = JSON.stringify([date, service, region, requests, errors, p95_ms, cost_usd]);
    const retained = first.get(key);
    if (retained !== undefined) {
      issues.push({
        ...identity, type: "duplicate", sourceIndexes: [retained, sourceIndex],
        action: "Identical fields. Retained the first occurrence and excluded the repeat.",
      });
      return;
    }
    first.set(key, sourceIndex);

    if (!confirmed(service) || region !== inventory[service]) {
      unresolved.push({ ...row, sourceIndex });
      issues.push({
        ...location, type: "unresolved", field: "service", originalValue: service,
        action: "Outside the confirmed service and region inventory. Kept separately.",
      });
      return;
    }

    // The approved inventory has exactly one region per service.
    const day = service + "/" + date;
    if (days.has(day)) throw new Error("Conflicting observations for " + day);
    days.add(day);

    if (p95_ms === null) {
      issues.push({
        ...location, type: "missing-latency", field: "p95_ms", originalValue: null,
        action: "No P95 measurement. Excluded latency only.",
      });
    }
    if (cost_usd < 0) {
      issues.push({
        ...location, type: "negative-cost", field: "cost_usd", originalValue: cost_usd,
        action: "Undocumented negative amount. Excluded cost only.",
      });
    }
    rows.push({
      ...identity, service, sourceIndex, requests, errors, p95_ms,
      costCents: cost_usd < 0 ? null : Math.round(cost_usd * 100),
    });
  });

  const dates = source.map(row => row.date).sort();
  const from = dates[0]!;
  const to = dates[dates.length - 1]!;
  const counts = coverage(rows, calendar(from, to));
  for (const gap of counts.missing) {
    issues.push({
      ...gap, type: "missing-day", sourceIndexes: [],
      action: "No confirmed observation. Preserved the gap.",
    });
  }
  return { from, to, sourceCount: source.length, rows, unresolved, issues, coverage: counts };
}
