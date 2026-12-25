import { runDailyOutfit } from "../../lib/daily-outfit.ts";
import { usageClient } from "../../lib/server.ts";
export default async function handle(request: Request) {
  if (request.method !== "POST") return;
  const body = await request.json().catch(() => null);
  if (
    typeof body?.ticket !== "string" ||
    !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(body.ticket)
  )
    return;
  await runDailyOutfit(usageClient(), body.ticket);
}
