import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { prepareUsage } from "./prepare-usage";

export async function loadUsage() {
  const raw = await readFile(join(process.cwd(), "service-usage.json"), "utf8");
  return prepareUsage(JSON.parse(raw));
}
