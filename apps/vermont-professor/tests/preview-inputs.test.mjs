import assert from "node:assert/strict";
import { Readable, Writable } from "node:stream";
import test from "node:test";
import { decodeJPEGFromStream, encodePNGToStream, make } from "pureimage";
import { previewImageGroup } from "../lib/preview-inputs.ts";

async function reference(label, color) {
  const img = make(12, 16),
    ctx = img.getContext("2d");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 12, 16);
  const chunks = [];
  await encodePNGToStream(
    img,
    new Writable({
      write(chunk, _encoding, done) {
        chunks.push(chunk);
        done();
      },
    }),
  );
  return { label, photo: new Blob(chunks, { type: "image/png" }) };
}
test("reference boards preserve garment order, color and the original single-image input", async () => {
  const red = await reference("shirt", "#ff0000"),
    blue = await reference("trousers", "#0000ff");
  assert.strictEqual((await previewImageGroup([red]))[0], red);
  const [board] = await previewImageGroup([red, blue]);
  assert.match(board.label, /shirt \| trousers/);
  const img = await decodeJPEGFromStream(
    Readable.from([Buffer.from(await board.photo.arrayBuffer())]),
  );
  assert.deepEqual([img.width, img.height], [1024, 640]);
  const center = (x) => img.getContext("2d").getImageData(x, 320, 1, 1).data;
  assert.ok(center(256)[0] > 230 && center(256)[2] < 20);
  assert.ok(center(768)[2] > 230 && center(768)[0] < 20);
});
