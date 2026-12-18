import { z } from "zod";

export const inventory = {
  "auth-api": "ap-south-1",
  "payments-api": "ap-south-1",
  search: "ap-southeast-1",
  notifications: "ap-south-1",
  reports: "eu-west-1",
  "media-resize": "us-east-1",
  "web-gateway": "ap-south-1",
  ledger: "ap-south-1",
} as const;

export type Service = keyof typeof inventory;
export const services = Object.keys(inventory) as Service[];

const observation = z.strictObject({
  date: z.iso.date(),
  service: z.string().regex(/\S/),
  region: z.string().regex(/\S/),
  requests: z.int().nonnegative(),
  errors: z.int().nonnegative(),
  p95_ms: z.int().positive().nullable(),
  cost_usd: z.number().refine((usd) => {
    const cents = Math.round(usd * 100);
    return Number.isSafeInteger(cents) && cents / 100 === usd;
  }, "Expected a USD amount representable in whole cents"),
}).refine(row => row.errors <= row.requests, "Errors exceed requests");

export const dataset = z.array(observation).min(1);
export type Source = z.infer<typeof observation>;
export type Prepared = Omit<Source, "cost_usd" | "service"> & {
  sourceIndex: number;
  service: Service;
  costCents: number | null;
};
