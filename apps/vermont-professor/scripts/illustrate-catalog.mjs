import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import { queueImage, runImageJob } from "../lib/garment-images.ts";

const owner = process.env.VP_OWNER_ID;
if (!owner) throw Error("Set VP_OWNER_ID to the enrolled A1 wardrobe owner.");
const db = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const { data, error } = await db
  .from("vp_garments")
  .select("id,code,updated_at")
  .eq("owner_id", owner)
  .is("generated_path", null)
  .order("code");
if (error) throw Error(error.message);
const limit = Number(process.env.VP_BATCH_COUNT ?? data.length);
if (!Number.isInteger(limit) || limit < 0) throw Error("Invalid batch size.");
const items = data.slice(0, limit);
let next = 0,
  done = 0,
  failed = 0,
  stop = false,
  cooldown = 0;
async function worker() {
  while (!stop && next < items.length) {
    const g = items[next++];
    for (let attempts = 0; attempts < 6; attempts++) {
      if (cooldown > Date.now()) await wait(cooldown - Date.now());
      if (stop) break;
      try {
        const job = await queueImage(db, owner, randomUUID(), g, "", null);
        await runImageJob(db, job.id, job.ticket);
        const result = await db
          .from("vp_image_jobs")
          .select("status,message")
          .eq("id", job.id)
          .single();
        if (result.error) throw Error(result.error.message);
        if (result.data.status === "completed") {
          done++;
          console.log(g.code || g.id, "ready", done + "/" + items.length);
          break;
        }
        const message = result.data.message || "Image was not completed.";
        if (message.includes("rate limit") && attempts < 5) {
          cooldown = Date.now() + Math.min(100_000, 20_000 * (attempts + 1));
          continue;
        }
        if (/spending limit|model access|credit/.test(message)) stop = true;
        throw Error(message);
      } catch (e) {
        failed++;
        console.error(g.code || g.id, e.message);
        break;
      }
    }
  }
}
await Promise.all(Array.from({ length: Math.min(4, items.length) }, worker));
console.log({ requested: items.length, completed: done, failed });
if (done !== items.length) process.exitCode = 1;
