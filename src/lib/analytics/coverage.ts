import { inventory, services, type Prepared, type Service } from "../data/schema";

export function calendar(from: string, to: string) {
  const dates: string[] = [];
  const end = new Date(to);
  for (const day = new Date(from); day <= end; day.setUTCDate(day.getUTCDate() + 1)) {
    dates.push(day.toISOString().slice(0, 10));
  }
  return dates;
}

// Rows have already been deduplicated and restricted to the selection.
export function coverage(
  rows: readonly Prepared[],
  dates: readonly string[],
  selected: readonly Service[] = services,
) {
  const seen = new Set(rows.map(row => row.service + "/" + row.date));
  const missing = [];
  for (const date of dates) {
    for (const service of selected) {
      if (!seen.has(service + "/" + date)) {
        missing.push({ date, service, region: inventory[service] });
      }
    }
  }
  return {
    expected: dates.length * selected.length,
    observed: seen.size,
    validLatency: rows.filter(row => row.p95_ms !== null).length,
    validCost: rows.filter(row => row.costCents !== null).length,
    missing,
  };
}
