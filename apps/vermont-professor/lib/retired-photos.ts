import type { SupabaseClient } from "@supabase/supabase-js";

export async function cleanRetiredPhotos(db: SupabaseClient, owner: string) {
  const retired = await db
    .from("vp_retired_photos")
    .select("path")
    .eq("owner_id", owner)
    .limit(100);
  if (retired.error || !retired.data.length) return;
  const paths = retired.data.map((p) => p.path);
  const removed = await db.storage.from("vp-garments").remove(paths);
  if (!removed.error)
    await db
      .from("vp_retired_photos")
      .delete()
      .eq("owner_id", owner)
      .in("path", paths);
}
