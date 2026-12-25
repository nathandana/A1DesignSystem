import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import { inventoryRecords, readInventoryCsv } from "../lib/catalog-import.ts";
const owner = process.env.VP_OWNER_ID;
const file = process.argv[2];
if (!owner || !file)
  throw Error("Supply VP_OWNER_ID and a private inventory file.");
const source = await readFile(file, "utf8");
const { records, skipped } = inventoryRecords(
  file.endsWith(".json") ? JSON.parse(source) : readInventoryCsv(source),
);
const db = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
);
const member = await db
  .from("vp_members")
  .select("user_id")
  .eq("user_id", owner)
  .single();
if (member.error) throw Error("The A1 owner is not enrolled.");
const { data, error } = await db.rpc("vp_import_catalog", {
  p_owner: owner,
  p_rows: records,
});
if (error) throw Error(error.message);
console.log({ owned: records.length, skipped, ...data });
