import assert from "node:assert/strict";
import { expect } from "@playwright/test";

export async function verifyMobileOutfitLayout(page) {
  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  const actions = page
    .getByRole("main")
    .getByRole("group", { name: "Outfit actions" });
  await expect(page.getByRole("banner")).toHaveCount(0);
  await expect(nav.getByRole("link", { name: "Today" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  for (const [name, href] of [
    ["Today", "/"],
    ["Wardrobe", "/wardrobe"],
    ["History", "/history"],
    ["Planner", "/planner"],
  ])
    await expect(nav.getByRole("link", { name, exact: true })).toHaveAttribute(
      "href",
      href,
    );
  await expect(nav.getByRole("button", { name: "More" })).toBeVisible();
  await expect(actions).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
    window.scrollTo(0, 0);
  });
  const bar = await nav.boundingBox();
  const before = await actions.boundingBox();
  assert.ok(
    bar && Math.abs(bar.y + bar.height - page.viewportSize().height) <= 1,
    "Navigation sits at the bottom of the screen",
  );

  const distance = await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    return window.scrollY;
  });
  const after = await actions.boundingBox();
  assert.ok(
    before &&
      after &&
      distance > 0 &&
      Math.abs(before.y - after.y - distance) <= 1,
    "Outfit actions scroll with the page",
  );
  assert.ok(
    after.y + after.height <= bar.y + 1,
    "All outfit actions clear the navigation",
  );
  assert.deepEqual(await nav.boundingBox(), bar);
  await page.evaluate(() => window.scrollTo(0, 0));
}
