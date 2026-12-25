import { createHash } from "node:crypto";
export const secondaryAngles = ["side", "back", "comparison"] as const;
export type Angle = (typeof secondaryAngles)[number];
export function angleKey(angle: Angle, path: string, version: string | null) {
  return (
    "vp-view:" +
    angle +
    ":" +
    createHash("sha256")
      .update(path + "|" + (version ?? ""))
      .digest("hex")
      .slice(0, 24)
  );
}
export function angleFrom(instruction: string | null): Angle | null {
  const value = instruction?.match(
    /^vp-view:(side|back|comparison):[a-f0-9]{24}$/,
  )?.[1];
  return (value as Angle) || null;
}
export const directionFor = {
  side: "in a full-length side profile, from the wearer's left",
  back: "in a full-length back view, showing the back of the garments",
  comparison:
    "in the same front-facing pose and framing as the current preview, using the selected additional reference photos for likeness",
};
