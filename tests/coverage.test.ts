import { expect, test } from "vitest";
import { loadUsage } from "../src/lib/data/load-usage";

const { from, to, coverage, rows } = await loadUsage();

test("coverage counts unique confirmed days and field eligibility", () => {
  expect([from, to]).toEqual(["2026-10-01", "2026-10-30"]);
  expect(rows).toHaveLength(239);
  expect(coverage).toEqual({
    expected: 240, observed: 239, validLatency: 237, validCost: 238,
    missing: [{ date: "2026-10-19", service: "web-gateway", region: "ap-south-1" }],
  });
});

test("October 19 contains seven confirmed services and no invented gateway row", () => {
  const day = rows.filter(row => row.date === "2026-10-19");
  expect(day).toHaveLength(7);
  expect(day.some(row => row.service === "web-gateway")).toBe(false);
});
