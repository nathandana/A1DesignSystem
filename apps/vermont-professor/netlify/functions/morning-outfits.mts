import {
  dispatchDailyOutfit,
  ensureDailyOutfit,
} from "../../lib/daily-outfit.ts";
import { check, usageClient } from "../../lib/server.ts";
import { outfitCalendar } from "../../lib/wardrobe.ts";

export const config = { schedule: "5 * * * *" };
export default async function morningOutfits() {
  if (!process.env.OPENAI_API_KEY) return;
  const db = usageClient(),
    now = new Date();
  for (let offset = 0; ; offset += 100) {
    const result = await db
      .from("vp_members")
      .select("user_id,forecast_location,stylist_timezone")
      .order("user_id")
      .range(offset, offset + 99);
    check(result.error);
    const members = result.data ?? [];
    const queued = await Promise.allSettled(
      members.map(async (m) => {
        const zone =
          m.stylist_timezone ||
          m.forecast_location?.timezone ||
          "America/New_York";
        const hour = Number(
          new Intl.DateTimeFormat("en-GB", {
            hour: "2-digit",
            hourCycle: "h23",
            timeZone: zone,
          }).format(now),
        );
        if (hour >= 5)
          await ensureDailyOutfit(
            db,
            m.user_id,
            outfitCalendar(zone, now).day,
            false,
            (ticket) =>
              dispatchDailyOutfit("https://professor.a1design.app", ticket),
          );
      }),
    );
    if (queued.some((r) => r.status === "rejected"))
      console.error(
        "A daily outfit could not be queued. The next visit or hourly check will retry.",
      );
    if (members.length < 100) return;
  }
}
