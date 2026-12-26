import { privateRecord } from "./private-records.ts";
import { emptySizing, sizingProfile } from "./sizing.ts";
export async function readSizing(owner: string) {
  const record = await privateRecord(owner, "sizing.json");
  return record ? sizingProfile(record) : emptySizing;
}
