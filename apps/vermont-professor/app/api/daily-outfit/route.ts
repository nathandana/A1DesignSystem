import { after } from "next/server";
import { endpoint, rememberTimeZone, usageClient } from "../../../lib/server";
import { AppError, nextCalendarDay, wearerDay } from "../../../lib/wardrobe";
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
    const today = wearerDay(zone);
    const day = body.day === undefined ? today : body.day;
    if (day !== today && day !== nextCalendarDay(today))
      throw new AppError(
        409,
        "Open Today or Tomorrow in Stylist to generate an outfit for that day. Use Future to plan a later date.",
      );
    const db = usageClient(),
      origin = new URL(request.url);
    return ensureDailyOutfit(
      db,
      session.owner,
      day,
      body.retry === true,
      async (ticket) => {
        if (["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname))
          after(() => runDailyOutfit(db, ticket));
        else await dispatchDailyOutfit(origin.origin, ticket);
      },
    );
  });
}
