import { readSizing } from "../../../lib/sizing-record";
import { searchSizing } from "../../../lib/sizing";
import { catalogCategory } from "../../../lib/categories";
import { check, endpoint } from "../../../lib/server";
import { findListings, readBuying } from "../../../lib/store-search";
import { AppError, field, uuidField } from "../../../lib/wardrobe";

export function POST(request: Request) {
  return endpoint(request, async (session) => {
    const body = await request.json();
    if (!body || typeof body !== "object")
      throw new AppError(400, "Enter a shopping search.");
    const id = body.id ? uuidField(body.id) : null;
    const query = field(body.query, "the item to search for", 240, true);
    const choice = field(body.store ?? "", "the selected store", 100);
    const kind = body.kind;
    if (kind !== "resale" && kind !== "new" && kind !== "both")
      throw new AppError(
        400,
        "Choose vintage and resale, new items, or either.",
      );
    let item = null as null | Pick<
      import("../../../lib/wardrobe").Garment,
      "brand" | "source_details" | "name" | "category"
    >;
    if (id) {
      const result = await session.db
        .from("vp_garments")
        .select("brand,source_details,name,category")
        .eq("owner_id", session.owner)
        .eq("id", id)
        .eq("catalog_state", "wishlist")
        .maybeSingle();
      check(result.error);
      if (!result.data)
        throw new AppError(
          404,
          "This wishlist item is unavailable.",
          "wishlist_item_unavailable",
        );
      item = result.data;
    }
    return findListings(
      session,
      item ?? { brand: null, source_details: null },
      query,
      kind,
      await readBuying(session.owner),
      choice,
      undefined,
      body.useSizes === false
        ? []
        : searchSizing(
            await readSizing(session.owner),
            query,
            item ? catalogCategory(item) : undefined,
            item?.source_details?.size_override || item?.source_details?.size,
          ),
    );
  });
}
