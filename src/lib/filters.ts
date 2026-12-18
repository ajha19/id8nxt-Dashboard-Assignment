import { z } from "zod";
import { services } from "./data/schema";

export const filters = z.strictObject({
  service: z.array(z.enum(services, { error: "Select a confirmed service using its exact name." }))
    .transform(values => values.length ? [...new Set(values)] : services),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
}).refine(({ from, to }) => !from || !to || from <= to, "from must be on or before to");

export type Filters = z.output<typeof filters>;
