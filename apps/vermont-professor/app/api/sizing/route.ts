import { endpoint, check, usageClient } from "../../../lib/server";
import { sizingProfile } from "../../../lib/sizing";
import { readSizing } from "../../../lib/sizing-record";
export function GET(request: Request) {
  return endpoint(request, async ({ owner }) => readSizing(owner));
}
export function POST(request: Request) {
  return endpoint(request, async ({ owner }) => {
    const value = sizingProfile(await request.json());
    const saved = await usageClient()
      .storage.from("vp-history-imports")
      .upload(owner + "/sizing.json", JSON.stringify(value), {
        contentType: "application/json",
        upsert: true,
      });
    check(saved.error);
    return value;
  });
}
