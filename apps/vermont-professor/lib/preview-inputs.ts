import { Readable, Writable } from "node:stream";
import {
  decodeJPEGFromStream,
  decodePNGFromStream,
  encodeJPEGToStream,
  make,
} from "pureimage";

type LabeledImage = { photo: Blob; label: string };

// Each board keeps the full frame of every piece. WebP inputs can go directly to
// the image model, alongside the board of JPEG and PNG references.
export async function previewImageGroup(
  photos: LabeledImage[],
): Promise<LabeledImage[]> {
  if (photos.length < 2) return photos;
  const tiles = photos.filter(({ photo }) =>
    ["image/jpeg", "image/png"].includes(photo.type),
  );
  if (tiles.length < 2) return photos;
  const columns = Math.min(3, Math.ceil(Math.sqrt(tiles.length)));
  const width = 512,
    height = 640;
  const board = make(
    columns * width,
    Math.ceil(tiles.length / columns) * height,
  );
  const ctx = board.getContext("2d");
  ctx.fillStyle = "#faf8f4";
  ctx.fillRect(0, 0, board.width, board.height);
  for (const [i, { photo }] of tiles.entries()) {
    const bytes = Buffer.from(await photo.arrayBuffer());
    if (
      photo.type === "image/png" &&
      (bytes.length < 24 ||
        bytes.readUInt32BE(16) * bytes.readUInt32BE(20) > 16_000_000)
    )
      return photos;
    const stream = Readable.from([bytes]);
    const frame =
      photo.type === "image/png"
        ? await decodePNGFromStream(stream)
        : await decodeJPEGFromStream(stream, { maxResolutionInMP: 16 });
    const scale = Math.min(
      (width - 12) / frame.width,
      (height - 12) / frame.height,
    );
    const w = Math.round(frame.width * scale),
      h = Math.round(frame.height * scale);
    ctx.drawImage(
      frame,
      0,
      0,
      frame.width,
      frame.height,
      Math.round((i % columns) * width + (width - w) / 2),
      Math.round(Math.floor(i / columns) * height + (height - h) / 2),
      w,
      h,
    );
  }
  const chunks: Buffer[] = [];
  await encodeJPEGToStream(
    board,
    new Writable({
      write(chunk, _encoding, next) {
        chunks.push(chunk);
        next();
      },
    }),
    88,
  );
  return [
    {
      photo: new Blob([new Uint8Array(Buffer.concat(chunks))], {
        type: "image/jpeg",
      }),
      label:
        "a reference grid, read left to right and then top to bottom: " +
        tiles.map((item) => item.label).join(" | "),
    },
    ...photos.filter((item) => !tiles.includes(item)),
  ];
}
