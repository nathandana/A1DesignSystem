import { storageCategory } from "./categories.ts";
import { catalogName, suggestedItemId } from "./item-catalog.ts";
import { check, usageClient, type Session } from "./server.ts";
import type { styleModel } from "./style-model.ts";
import { maxShoppingSuggestions, studioAdvice } from "./studio.ts";
import {
  AppError,
  field,
  slots,
  uuidField,
  type Garment,
  type Slot,
} from "./wardrobe.ts";

export type ShoppingMode = "shopping_chat" | "wardrobe_review";
type ShoppingItem = {
  name: string;
  category: Slot;
  color: string;
  brand: string;
  size: string;
  targetPrice: string;
  note: string;
};
export type ShoppingAdvice = {
  message: string;
  wardrobeCount?: number;
  changes?: { pieces: { id: string; name: string }[]; suggestion: string }[];
  items: (ShoppingItem & { id: string })[];
};

function itemArray(value: unknown): Record<string, unknown>[] {
  if (
    !Array.isArray(value) ||
    value.length > maxShoppingSuggestions ||
    value.some((item) => !item || typeof item !== "object")
  )
    throw new AppError(400, "Choose up to 5 shopping items.");
  return value;
}
function shoppingItem(row: Record<string, unknown>): ShoppingItem {
  const category = row.category as Slot;
  if (!slots.includes(category))
    throw new AppError(400, "Choose a recognized shopping category.");
  return {
    name: field(row.name, "the item name", 100, true),
    category,
    color: field(row.color, "the color", 100),
    brand: field(row.brand, "the brand", 120),
    size: field(row.size, "the size", 100),
    targetPrice: field(row.targetPrice, "the target price", 100),
    note: field(row.note, "the item notes", 1200),
  };
}

function previousMessages(value: unknown) {
  if (!Array.isArray(value) || value.length > 6)
    throw new AppError(
      400,
      "Check the earlier shopping messages and try again.",
    );
  return value.map((turn) => ({
    prompt: field(turn?.prompt, "the previous request", 1200, true),
    message: field(turn?.message, "the previous reply", 1200, true),
  }));
}

export async function shoppingAdvice(
  session: Session,
  mode: ShoppingMode,
  catalog: Garment[],
  input: {
    prompt?: unknown;
    previous?: { messages: unknown; items: unknown };
  },
  buyingPreferences?: unknown,
  requestAdvice?: typeof styleModel,
  wearerSizing?: ReturnType<typeof import("./sizing.ts").fitContext>,
): Promise<ShoppingAdvice> {
  const review = mode === "wardrobe_review";
  const prompt = field(
    input.prompt ?? "",
    "your shopping request",
    1200,
    !review,
  );
  const owned = catalog.filter(
    (g) => (g.catalog_state ?? "wardrobe") === "wardrobe",
  );
  if (review && !owned.length)
    return {
      message:
        "Add a garment to Wardrobe so the stylist can suggest pieces to wear with it.",
      items: [],
    };
  const wishlist = catalog.filter((g) => g.catalog_state === "wishlist");
  const prior = input.previous;
  const previous =
    !review && prior
      ? {
          messages: previousMessages(prior.messages),
          items: itemArray(prior.items).map(shoppingItem),
        }
      : undefined;
  const row = await studioAdvice(
    session,
    mode,
    prompt,
    review ? owned : [],
    {
      previous,
      buyingPreferences,
      wearerSizing,
      wishlist: wishlist.map((g) => g.name),
    },
    undefined,
    requestAdvice,
  );

  const seen = new Set(
    review
      ? catalog
          .filter((g) => g.catalog_state !== "deleted")
          .map((g) => catalogName(g.name))
      : [],
  );
  const occupied = new Set(catalog.map((g) => g.id));
  const items: ShoppingAdvice["items"] = [];
  const suggestions = itemArray(row.items).map(shoppingItem);
  for (const item of suggestions) {
    const key = catalogName(item.name);
    if (seen.has(key)) continue;
    seen.add(key);
    const matches = wishlist.filter((g) => catalogName(g.name) === key);
    const existing = matches.find((g) => g.shopping_at) ?? matches[0];
    const id =
      existing?.id ?? suggestedItemId(session.owner, item.name, occupied);
    items.push({ ...item, id });
  }
  const message = field(row.message, "the stylist’s reply", 1200, true);
  if (!review) return { message, items };
  const changes: NonNullable<ShoppingAdvice["changes"]> = [];
  for (const change of (Array.isArray(row.changes) ? row.changes : []).slice(
    0,
    5,
  )) {
    if (!Array.isArray(change?.pieces)) continue;
    const pieces = [...new Set<number>(change.pieces)].flatMap((index) => {
      const garment = Number.isInteger(index) ? owned[index - 1] : undefined;
      return garment ? [{ id: garment.id, name: garment.name }] : [];
    });
    if (pieces.length === 0 || pieces.length !== new Set(change.pieces).size)
      continue;
    changes.push({
      pieces,
      suggestion: field(change.suggestion, "the style suggestion", 700, true),
    });
  }
  return { message, items, wardrobeCount: owned.length, changes };
}

export async function saveShoppingSelection(
  session: Session,
  mode: ShoppingMode,
  selection: unknown,
  writer = usageClient(),
  onInsert?: (ids: string[]) => Promise<void>,
  destination: "wishlist" | "shopping" = "shopping",
) {
  if (mode !== "shopping_chat" && mode !== "wardrobe_review")
    throw new AppError(
      400,
      "Choose a shopping conversation or wardrobe review.",
    );
  const items = itemArray(selection).map((row) => ({
    ...shoppingItem(row),
    id: uuidField(row.id),
  }));
  const ids = items.map((item) => item.id);
  if (!ids.length || new Set(ids).size !== ids.length)
    throw new AppError(400, "Select one or more distinct items for Shopping.");

  const shoppingAt =
    destination === "wishlist" ? null : new Date().toISOString();
  const inserted = await writer
    .from("vp_garments")
    .upsert(
      items.map((item) => ({
        id: item.id,
        owner_id: session.owner,
        name: item.name,
        category: storageCategory(item.category),
        brand: item.brand || null,
        color: item.color,
        note: item.note,
        catalog_state: "wishlist",
        available: false,
        shopping_at: shoppingAt,
        source_details: {
          origin: mode === "wardrobe_review" ? "stylist" : "chat",
          category_override: item.category,
          size: item.size,
          target_price: item.targetPrice,
        },
      })),
      { onConflict: "id", ignoreDuplicates: true },
    )
    .select("id");
  check(inserted.error);
  const added = new Set(inserted.data?.map((g) => g.id));
  await onInsert?.([...added]);
  const existing = ids.filter((id) => !added.has(id));
  if (!existing.length) return { count: added.size };
  if (destination === "wishlist") {
    const current = await session.db
      .from("vp_garments")
      .select("id")
      .eq("owner_id", session.owner)
      .eq("catalog_state", "wishlist")
      .in("id", existing);
    check(current.error);
    return { count: added.size + (current.data?.length ?? 0) };
  }

  const promoted = await writer
    .from("vp_garments")
    .update({ shopping_at: shoppingAt })
    .eq("owner_id", session.owner)
    .eq("catalog_state", "wishlist")
    .is("shopping_at", null)
    .in("id", existing);
  check(promoted.error);
  const onList = await session.db
    .from("vp_garments")
    .select("id")
    .eq("owner_id", session.owner)
    .eq("catalog_state", "wishlist")
    .not("shopping_at", "is", null)
    .in("id", existing);
  check(onList.error);
  return { count: added.size + (onList.data?.length ?? 0) };
}
