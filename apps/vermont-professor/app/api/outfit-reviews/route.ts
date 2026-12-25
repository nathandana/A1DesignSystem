import { startPreviewAfterSave } from "../../../lib/daily-preview";
import { check, endpoint } from "../../../lib/server";
import {
  AppError,
  dateField,
  field,
  reviewLabels,
  uuidField,
} from "../../../lib/wardrobe";

export function GET(request: Request) {
  return endpoint(request, async ({ db, owner }) => {
    const query = new URL(request.url).searchParams;
    if (query.has("garment")) {
      const result = await db.rpc("vp_garment_feedback", {
        p_garment: uuidField(query.get("garment")),
      });
      check(result.error);
      return result.data;
    }
    if (query.has("skipped")) {
      const result = await db
        .from("vp_outfits")
        .select("id,day,occasion")
        .eq("owner_id", owner)
        .eq("wear_review->>outcome", "skipped")
        .order("day", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(12);
      check(result.error);
      return result.data;
    }
    const outfit = query.get("outfit");
    const result = await db.rpc("vp_review_suggestions", {
      p_outfit: outfit ? uuidField(outfit) : null,
      p_day: outfit ? null : dateField(query.get("day")),
    });
    check(result.error);
    return result.data;
  });
}
export function PUT(request: Request) {
  return endpoint(request, async (session) => {
    const { db } = session;
    const b = await request.json();
    if (
      !b ||
      !Object.hasOwn(reviewLabels, b.outcome) ||
      !Array.isArray(b.ids) ||
      !b.item_notes ||
      typeof b.item_notes !== "object" ||
      Array.isArray(b.item_notes)
    )
      throw new AppError(
        400,
        "Choose how you wore the outfit and check the garments.",
      );
    const notes = Object.fromEntries(
      Object.entries(b.item_notes)
        .map(([key, value]) => [
          uuidField(key),
          field(value, "the garment note", 400),
        ])
        .filter(([, value]) => value),
    );
    const result = await db.rpc("vp_verify_outfit", {
      p_outfit: uuidField(b.outfit),
      p_previous: b.previous == null ? null : uuidField(b.previous),
      p_request: uuidField(b.request),
      p_outcome: b.outcome,
      p_ids: b.ids.map(uuidField),
      p_changes: field(b.changes ?? "", "what changed", 800),
      p_feeling: field(b.feeling ?? "", "how it felt", 800),
      p_item_notes: notes,
    });
    check(result.error);
    if (!result.data)
      throw new AppError(
        409,
        "This verification changed in another tab. Reopen it to see the latest version.",
      );
    if (b.outcome !== "skipped")
      await startPreviewAfterSave(request, session, result.data, true);
    return { id: result.data };
  });
}
