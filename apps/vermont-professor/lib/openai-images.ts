import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "./wardrobe.ts";

export const imageModel = "gpt-image-2.5-flare";
type Usage = {
  input_tokens?: number;
  output_tokens?: number;
  input_tokens_details?: { image_tokens: number; text_tokens: number };
  output_tokens_details?: { image_tokens: number };
};
export function checkImageStorage(error: { message?: string } | null) {
  if (error)
    throw new AppError(503, "Image storage is unavailable. Try again shortly.");
}
export async function generateWardrobeImage(
  db: SupabaseClient,
  owner: string,
  prompt: string,
  images: Blob[],
) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new AppError(503, "OpenAI image generation is unavailable.");
  const options = {
    model: imageModel,
    prompt,
    size: "1024x1536",
    quality: "medium",
    output_format: "jpeg",
    output_compression: 85,
    n: 1,
  };
  const limit = Number(process.env.VP_MONTHLY_LIMIT_USD ?? 2);
  if (!Number.isFinite(limit) || limit < 0)
    throw new AppError(503, "Check the monthly AI spending limit.");
  // Medium portrait outputs use 343 image tokens. Input reservations also cover the reference images.
  const reserve =
    30 * 343 +
    5 * (Buffer.byteLength(prompt) + 300) +
    8 * 20_000 * images.length;
  const reservation = await db.rpc("vp_reserve_usage", {
    p_owner: owner,
    p_model: imageModel,
    p_reserve: reserve,
    p_limit: Math.floor(limit * 1e6),
  });
  checkImageStorage(reservation.error);
  if (!reservation.data)
    throw new AppError(429, "The monthly AI spending limit has been reached.");
  async function settle(status: string, cost: number | null, u?: Usage) {
    const r = await db
      .from("vp_ai_usage")
      .update({
        status,
        cost_micro_usd: cost,
        input_tokens: u?.input_tokens,
        output_tokens: u?.output_tokens,
      })
      .eq("id", reservation.data)
      .eq("owner_id", owner);
    checkImageStorage(r.error);
  }
  const headers: Record<string, string> = { Authorization: "Bearer " + key };
  let body: BodyInit;
  if (images.length) {
    const form = new FormData();
    for (const [k, v] of Object.entries(options)) form.set(k, String(v));
    for (const [i, img] of images.entries())
      form.append(
        "image[]",
        img,
        "reference-" +
          i +
          (img.type === "image/png"
            ? ".png"
            : img.type === "image/webp"
              ? ".webp"
              : ".jpg"),
      );
    body = form;
  } else {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options);
  }
  let response: Response;
  try {
    response = await fetch(
      "https://api.openai.com/v1/images/" +
        (images.length ? "edits" : "generations"),
      {
        method: "POST",
        headers,
        body,
        signal: AbortSignal.timeout(210_000),
        cache: "no-store",
      },
    );
  } catch {
    await settle("unconfirmed", null);
    throw new AppError(
      503,
      "OpenAI did not confirm this image before the request timed out.",
    );
  }
  if (!response.ok) {
    const e = await response.json().catch(() => ({}));
    const code = e.error?.code;
    console.warn(
      "Wardrobe image provider response",
      response.status,
      code || "no_code",
    );
    await settle("provider_error", response.status < 500 ? 0 : null);
    if (response.status === 429 && code !== "insufficient_quota")
      throw new AppError(
        429,
        "OpenAI image rate limit reached. Try again shortly.",
      );
    if (response.status === 403 || code === "insufficient_quota")
      throw new AppError(
        503,
        "The configured OpenAI project needs image model access or API credit.",
      );
    if (response.status === 400)
      throw new AppError(
        400,
        "OpenAI could not use these image details. Try a different description or reference photo.",
      );
    throw new AppError(
      503,
      "OpenAI could not finish this image. Try again later.",
    );
  }
  const result = await response.json();
  const u: Usage | undefined = result.usage;
  const i = u?.input_tokens_details,
    output = u?.output_tokens_details?.image_tokens ?? u?.output_tokens;
  const cost =
    i && Number.isFinite(output)
      ? Math.ceil(5 * i.text_tokens + 8 * i.image_tokens + 30 * output!)
      : null;
  await settle("completed", cost, u);
  const bytes = Buffer.from(result.data?.[0]?.b64_json || "", "base64");
  if (
    bytes.length < 100 ||
    bytes.length > 4194304 ||
    bytes[0] !== 255 ||
    bytes[1] !== 216
  )
    throw new AppError(502, "OpenAI returned an unusable image.");
  return bytes;
}
