import {
  startGarmentPreview,
  startWishlistPreviews,
} from "../../../lib/new-garment-preview";
import { endpoint, check, usageClient, getGarments } from "../../../lib/server";
import {
  catalogList,
  saveWishlistSuggestion,
} from "../../../lib/catalog-lists";
import { privateRecord } from "../../../lib/private-records";
import { storageCategory } from "../../../lib/categories";
import { suggestedRole } from "../../../lib/item-catalog";
import { saveShoppingSelection } from "../../../lib/shopping";
import { uniqueTerms } from "../../../lib/garment-details";
import {
  AppError,
  field,
  slots,
  dateField,
  uuidField,
  type Slot,
  type CustomCategory,
} from "../../../lib/wardrobe";
export function GET(request: Request) {
  return endpoint(request, async (session) => {
    const list = new URL(request.url).searchParams.get("list");
    if (list === "search") {
      const items = await getGarments(session, "active");
      return items
        .filter((g) => g.catalog_state === "wishlist" || g.shopping_at)
        .map(({ photo_path, generated_path, ...item }) => item);
    }
    return catalogList(
      request,
      session,
      list === "shopping" ? "shopping" : "wishlist",
    );
  });
}
export function POST(request: Request) {
  return endpoint(request, async (session) => {
    const { owner, db } = session;
    const b = await request.json(),
      writer = usageClient();
    if (b.action === "request-upgrade") {
      const saved = await writer.rpc("vp_request_upgrade", {
        p_owner: owner,
        p_garment: uuidField(b.id),
        p_likes: field(b.likes ?? "", "what you like", 600),
        p_improve: field(b.improve ?? "", "what to improve", 600),
      });
      check(saved.error);
      if (!saved.data)
        throw new AppError(404, "This wardrobe garment is unavailable.");
      await startWishlistPreviews(request, owner, [saved.data]);
      return { id: saved.data };
    }
    if (b.action === "add-shopping-items" || b.action === "add-wishlist-items")
      return saveShoppingSelection(
        session,
        b.mode,
        b.items,
        writer,
        (ids) => startWishlistPreviews(request, owner, ids),
        b.action === "add-wishlist-items" ? "wishlist" : "shopping",
      );
    if (b.action === "propose") {
      const name = field(b.name, "the item name", 100, true);
      const category: Slot =
        b.category && slots.includes(b.category)
          ? b.category
          : suggestedRole(name);
      return saveWishlistSuggestion(
        request,
        session,
        name,
        category,
        "suggested",
      );
    }
    const id = uuidField(b.id),
      row = await db
        .from("vp_garments")
        .select(
          "id,catalog_state,shopping_at,bought,updated_at,source_details,date_added,category",
        )
        .eq("owner_id", owner)
        .eq("id", id)
        .maybeSingle();
    check(row.error);
    const g = row.data;
    if (!g || (g.catalog_state === "deleted" && b.action !== "delete"))
      throw new AppError(404, "This item is no longer available.");
    const patch: Record<string, unknown> = {};
    if (
      b.action === "wardrobe" ||
      b.action === "wishlist" ||
      b.action === "delete"
    ) {
      const target = b.action === "delete" ? "deleted" : b.action;
      if (g.catalog_state === target) return { id, state: target };
      Object.assign(patch, {
        catalog_state: target,
        available: target === "wardrobe",
        shopping_at: null,
        bought: false,
      });
    } else if (b.action === "shop") {
      if (g.shopping_at) return { id };
      if (g.catalog_state !== "wishlist")
        throw new AppError(
          409,
          "Only wishlist items can be added to Shopping.",
        );
      patch.shopping_at = new Date().toISOString();
    } else if (b.action === "unshop") {
      if (!g.shopping_at) return { id };
      Object.assign(patch, { shopping_at: null, bought: false });
    } else if (b.action === "bought") {
      if (!g.shopping_at || typeof b.value !== "boolean")
        throw new AppError(400, "Choose a shopping item and a purchase state.");
      patch.bought = b.value;
    } else if (b.action === "edit") {
      const category = field(b.category, "the category", 16, true) as Slot;
      if (!slots.includes(category))
        throw new AppError(400, "Choose an outfit category.");
      const collection = b.collection
        ? await privateRecord<CustomCategory>(
            owner,
            "categories/" + uuidField(b.collection) + ".json",
          )
        : null;
      if (b.collection && !collection)
        throw new AppError(400, "This custom category is unavailable.");
      Object.assign(patch, {
        name: field(b.name, "the item name", 100, true),
        category: storageCategory(category),
        date_added: dateField(b.date_added),
        source_details: {
          ...g.source_details,
          collection,
          category_override: category,
          wearer: { ...g.source_details?.wearer, tags: uniqueTerms(b.tags) },
        },
      });
    } else throw new AppError(400, "Choose an item action.");
    if (b.updated_at && b.updated_at !== g.updated_at)
      throw new AppError(
        409,
        "This item changed. Refresh the list and try again.",
      );
    const updated = await writer
      .from("vp_garments")
      .update(patch)
      .eq("id", id)
      .eq("owner_id", owner)
      .eq("updated_at", g.updated_at)
      .select("id,updated_at,generated_path")
      .maybeSingle();
    check(updated.error);
    if (!updated.data)
      throw new AppError(
        409,
        "This item changed while saving. Refresh and try again.",
      );
    if (b.action === "wardrobe" || b.action === "wishlist")
      await startGarmentPreview(request, owner, updated.data);
    return { id };
  });
}
