import { createClient } from "@supabase/supabase-js";
import { runImageJob } from "../../lib/garment-images.ts";
export default async function handle(request: Request) {
  if (request.method !== "POST") return;
  const data = await request.json().catch(() => null);
  const isId = (value: unknown) =>
    typeof value === "string" &&
    /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(value);
  if (!isId(data?.id) || !isId(data?.ticket)) return;
  const db = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  await runImageJob(db, data.id, data.ticket);
}
