import { AppError } from "./wardrobe.ts";

export function photoFormat(bytes: Uint8Array) {
  const head = Buffer.from(bytes.subarray(0, 12));
  if (head[0] === 255 && head[1] === 216 && head[2] === 255)
    return ["jpg", "image/jpeg"];
  if (
    head.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return ["png", "image/png"];
  if (
    head.toString("ascii", 0, 4) === "RIFF" &&
    head.toString("ascii", 8, 12) === "WEBP"
  )
    return ["webp", "image/webp"];
  throw new AppError(400, "Choose a JPEG, PNG or WebP photograph.");
}
