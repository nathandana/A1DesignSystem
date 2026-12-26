import { check, endpoint } from "../../../lib/server";
import { findListings, readBuying } from "../../../lib/store-search";
import { AppError, field, uuidField } from "../../../lib/wardrobe";

export function POST(request: Request) {
  return endpoint(request, async (session) => {
    const body = await request.json();
    const id = uuidField(body.id);
    const query = field(body.query, "the item to search for", 240, true);
    const choice = field(body.store ?? "", "the selected store", 100);
    const kind = body.kind;
    if (kind !== "resale" && kind !== "new" && kind !== "both")
      throw new AppError(
        400,
        "Choose vintage and resale, new items, or either.",
      );
    const { data: item, error } = await session.db
      .from("vp_garments")
      .select("brand,source_details")
      .eq("owner_id", session.owner)
      .eq("id", id)
      .eq("catalog_state", "wishlist")
      .maybeSingle();
    check(error);
    if (!item)
      throw new AppError(
        404,
        "This wishlist item is unavailable.",
        "wishlist_item_unavailable",
      );
    return findListings(
      session,
      item,
      query,
      kind,
      await readBuying(session.owner),
      choice,
    );
  });
}
