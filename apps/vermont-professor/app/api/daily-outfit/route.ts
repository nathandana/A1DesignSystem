import { after } from "next/server";
import { endpoint, rememberTimeZone, usageClient } from "../../../lib/server";
import { AppError, wearerDay } from "../../../lib/wardrobe";
import {
  dispatchDailyOutfit,
  ensureDailyOutfit,
  runDailyOutfit,
} from "../../../lib/daily-outfit";

export function POST(request: Request) {
  return endpoint(request, async (session) => {
    if (!process.env.OPENAI_API_KEY)
      throw new AppError(503, "The daily stylist is unavailable.");
    const body = await request.json(),
      zone = await rememberTimeZone(request, session);
    const db = usageClient(),
      origin = new URL(request.url);
    return ensureDailyOutfit(
      db,
      session.owner,
      wearerDay(zone),
      body.retry === true,
      async (ticket) => {
        if (["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname))
          after(() => runDailyOutfit(db, ticket));
        else await dispatchDailyOutfit(origin.origin, ticket);
      },
    );
  });
}
