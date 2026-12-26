import assert from "node:assert/strict";
import { expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import sharp from "sharp";

export async function verifyGarmentCare({
  me,
  other,
  garment,
  day,
  ok,
  call,
  page,
  target,
}) {
  const path = "garment-care?id=" + garment,
    get = () => ok(me, path),
    event = (action, when = day) => ({
      action,
      day: when,
      event: crypto.randomUUID(),
      garment,
    });
  assert.equal((await call(other, path)).status, 404);
  const initial = await get();
  assert.equal(initial.stats.sinceWash, 1);
  assert.equal(initial.stats.total, 1);
  const previous = new Date(day + "T12:00:00Z");
  previous.setUTCDate(previous.getUTCDate() - 1);
  const past = event("wear", previous.toISOString().slice(0, 10));
  await Promise.all([
    ok(me, "garment-care", past),
    ok(me, "garment-care", past),
  ]);
  await ok(me, "garment-care", event("wear"));
  assert.equal((await get()).stats.total, 2);
  await ok(me, "garment-care", event("wash"));
  const afterWash = await get();
  assert.equal(afterWash.stats.sinceWash, 0);
  assert.equal(afterWash.stats.lastWashed, day);
  await page.goto(target.origin + "/wardrobe/" + garment);
  const section = page.getByRole("region", { name: "Washing care and wear" });
  await section.getByRole("button", { name: "Mark worn" }).click();
  await section.getByText("Wear recorded.", { exact: true }).waitFor();
  assert.equal((await get()).stats.sinceWash, 1);
  await section.getByRole("button", { name: "Edit care instructions" }).click();
  const dialog = page.getByRole("dialog", { name: "Edit care instructions" }),
    file = dialog.getByLabel("Wash-tag photo", { exact: true });
  const labelImage = await sharp(
    Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="850" height="350"><rect width="100%" height="100%" fill="white"/><g fill="black" font-family="sans-serif" font-size="48"><text x="35" y="90">CARE INSTRUCTIONS</text><text x="35" y="170">Machine wash cold.</text><text x="35" y="250">Lay flat to dry.</text></g></svg>',
    ),
  )
    .png()
    .toBuffer();
  await file.focus();
  await expect(file).toBeFocused();
  const style = await file.evaluate((input) => ({
    font: getComputedStyle(input, "::file-selector-button").fontFamily,
    field: getComputedStyle(input).fontFamily,
    color: getComputedStyle(input, "::file-selector-button").backgroundColor,
    overflows: input.getBoundingClientRect().right > innerWidth,
  }));
  assert.equal(style.font, style.field);
  assert.ok(!style.overflows);
  assert.ok(style.color !== "rgba(0, 0, 0, 0)");
  const opening = page.waitForEvent("filechooser");
  await file.press("Enter");
  await (
    await opening
  ).setFiles({
    name: "wash-label.png",
    mimeType: "image/png",
    buffer: labelImage,
  });
  await dialog.getByRole("button", { name: "Save wash-tag photo" }).click();
  await dialog.getByText("Wash-tag photo saved.").waitFor();
  const snapshot = await get();
  assert.equal(snapshot.tags.length, 1);
  assert.equal((await fetch(snapshot.tags[0].url)).status, 200);
  assert.equal(
    (
      await call(other, "garment-care", {
        action: "read-tag",
        garment,
        tag: snapshot.tags[0].id,
      })
    ).status,
    404,
  );
  if (process.argv.includes("--read-tag")) {
    await dialog.getByRole("button", { name: "Read tag 1" }).click();
    await expect(
      dialog.getByLabel("Reviewed wash-tag instructions"),
    ).toHaveValue(/cold/i, { timeout: 65000 });
    assert.equal((await get()).record.label, "");
  } else
    await dialog
      .getByLabel("Reviewed wash-tag instructions")
      .fill("Machine wash cold. Lay flat to dry.");
  await dialog
    .getByLabel("Custom drying instructions")
    .fill("Use the flat drying rack.");
  await dialog.getByLabel("Remind me after this many wears").fill("2");
  const scan = await new AxeBuilder({ page })
    .include("dialog[open]")
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  assert.deepEqual(
    scan.violations.map((v) => v.id),
    [],
  );
  await dialog.getByRole("button", { name: "Save care instructions" }).click();
  await section.getByText("Care instructions saved.").waitFor();
  const saved = await get();
  assert.equal(saved.record.interval_wears, 2);
  assert.equal(saved.record.dry, "Use the flat drying rack.");
  await page.reload();
  await expect(
    page.getByText("Use the flat drying rack.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Check after 1 more wear.", { exact: false }),
  ).toBeVisible();
  console.log(
    "Verified outfit and manual wear counting, cleaning resets, private mobile tag uploads, keyboard file selection, care overrides and reminder persistence.",
  );
  return saved.tags[0].id;
}
