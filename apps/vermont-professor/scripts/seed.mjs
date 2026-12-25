import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

const [, , manifest] = process.argv;
const owner = process.env.VP_OWNER_ID;
if (!manifest || !owner)
  throw new Error(
    "Supply the verified VP_OWNER_ID and a private inventory manifest path.",
  );
const db = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const records = JSON.parse(await readFile(manifest, "utf8"));
const { data: identity, error: lookup } =
  await db.auth.admin.getUserById(owner);
if (lookup || identity?.user?.id !== owner)
  throw new Error("A1 owner verification failed.");
const member = await db
  .from("vp_members")
  .upsert(
    { user_id: owner },
    { onConflict: "user_id", ignoreDuplicates: true },
  );
if (member.error) throw member.error;
const rows = records.map(
  ({ code, name, category, color, note, available }) => ({
    owner_id: owner,
    code,
    name,
    category,
    color,
    note,
    available,
  }),
);
const result = await db
  .from("vp_garments")
  .upsert(rows, { onConflict: "owner_id,code", ignoreDuplicates: true });
if (result.error) throw result.error;
console.log(
  "Verified owner and imported up to " +
    rows.length +
    " wardrobe entries. Existing edits are preserved.",
);
