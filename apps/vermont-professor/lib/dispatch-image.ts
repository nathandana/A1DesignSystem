import { after } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { runImageJob } from "./garment-images";
import { AppError } from "./wardrobe";

export async function dispatchImageJob(
  request: Request,
  admin: SupabaseClient,
  job: { id: string; ticket: string; status: string },
) {
  if (job.status === "queued") {
    const origin = new URL(request.url);
    if (["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname)) {
      after(() => runImageJob(admin, job.id, job.ticket));
    } else {
      // Never send a worker ticket to an origin supplied by an arbitrary Host header.
      if (
        origin.protocol !== "https:" ||
        !(
          origin.hostname === "professor.a1design.app" ||
          /^(?:[a-z0-9-]+--)?a1design-professor\.netlify\.app$/.test(
            origin.hostname,
          )
        )
      )
        throw new AppError(
          503,
          "This host is not configured for wardrobe images.",
        );
      const dispatch = await fetch(
        new URL("/.netlify/functions/garment-image-background", origin.origin),
        {
          method: "POST",
          redirect: "error",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: job.id, ticket: job.ticket }),
          signal: AbortSignal.timeout(10000),
        },
      ).catch(() => null);
      if (!dispatch?.ok) {
        await admin
          .from("vp_image_jobs")
          .update({
            status: "failed",
            message: "The image worker is unavailable. Try again shortly.",
            updated_at: new Date().toISOString(),
          })
          .eq("id", job.id)
          .eq("ticket", job.ticket)
          .eq("status", "queued");
        throw new AppError(
          503,
          "The image worker is unavailable. Try again shortly.",
        );
      }
    }
  }
}
