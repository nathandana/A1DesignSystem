import { queueImage, runImageJob } from "./garment-images.ts";
import { usageClient } from "./server.ts";

export async function startGarmentPreview(
  request: Request | null,
  owner: string,
  garment: { id: string; updated_at: string; generated_path?: string | null },
) {
  if (
    garment.generated_path ||
    !process.env.OPENAI_API_KEY ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  )
    return;
  try {
    const db = usageClient();
    const job = await queueImage(
      db,
      owner,
      crypto.randomUUID(),
      garment,
      "",
      null,
    );
    if (request) {
      const { dispatchImageJob } = await import("./dispatch-image.ts");
      await dispatchImageJob(request, db, job);
    } else if (job.status === "queued")
      await runImageJob(db, job.id, job.ticket);
  } catch (error) {
    // Saving succeeded. Never ask the wearer to resubmit the garment.
    console.warn(
      "Garment preview could not start",
      garment.id,
      error instanceof Error ? error.message : "Unknown image queue error",
    );
  }
}

// The stylist inserts proposals inside the outfit transaction. Check the committed
// rows and owner before dispatching, including on idempotent retries.
export async function startWishlistPreviews(
  request: Request | null,
  owner: string,
  ids: string[],
) {
  if (
    !ids.length ||
    !process.env.OPENAI_API_KEY ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  )
    return;
  const db = usageClient();
  const result = await db
    .from("vp_garments")
    .select("id,updated_at,generated_path")
    .eq("owner_id", owner)
    .eq("catalog_state", "wishlist")
    .is("generated_path", null)
    .in("id", ids);
  if (result.error) {
    console.warn("Wishlist previews unavailable", result.error.code);
    return;
  }
  for (const row of result.data ?? [])
    await startGarmentPreview(request, owner, row);
}
