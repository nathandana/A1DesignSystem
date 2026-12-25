import type { SupabaseClient } from "@supabase/supabase-js";
import { check } from "./server.ts";
import type { WornPiece } from "./wardrobe.ts";

export async function savedOutfitPieces(
  db: SupabaseClient,
  owner: string,
  outfit: { id: string; adjustment_version?: string | null },
) {
  const result = await db
    .from("vp_outfit_versions")
    .select("pieces")
    .eq("owner_id", owner)
    .eq("version_id", outfit.adjustment_version ?? outfit.id)
    .maybeSingle();
  check(result.error);
  return (result.data?.pieces ?? null) as WornPiece[] | null;
}
