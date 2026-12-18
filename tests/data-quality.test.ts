import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { loadUsage } from "../src/lib/data/load-usage";
import { prepareUsage } from "../src/lib/data/prepare-usage";
import { dataset, services } from "../src/lib/data/schema";

const bytes = readFileSync("service-usage.json");
const source = dataset.parse(JSON.parse(bytes.toString()));
const data = await loadUsage();
const { rows, issues, unresolved } = data;

test("the supplied bytes and all 241 source records are preserved", () => {
  expect(createHash("sha256").update(bytes).digest("hex")).toBe(
    "b819e48538d09905f4a7a8b7c9cafab2da390ae0dc642480c698ec87220412c3",
  );
  expect(data.sourceCount).toBe(241);
  const snapshot = structuredClone(source);
  prepareUsage(source);
  expect(source).toEqual(snapshot);
});

test("only the second identical payment occurrence is removed", () => {
  expect(source[89]).toEqual(source[90]);
  expect(issues.filter(i => i.type === "duplicate")).toMatchObject([
    { sourceIndexes: [89, 90], service: "payments-api", date: "2026-10-12" },
  ]);
  expect(rows.filter(r => r.service === "payments-api" && r.date === "2026-10-12"))
    .toMatchObject([{ sourceIndex: 89, requests: 92895, errors: 280, costCents: 9204 }]);
});

test("the case variant remains intact and separate from both confirmed services", () => {
  expect(unresolved).toEqual([{ ...source[151], sourceIndex: 151 }]);
  expect(unresolved[0]).toMatchObject({ service: "Payments-API", requests: 588035 });
  expect(rows.filter(r => r.date === "2026-10-19" && r.service === "payments-api"))
    .toMatchObject([{ requests: 95398, errors: 445, costCents: 9698 }]);
  expect(new Set(rows.map(r => r.service))).toEqual(new Set(services));
  expect(services).toHaveLength(8);
});

test("negative cost alone is excluded", () => {
  expect(rows.filter(r => r.costCents === null)).toMatchObject([{
    service: "search", date: "2026-10-09", requests: 273809, errors: 1695, p95_ms: 248,
  }]);
  expect(issues.find(i => i.type === "negative-cost")).toMatchObject({
    originalValue: -130.28, sourceIndexes: [66],
  });
});

test("both null P95 measurements retain valid costs and traffic", () => {
  expect(rows.filter(r => r.p95_ms === null)).toMatchObject([
    { service: "media-resize", date: "2026-10-05", requests: 56975, errors: 584, costCents: 7688 },
    { service: "auth-api", date: "2026-10-15", requests: 179434, errors: 425, costCents: 4226 },
  ]);
});

test("every eligible value reconciles to its original observation", () => {
  for (const { sourceIndex, costCents, ...metrics } of rows) {
    const { cost_usd, ...original } = source[sourceIndex]!;
    expect(metrics).toEqual(original);
    if (cost_usd >= 0) {
      expect(Number.isSafeInteger(costCents)).toBe(true);
      expect(costCents! / 100).toBe(cost_usd);
    }
  }
});

test("six issues are traceable to the source or an explicit gap", () => {
  expect(issues.map(i => [i.type, i.sourceIndexes])).toEqual([
    ["missing-latency", [37]], ["negative-cost", [66]], ["duplicate", [89, 90]],
    ["missing-latency", [113]], ["unresolved", [151]], ["missing-day", []],
  ]);
});
