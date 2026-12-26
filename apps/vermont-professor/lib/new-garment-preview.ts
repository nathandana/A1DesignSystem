import { dispatchImageJob } from "./dispatch-image";
import { queueImage } from "./garment-images";
import { usageClient } from "./server";

export async function startGarmentPreview(
  request: Request,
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
    await dispatchImageJob(request, db, job);
  } catch (error) {
    // Saving succeeded. Never ask the wearer to resubmit the garment.
    console.warn(
      "Garment preview could not start",
      garment.id,
      error instanceof Error ? error.message : "Unknown image queue error",
    );
  }
}
