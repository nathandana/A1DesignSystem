import { createHash } from "node:crypto";
export { suggestedRole } from "./garment-role.ts";
export function catalogName(name: string) {
  return name.normalize("NFKC").toLowerCase().trim().replace(/\s+/g, " ");
}
export function itemId(owner: string, source: string, name: string) {
  const hex = createHash("sha256")
    .update([owner, source, catalogName(name)].join("|"))
    .digest("hex");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    "4" + hex.slice(13, 16),
    "8" + hex.slice(17, 20),
    hex.slice(20, 32),
  ].join("-");
}
export function suggestedItemId(
  owner: string,
  name: string,
  retired: ReadonlySet<string>,
) {
  let id = itemId(owner, "suggested", name);
  while (retired.has(id)) id = itemId(owner, "suggested-after-" + id, name);
  return id;
}
