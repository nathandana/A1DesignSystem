import assert from "node:assert/strict";
import { expect } from "@playwright/test";

export async function verifyMobileGarmentRecord(scope) {
  const details = scope
    .locator("dl")
    .filter({ has: scope.page().getByText("Category", { exact: true }) });
  await expect(details).toBeVisible();
  const column = await details.boundingBox();
  assert.ok(
    column &&
      (await details.evaluate(
        (list) => list.scrollWidth <= list.clientWidth + 1,
      )),
    "Garment labels and values fit in the details column",
  );
  for (const name of ["Move to wishlist", "Delete item"]) {
    const action = await scope
      .getByRole("button", { name, exact: true })
      .boundingBox();
    assert.ok(
      action &&
        Math.abs(action.x - column.x) <= 1 &&
        Math.abs(action.width - column.width) <= 1,
      name + " fills the phone column",
    );
  }
  return column;
}

export async function verifyMobileOutfitLayout(page) {
  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  const actions = page
    .getByRole("main")
    .getByRole("group", { name: "Outfit actions" });
  const header = page.getByRole("banner");
  await expect(
    header.getByRole("link", { name: "Vermont Professor" }),
  ).toBeVisible();
  assert.equal(
    await page
      .locator('meta[name="apple-mobile-web-app-status-bar-style"]')
      .count(),
    0,
  );
  const style = await header.evaluate((el) => ({
    pos: getComputedStyle(el).position,
    color: getComputedStyle(el).backgroundColor,
    page: getComputedStyle(document.body).backgroundColor,
  }));
  assert.equal(style.pos, "sticky");
  assert.equal(style.color, style.page);
  assert.notEqual(style.color, "rgba(0, 0, 0, 0)");
  await expect(nav.getByRole("link", { name: "Stylist" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  for (const [name, href] of [
    ["Stylist", "/"],
    ["Wardrobe", "/wardrobe"],
    ["Wishlist", "/wishlist"],
    ["History", "/history"],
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
  assert.ok(
    Math.abs((await header.boundingBox()).y) <= 1,
    "The header remains at the viewport top while scrolling.",
  );
  await page.evaluate(() => window.scrollTo(0, 0));
}
