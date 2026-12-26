import { endpoint } from "../../../lib/server";
import { getChatHistory, getWearPage } from "../../../lib/wear-history";
import { dateField, uuidField } from "../../../lib/wardrobe";

export function GET(request: Request) {
  return endpoint(request, async (session) => {
    const query = new URL(request.url).searchParams;
    if (query.get("source") === "chatgpt") return getChatHistory(session);
    return getWearPage(session, {
      day: query.has("day") ? dateField(query.get("day")) : undefined,
      before: query.has("before") ? uuidField(query.get("before")) : undefined,
      wear: query.has("wear") ? uuidField(query.get("wear")) : undefined,
    });
  });
}
