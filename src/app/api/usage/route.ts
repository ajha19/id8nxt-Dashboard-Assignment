import { filters } from "../../../lib/filters";
import { getUsage } from "../../../lib/usage-service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  if (params.getAll("from").length > 1 || params.getAll("to").length > 1) {
    return Response.json({ error: "Only service may be repeated." }, { status: 400 });
  }
  const parsed = filters.safeParse({
    ...Object.fromEntries(params), service: params.getAll("service"),
  });
  if (!parsed.success) {
    const details = parsed.error.issues.map(({ path, message }) => ({ path, message }));
    return Response.json({ error: "Invalid usage filters", details }, { status: 400 });
  }

  try {
    return Response.json(await getUsage(parsed.data));
  } catch (error) {
    console.error("Usage data unavailable", error);
    return Response.json({ error: "Usage data unavailable" }, { status: 500 });
  }
}
