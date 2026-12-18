import type { getUsage } from "./usage-service";

export type Usage = Awaited<ReturnType<typeof getUsage>>;
export type Row = Usage["services"][number];
type Value = number | null;
export const count = (n: Value) => n?.toLocaleString("en-US") ?? "—";
export const percent = (n: Value, digits = 3) => n === null ? "—" : (n * 100).toFixed(digits) + "%";
export const ms = (n: Value) => n === null ? "—" : n.toFixed(1) + " ms";
export const usd = (n: Value) => n === null ? "—" : (n / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
export const dateLabel = (iso: string) => new Date(iso).toLocaleDateString("en-US", {
  month: "short", day: "numeric", timeZone: "UTC",
});
export function range(from: string, to: string) {
  return from === to ? dateLabel(from) : dateLabel(from) + " – " + dateLabel(to);
}
export function startDate(end: string, days: number) {
  const date = new Date(end);
  date.setUTCDate(date.getUTCDate() - days + 1);
  return date.toISOString().slice(0, 10);
}
export function query(services: string[], from?: string, to?: string) {
  const params = new URLSearchParams();
  services.forEach(s => params.append("service", s));
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  return params.toString();
}
