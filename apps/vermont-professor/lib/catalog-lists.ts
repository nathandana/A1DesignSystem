import {
  getGarments,
  check,
  usageClient,
  bucket,
  type Session,
} from "./server.ts";
import { privateRecord } from "./private-records.ts";
import { storageCategory } from "./categories.ts";
import { itemId, suggestedRole, suggestedItemId } from "./item-catalog.ts";
import type { Slot, WishlistPreviewItem } from "./wardrobe.ts";
export async function importWishlist(session: Session) {
  const { owner } = session;
  const imported = await privateRecord<WishlistPreviewItem[]>(
    owner,
    "wishlist.json",
  );
  if (!imported?.length) return;
  const rows = imported.map((g, index) => {
    const category = suggestedRole(g.name);
    return {
      id: itemId(owner, "sheet", g.id),
      owner_id: owner,
      name: g.name.slice(0, 100),
      category: storageCategory(category),
      color: (g.color || "").slice(0, 100),
      note: (g.note || "").slice(0, 1200),
      available: false,
      catalog_state: "wishlist",
      source_details: {
        origin: "spreadsheet",
        sheet_index: index,
        target_price: g.price,
        size: g.size,
        material: g.material,
        category_override: category,
      },
    };
  });
  check(
    (
      await usageClient()
        .from("vp_garments")
        .upsert(rows, { onConflict: "id", ignoreDuplicates: true })
    ).error,
  );
}
export async function catalogList(
  session: Session,
  list: "wishlist" | "shopping",
) {
  if (list === "wishlist") await importWishlist(session);
  const rows = await getGarments(session, list),
    store = session.db.storage.from(bucket);
  const paths = [
    ...new Set(
      rows.flatMap((g) => (g.photo_path ? [g.photo_path as string] : [])),
    ),
  ];
  const platePath = session.owner + "/wishlist-preview/catalog.webp";
  if (rows.some((g) => Number.isInteger(g.source_details?.sheet_index)))
    paths.push(platePath);
  const signed = paths.length
    ? await store.createSignedUrls(paths, 3600)
    : null;
  check(signed?.error ?? null);
  const urls = new Map(signed?.data?.map((p) => [p.path, p.signedUrl]));
  return {
    items: rows.map((g) => ({ ...g, photo_url: urls.get(g.photo_path) })),
    plate: urls.get(platePath),
  };
}

export async function saveWishlistSuggestion(
  session: Session,
  name: string,
  category: Slot,
  origin: string,
) {
  const catalog = await getGarments(session, "stylist");
  const existing = catalog.find(
    (g) =>
      g.catalog_state !== "deleted" &&
      g.name.trim().toLowerCase() === name.trim().toLowerCase(),
  );
  if (existing) return { id: existing.id, state: existing.catalog_state };
  const id = suggestedItemId(
    session.owner,
    name,
    new Set(
      catalog.filter((g) => g.catalog_state === "deleted").map((g) => g.id),
    ),
  );
  const row = {
    id,
    owner_id: session.owner,
    name,
    category: storageCategory(category),
    available: false,
    catalog_state: "wishlist",
    source_details: { origin, category_override: category },
  };
  check(
    (
      await usageClient()
        .from("vp_garments")
        .upsert(row, { onConflict: "id", ignoreDuplicates: true })
    ).error,
  );
  return { id, state: "wishlist" };
}
