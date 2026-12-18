import { expect, test } from "vitest";
import { GET } from "../src/app/api/usage/route";
import type { getUsage } from "../src/lib/usage-service";

function request(query: string) {
  return GET(new Request("http://localhost/api/usage?" + query));
}

async function usage(query = ""): Promise<Awaited<ReturnType<typeof getUsage>>> {
  const response = await request(query);
  expect(response.status).toBe(200);
  return response.json();
}

test("default response exposes all sections and keeps unresolved data separate", async () => {
  const data = await usage();
  expect(Object.keys(data).sort()).toEqual(["coverage", "insights", "meta", "quality", "series", "services", "summary"]);
  expect(data.summary.validCostCents).toBe(1671325);
  expect(data.quality.issues).toHaveLength(6);
  expect(data.quality.unresolved).toMatchObject([{ service: "Payments-API", requests: 588035 }]);
});

test("inclusive multi-service filter deduplicates parameters and weights errors", async () => {
  const data = await usage("service=auth-api&service=payments-api&service=auth-api&from=2026-10-01&to=2026-10-02");
  expect(data.coverage.expected).toBe(4);
  expect(data.summary.errorRate).toBe((263 + 434 + 406 + 393) / (179502 + 96720 + 181766 + 91644));
  expect(data.summary.validCostCents).toBe(3913 + 9834 + 3939 + 9334);
  expect(data.series).toHaveLength(2);
});

test.each([
  ["search", "09", 273809, 1695, 248, null],
  ["media-resize", "05", 56975, 584, null, 7688],
  ["payments-api", "12", 92895, 280, 167, 9204],
  ["payments-api", "19", 95398, 445, 183, 9698],
  ["web-gateway", "19", null, null, null, null],
] as const)("%s on Oct %s preserves field eligibility", async (service, day, requests, errors, averageDailyP95Ms, validCostCents) => {
  const date = "2026-10-" + day;
  const data = await usage(`service=${service}&from=${date}&to=${date}`);
  expect(data.summary).toMatchObject({ totalRequests: requests, totalErrors: errors, averageDailyP95Ms, validCostCents });
  expect(data.series).toMatchObject([{ date, requests, errors, averageDailyP95Ms }]);
  expect(data.coverage.observed).toBe(requests === null ? 0 : 1);
  expect(data.coverage.validCost).toBe(validCostCents === null ? 0 : 1);
});

test("comparison dates follow selection and require two full Search weeks", async () => {
  expect((await usage("from=2026-10-17")).insights).toMatchObject([{
    first: { from: "2026-10-17", to: "2026-10-23" },
    last: { from: "2026-10-24", to: "2026-10-30" },
  }]);
  expect((await usage("from=2026-10-18")).insights).toEqual([]);
  expect((await usage("service=ledger")).insights).toEqual([]);
  expect((await usage("to=2026-10-14")).insights).toEqual([]);
});

test("clip to dataset boundaries and return an empty range outside them", async () => {
  expect((await usage("from=2026-09-01&to=2026-10-01")).coverage.expected).toBe(8);
  expect(await usage("from=2026-11-01")).toMatchObject({
    meta: { effectiveRange: null }, series: [], coverage: { expected: 0 },
    summary: { totalRequests: null, validCostCents: null, errorRate: null },
  });
});

test.each(["from=2026-02-29", "to=2026-10-32", "from=Oct", "from=2026-10-02&to=2026-10-01",
  "service=Payments-API", "service=unknown", "service=", "to=2026-10-01&to=2026-10-02", "other=x",
])("rejects invalid filter %s", async query => {
  const response = await request(query);
  expect(response.status).toBe(400);
  expect(await response.json()).toHaveProperty("error");
});
