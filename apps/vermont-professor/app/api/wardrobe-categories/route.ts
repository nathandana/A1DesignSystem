import { createHash } from "node:crypto";
import { endpoint } from "../../../lib/server";
import { addRecord, privateRecord } from "../../../lib/private-records";
import {
  AppError,
  field,
  slotLabels,
  type CustomCategory,
} from "../../../lib/wardrobe";
export function POST(request: Request) {
  return endpoint(request, async ({ owner }) => {
    const { name: raw } = await request.json();
    const name = field(raw, "the category name", 80, true).replace(/\s+/g, " ");
    if (
      Object.values(slotLabels).some(
        (n) => n.toLowerCase() === name.toLowerCase(),
      )
    )
      throw new AppError(409, "This category already exists in the wardrobe.");
    const hex = createHash("sha256")
      .update(name.normalize("NFKC").toLocaleLowerCase("en-US"))
      .digest("hex");
    const id = [
      hex.slice(0, 8),
      hex.slice(8, 12),
      "4" + hex.slice(13, 16),
      "8" + hex.slice(17, 20),
      hex.slice(20, 32),
    ].join("-");
    const existing = await privateRecord<CustomCategory>(
      owner,
      "categories/" + id + ".json",
    );
    if (existing) return existing;
    await addRecord(owner, "categories", id, { id, name });
    return { id, name };
  });
}
