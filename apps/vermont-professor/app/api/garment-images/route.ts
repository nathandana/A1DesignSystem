import { dispatchImageJob } from "../../../lib/dispatch-image";
import { check, endpoint, usageClient } from "../../../lib/server";
import {
  expireImageWork,
  jobView,
  queueImage,
} from "../../../lib/garment-images";
import { AppError, field, uuidField } from "../../../lib/wardrobe";
import { photoFormat } from "../../../lib/photo-format";

export function GET(request: Request) {
  return endpoint(request, async ({ owner }) => {
    const garment = uuidField(new URL(request.url).searchParams.get("garment"));
    const db = usageClient();
    // Refresh abandoned jobs when opening or polling the editor.
    await expireImageWork(db, owner);
    const q = await db
      .from("vp_image_jobs")
      .select("id,status,message")
      .eq("owner_id", owner)
      .eq("garment_id", garment)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    check(q.error);
    return { job: q.data };
  });
}
export function POST(request: Request) {
  return endpoint(request, async ({ db, owner }) => {
    if (!process.env.OPENAI_API_KEY)
      throw new AppError(503, "OpenAI image generation is unavailable.");
    const form = await request.formData(),
      id = uuidField(form.get("request_id")),
      garmentId = uuidField(form.get("garment_id"));
    const instruction = field(
      form.get("instruction") ?? "",
      "the image correction",
      1000,
    );
    const g = await db
      .from("vp_garments")
      .select("id,updated_at")
      .eq("id", garmentId)
      .eq("owner_id", owner)
      .maybeSingle();
    check(g.error);
    if (!g.data) throw new AppError(404, "This garment is unavailable.");
    let reference: File | null = null;
    const upload = form.get("reference");
    if (upload instanceof File && upload.size) {
      if (upload.size > 4194304)
        throw new AppError(400, "Choose a reference photo smaller than 4 MB.");
      const [ext, mime] = photoFormat(
        new Uint8Array(await upload.slice(0, 12).arrayBuffer()),
      );
      reference = new File([upload], "reference." + ext, { type: mime });
    }
    const admin = usageClient();
    const job = await queueImage(
      admin,
      owner,
      id,
      g.data,
      instruction,
      reference,
    );
    await dispatchImageJob(request, admin, job);
    return { job: jobView(job) };
  });
}
