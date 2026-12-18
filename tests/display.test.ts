import { expect, test } from "vitest";
import { count, ms, percent, query, startDate, usd } from "../src/lib/display";

test("preset dates include the last observed day", () => {
  expect(startDate("2026-10-30",7)).toBe("2026-10-24");
  expect(startDate("2026-10-30",14)).toBe("2026-10-17");
});

test("shareable filters preserve repeated keys, case and inclusive dates", () => {
  expect(query(["search","auth-api"],"2026-10-01","2026-10-09"))
    .toBe("service=search&service=auth-api&from=2026-10-01&to=2026-10-09");
  expect(query([])).toBe("");
});

test("unavailable measurements stay distinct from measured zero", () => {
  for (const format of [count, ms, percent, usd]) {
    expect(format(null)).toBe("—");
    expect(format(0)).not.toBe("—");
  }
  expect(usd(1671325)).toBe("$16,713.25");
  expect(percent(167518/44229319)).toBe("0.379%");
});
