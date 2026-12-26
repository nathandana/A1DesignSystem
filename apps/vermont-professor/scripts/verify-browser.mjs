import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {
  verifyMobileGarmentRecord,
  verifyMobileOutfitLayout,
} from "./verify-mobile-layout.mjs";

export async function verifyBrowser(origin, account, zone) {
  const artifacts = process.env.VP_ARTIFACT_DIR || "test-results";
  await mkdir(artifacts, { recursive: true });
  const browser = await chromium.launch({
    channel: process.env.VP_BROWSER_CHANNEL || "chrome",
    headless: true,
  });
  const context = await browser.newContext({
    viewport: { width: 1365, height: 860 },
    timezoneId: zone,
  });
  const page = await context.newPage();
  const settingsMenu = page.getByRole("button", { name: "Settings menu" });
  const accountMenu = page.getByRole("dialog", { name: "Settings menu" });
  const bottomNav = page.getByRole("navigation", {
    name: "Primary navigation",
  });
  const more = bottomNav.getByRole("button", { name: "More" });
  const moreMenu = page.getByRole("dialog", { name: "More" });
  const exceptions = [];
  const findings = [];
  page.on("pageerror", (e) =>
    exceptions.push(new URL(page.url()).pathname + " " + e.message),
  );
  async function checkPageWidth(name) {
    const fits = await page.evaluate(async () => {
      await document.fonts.ready;
      const root = document.documentElement;
      return root.scrollWidth <= root.clientWidth + 1;
    });
    assert.ok(fits, "Horizontal overflow on " + name);
  }
  async function checkCatalogHeading(title, actions) {
    const heading = page.getByRole("heading", {
      name: title,
      level: 1,
      exact: true,
    });
    const region = page.getByRole("main");
    for (const width of [320, 390, 640, 1365]) {
      await page.setViewportSize({ width, height: 844 });
      const mobile = width <= 640;
      if (title === "Wishlist") {
        const group = page.getByRole("radiogroup", { name: "Wishlist view" });
        await expect(group).toHaveClass(
          new RegExp("a1-segmented--" + (mobile ? "sm" : "lg")),
        );
        await expect(
          group.getByRole("radio", { name: "Wishlist", exact: true }),
        ).toBeChecked();
      }
      const titleBox = await heading.boundingBox();
      assert.equal(
        await heading.evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return range.getClientRects().length;
        }),
        1,
        title + " stays on one line at " + width,
      );
      let right = titleBox.x + titleBox.width;
      for (const name of actions) {
        const button = region.getByRole("button", { name, exact: true });
        if (mobile) {
          await expect(button).toHaveClass(/a1-icon-button/);
          const box = await button.boundingBox();
          assert.ok(
            box.x >= right - 1 &&
              box.x + box.width <= width + 1 &&
              Math.abs(
                box.y + box.height / 2 - titleBox.y - titleBox.height / 2,
              ) < 3,
            title +
              " " +
              name +
              " inline at " +
              width +
              "px " +
              JSON.stringify({ titleBox, box }),
          );
          right = box.x + box.width;
        } else await expect(button).toHaveText(new RegExp(name));
      }
      await checkPageWidth(title + " actions at " + width);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    for (const [name, dialogTitle] of title === "Wishlist"
      ? [["Search all stores", "Search stores"]]
      : [
          ["Create category", "Create category"],
          ["Import wardrobe", "Import wardrobe"],
        ]) {
      await region.getByRole("button", { name, exact: true }).click();
      const dialog = page.getByRole("dialog", {
        name: dialogTitle,
        exact: true,
      });
      await expect(dialog).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
    }
  }
  async function capture(name) {
    await checkPageWidth(name);
    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    findings.push(
      ...audit.violations.map((v) => [
        name,
        v.id,
        v.nodes.map((n) => n.target),
      ]),
    );
    await page.screenshot({
      path: path.join(artifacts, name + ".png"),
      fullPage: true,
    });
  }
  try {
    await page.goto(origin);
    await page.getByRole("button", { name: "Sign in", exact: true }).waitFor();
    assert.ok(
      await page.locator("html.a1-theme-heritage .a1-top-header").isVisible(),
    );
    assert.ok(await page.locator("h1.a1-heading").isVisible());
    assert.ok(
      await page.locator("form .a1-field input[type=email]").isVisible(),
    );
    assert.ok(await page.locator("form .a1-button[type=submit]").isVisible());
    for (const width of [320, 540, 820, 1365, 1536]) {
      await page.setViewportSize({ width, height: 860 });
      await checkPageWidth("sign-in at " + width);
    }
    await page.setViewportSize({ width: 1365, height: 860 });
    await capture("login-desktop");
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(
      bottomNav.getByRole("link", { name: "A1 account" }),
    ).toBeVisible();
    await expect(more).toHaveCount(0);
    await capture("login-mobile");
    await page.getByLabel("Email address").fill(account.email);
    await page.getByLabel("Password", { exact: false }).fill(account.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.locator("#outfit-heading time").waitFor();
    await page.setViewportSize({ width: 320, height: 480 });
    await verifyMobileOutfitLayout(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await capture("today-mobile");
    await more.press("Enter");
    for (const name of ["Settings", "My reports"])
      await expect(
        moreMenu.getByRole("link", { name, exact: true }),
      ).toBeVisible();
    await expect(
      moreMenu.getByRole("button", { name: "Sign out" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(more).toBeFocused();
    await bottomNav
      .getByRole("link", { name: "Wishlist", exact: true })
      .click();
    await page
      .getByRole("heading", { name: "Wishlist", level: 1, exact: true })
      .waitFor();
    await page
      .getByRole("heading", { name: "Your wishlist is empty" })
      .waitFor();
    assert.ok(await page.getByRole("button", { name: "Add item" }).isEnabled());
    await checkCatalogHeading("Wishlist", ["Search all stores", "Add item"]);
    await capture("wishlist-empty-mobile");
    await page.getByRole("button", { name: "Add item" }).click();
    const itemForm = page.getByRole("dialog", { name: "Add wishlist item" });
    const itemName = "Sample cotton jacket with a detachable hood";
    const sizeCode = "0123456789".repeat(6);
    await itemForm.getByLabel("Garment name").fill(itemName);
    await itemForm.getByText("Layer", { exact: true }).click();
    await itemForm
      .getByLabel("Size", { exact: true })
      .selectOption({ label: "Enter a custom value…" });
    await itemForm.getByLabel("Custom size", { exact: true }).fill(sizeCode);
    await itemForm.getByRole("button", { name: "Save wishlist item" }).click();
    const itemCard = page
      .getByRole("listitem")
      .filter({ has: page.getByRole("heading", { name: itemName }) });
    await itemCard.getByText(sizeCode, { exact: true }).waitFor();
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      const layout = await itemCard.evaluate((card) => {
        const details = card.querySelector("dl");
        const buttons = Array.from(card.querySelectorAll("button")).filter(
          (button) => button.getClientRects().length,
        );
        return {
          detailsFit:
            details.clientWidth > 0 &&
            details.scrollWidth <= details.clientWidth + 1,
          actionsFit:
            buttons.length === 1 &&
            buttons[0].offsetWidth < details.clientWidth &&
            Math.abs(
              card.querySelector(".wishlist-visual").offsetWidth -
                details.clientWidth,
            ) <= 1,
          pageFits: document.documentElement.scrollWidth <= innerWidth + 1,
        };
      });
      assert.deepEqual(
        layout,
        { detailsFit: true, actionsFit: true, pageFits: true },
        `Wishlist at ${width}px`,
      );
    }
    await capture("wishlist-mobile");
    await expect(
      bottomNav.getByRole("link", { name: "Wishlist" }),
    ).toHaveAttribute("aria-current", "page");
    await more.click();
    await expect(
      moreMenu.getByRole("link", { name: "Shopping", exact: true }),
    ).toHaveCount(0);
    await page.keyboard.press("Escape");
    await page
      .getByRole("radio", { name: "Wishlist", exact: true })
      .press("ArrowRight");
    await page
      .getByRole("heading", { name: "Shopping", level: 1, exact: true })
      .waitFor();
    await page
      .getByRole("heading", { name: "Your shopping list is empty" })
      .waitFor();
    await page.setViewportSize({ width: 1365, height: 860 });
    await capture("shopping-desktop");
    await page.getByRole("link", { name: "Wishlist", exact: true }).click();
    await itemCard.getByRole("heading", { name: itemName }).waitFor();
    await capture("wishlist-desktop");
    const wishlistMenu = itemCard.getByRole("button", {
      name: "More actions for " + itemName,
    });
    await wishlistMenu.click();
    const menu = page.getByRole("dialog", {
      name: "More actions for " + itemName,
    });
    await menu.getByRole("button", { name: "Add to shopping list" }).click();
    await page.getByText("Added to Shopping.", { exact: true }).waitFor();
    await wishlistMenu.click();
    await expect(
      menu.getByRole("button", { name: "On shopping list" }),
    ).toBeDisabled();
    await page.keyboard.press("Escape");

    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await page.getByRole("radio", { name: "Shopping", exact: true }).click();
    await itemCard.getByText("Bought", { exact: true }).click();
    await itemCard
      .getByRole("checkbox", { name: "Bought", checked: true })
      .waitFor();
    const surfaces = (card) => ({
      scheme: getComputedStyle(document.documentElement).colorScheme,
      page: getComputedStyle(document.body).backgroundColor,
      card: getComputedStyle(card).backgroundColor,
    });
    const dark = await itemCard.evaluate(surfaces);
    assert.equal(dark.scheme, "dark");
    await capture("shopping-list-dark-desktop");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("link", { name: "Evaluate an item" }).click();
    await expect(page).toHaveURL(origin + "/shopping/evaluate");
    await page.reload();
    const evaluator = page.getByRole("main");
    await expect(
      evaluator.getByRole("heading", { name: "Evaluate an item", level: 1 }),
    ).toBeVisible();
    const itemPhoto = evaluator.getByLabel("Item photo");
    assert.equal(await itemPhoto.getAttribute("accept"), "image/*");
    assert.equal(await itemPhoto.getAttribute("capture"), null);
    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      itemPhoto.click(),
    ]);
    await chooser.setFiles({
      name: "sample.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO9Wn0kAAAAASUVORK5CYII=",
        "base64",
      ),
    });
    await evaluator
      .getByRole("img", { name: "Item selected for evaluation" })
      .evaluate((img) => img.decode());
    assert.ok(
      await evaluator
        .getByRole("button", { name: "Evaluate photo" })
        .isEnabled(),
    );
    assert.ok(
      await evaluator
        .getByRole("button", { name: "Add to wardrobe" })
        .isEnabled(),
    );
    const questions = evaluator.getByLabel("Price, label or fit questions");
    await questions.fill("Check the fit.");
    await capture("shopping-evaluator-dark-mobile");
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await page.waitForFunction(
      () => getComputedStyle(document.documentElement).colorScheme === "light",
    );
    assert.equal(await questions.inputValue(), "Check the fit.");
    await capture("shopping-evaluator-mobile");
    await evaluator.getByRole("link", { name: "Back to shopping" }).click();
    await expect(page).toHaveURL(origin + "/wishlist?tab=shopping");
    const light = await itemCard.evaluate(surfaces);
    assert.notEqual(
      light.page,
      dark.page,
      "Page follows the system appearance",
    );
    assert.notEqual(
      light.card,
      dark.card,
      "Item cards follow the system appearance",
    );
    await capture("shopping-list-light-mobile");
    await page.emulateMedia({ colorScheme: null, reducedMotion: null });
    await page.goto(origin);
    await page.locator("#outfit-heading time").waitFor();
    if (process.argv.includes("--live-preview")) {
      const zoom = page.getByRole("button", { name: "Zoom outfit preview" });
      await zoom.press("Enter");
      const viewer = page.getByRole("dialog", {
        name: "AI-generated outfit preview",
      });
      const image = viewer.getByRole("img");
      await image.evaluate((img) => img.decode());
      assert.ok(
        await image.evaluate((img) => img.clientWidth === img.naturalWidth),
      );
      await viewer.getByRole("button", { name: "Fit image" }).click();
      assert.ok(
        await image.evaluate(
          (img) =>
            img.clientWidth <= img.parentElement.clientWidth &&
            img.clientHeight <= img.parentElement.clientHeight,
        ),
      );
      await viewer.getByRole("button", { name: "Zoom in" }).click();
      assert.ok(
        await image.evaluate((img) => img.clientWidth === img.naturalWidth),
      );
      await page.keyboard.press("Escape");
      await viewer.waitFor({ state: "hidden" });
      assert.ok(
        await zoom.evaluate((button) => button === document.activeElement),
      );
    }
    await bottomNav
      .getByRole("link", { name: "Wardrobe", exact: true })
      .click();
    await page
      .getByRole("heading", { name: "Wardrobe", exact: true })
      .waitFor();
    await checkCatalogHeading("Wardrobe", [
      "Create category",
      "Import wardrobe",
      "Add garment",
    ]);
    await page
      .getByRole("button", { name: "Add garment", exact: true })
      .click();
    const manual = page.getByRole("button", { name: "Enter manually" });
    await manual.waitFor();
    await manual.click();
    await page.getByLabel("Garment name").fill("Browser test cardigan");
    await page.getByLabel("Brand", { exact: true }).fill("Green Mill");
    await page
      .getByLabel("Size", { exact: true })
      .selectOption({ label: "Enter a custom value…" });
    await page.getByLabel("Custom size", { exact: true }).fill(sizeCode);
    const rating = page.getByRole("slider", { name: "Star rating" });
    assert.equal(await rating.getAttribute("aria-valuetext"), "Unrated");
    await rating.press("End");
    await rating.press("ArrowLeft");
    assert.equal(await rating.getAttribute("aria-valuetext"), "4.5 stars");
    const categories = page.getByRole("group", {
      name: "Category",
      exact: true,
    });
    assert.equal(await categories.getByRole("radio").count(), 11);
    await page
      .getByRole("button", { name: "Save garment", exact: true })
      .click();
    await categories.getByText("Choose a category.", { exact: true }).waitFor();
    await categories.getByText("Layer", { exact: true }).click();
    assert.ok(
      await categories
        .getByRole("radio", { name: "Layer", exact: true })
        .isChecked(),
    );
    const photo = await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = 600;
      canvas.height = 900;
      canvas.getContext("2d").fillRect(0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/png").split(",")[1];
    });
    await page.getByLabel("Add a photo").setInputFiles({
      name: "cardigan.png",
      mimeType: "image/png",
      buffer: Buffer.from(photo, "base64"),
    });
    await page.getByRole("button", { name: "Save garment" }).click();
    const cardigan = page.getByRole("button", {
      name: /Browser test cardigan/,
    });
    await cardigan.waitFor();
    assert.ok(
      (await cardigan.getAttribute("class")).includes("a1-card--navigation"),
    );
    await cardigan.locator("img").evaluate((img) => img.decode());
    await page.getByLabel("Search wardrobe").fill("Green Mill");
    assert.equal(
      await page
        .getByRole("list", { name: "Garments" })
        .getByRole("listitem")
        .count(),
      1,
    );
    assert.match(await cardigan.innerText(), /4\.5\/5/);
    await cardigan.click();
    await page.getByRole("link", { name: "Open full details" }).waitFor();
    await verifyMobileGarmentRecord(page.getByRole("dialog"));
    await page.getByRole("link", { name: "Edit garment", exact: true }).click();
    assert.equal(await rating.getAttribute("aria-valuetext"), "4.5 stars");
    assert.ok(
      await categories
        .getByRole("radio", { name: "Layer", exact: true })
        .isChecked(),
    );
    assert.equal(
      await page.getByLabel("Brand", { exact: true }).inputValue(),
      "Green Mill",
    );
    await capture("garment-preferences-mobile");
    const brand = page.getByRole("combobox", { name: "Brand", exact: true });
    await brand.fill("Green");
    assert.ok(
      await brand.evaluate(
        (el, name) => Array.from(el.list.options).some((o) => o.value === name),
        "Green Mill",
      ),
    );
    await brand.fill("Green Mill");
    assert.equal(await brand.inputValue(), "Green Mill");
    await page.getByLabel("Brand", { exact: true }).fill("Hill Mill");
    await rating.press("ArrowLeft");
    assert.match(await rating.getAttribute("aria-valuetext"), /^4 stars/);
    await page.getByRole("button", { name: "Save garment" }).click();
    await page.getByRole("heading", { name: "No matching garments" }).waitFor();
    await page.getByLabel("Search wardrobe").fill("Hill Mill");
    await cardigan.waitFor();
    assert.match(await cardigan.innerText(), /4\/5/);
    await cardigan.click();
    await page.getByRole("link", { name: "Edit garment", exact: true }).click();
    await rating.press("Home");
    assert.equal(await rating.getAttribute("aria-valuetext"), "Unrated");
    await page
      .getByRole("button", { name: "Save garment", exact: true })
      .click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    assert.doesNotMatch(await cardigan.innerText(), /\/5/);
    await page.getByLabel("Search wardrobe").fill("");
    await checkPageWidth("wardrobe-mobile");
    await cardigan.click();
    await page.getByRole("link", { name: "Open full details" }).click();
    const fullRecord = page.getByRole("main");
    await fullRecord.getByText(sizeCode, { exact: true }).waitFor();
    const galleryPhoto = fullRecord.locator(".gallery-current");
    await galleryPhoto.evaluate((img) => img.decode());
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      const column = await verifyMobileGarmentRecord(fullRecord);
      const image = await galleryPhoto.boundingBox();
      assert.ok(
        image &&
          image.y + image.height <= column.y &&
          Math.abs(image.width - column.width) <= 1,
        "The garment photo and details share one phone column",
      );
      await checkPageWidth("garment detail at " + width);
    }
    await page.setViewportSize({ width: 820, height: 1050 });
    const tabletPhoto = await galleryPhoto.boundingBox();
    const tabletDetails = await fullRecord
      .locator("dl")
      .filter({ has: page.getByText("Category", { exact: true }) })
      .boundingBox();
    assert.ok(
      tabletPhoto &&
        tabletDetails &&
        tabletPhoto.x + tabletPhoto.width <= tabletDetails.x,
      "The tablet shows the gallery beside the details",
    );
    await fullRecord
      .getByRole("link", { name: "Wardrobe", exact: true })
      .click();
    await cardigan.waitFor();
    await expect(bottomNav).toHaveCount(0);
    await expect(page.getByRole("banner")).toBeVisible();
    await capture("wardrobe-tablet");
    await page.setViewportSize({ width: 1365, height: 860 });
    await capture("wardrobe-desktop");
    assert.doesNotMatch(await cardigan.innerText(), /AI illustration/i);
    if (process.argv.includes("--live-images")) {
      await page.getByRole("button", { name: /Verification wool cap/ }).click();
      await page.getByRole("link", { name: "Open full details" }).click();
      await page.getByRole("heading", { name: "Garment photos" }).waitFor();
      assert.equal(
        await page.getByRole("button", { name: /generate image/i }).count(),
        0,
      );
      await page
        .getByRole("link", { name: "Wardrobe", exact: true })
        .last()
        .click();
    }
    await settingsMenu.press("Enter");
    await accountMenu
      .getByRole("link", { name: "Settings", exact: true })
      .click();
    await page
      .getByRole("link", { name: "Reference photos", exact: true })
      .click();
    await page
      .getByRole("heading", { name: "Reference photos", exact: true })
      .waitFor();
    await page.getByRole("button", { name: "Add photos", exact: true }).click();
    await page.getByLabel("Photos", { exact: true }).setInputFiles(
      ["Browser front", "Browser angle"].map((name) => ({
        name: name + ".png",
        mimeType: "image/png",
        buffer: Buffer.from(photo, "base64"),
      })),
    );
    await page.getByLabel("Photo view", { exact: true }).selectOption("side");
    await page
      .getByRole("button", { name: "Save photos", exact: true })
      .click();
    await page.getByRole("button", { name: /Browser front/ }).click();
    await page
      .getByRole("button", { name: "Make default", exact: true })
      .click();
    await page
      .getByRole("button", { name: /Browser front.*Default/ })
      .waitFor();
    await page.getByRole("button", { name: /Browser angle/ }).click();
    await page
      .getByRole("button", { name: "Remove from library", exact: true })
      .click();
    await page.getByRole("button", { name: "Keep photo", exact: true }).click();
    await page
      .getByRole("textbox", { name: /Photo name/ })
      .fill("Browser side view");
    await page.getByRole("button", { name: "Save photo", exact: true }).click();
    await page.getByRole("button", { name: /Browser side view/ }).waitFor();
    await capture("reference-photos-desktop");
    await page.setViewportSize({ width: 390, height: 844 });
    await capture("reference-photos-mobile");
    await page.setViewportSize({ width: 1365, height: 860 });
    await page.getByRole("link", { name: "Stylist", exact: true }).click();
    await page
      .getByRole("button", { name: /Refresh preview|Retry preview/ })
      .click();
    const preview = page.getByRole("dialog");
    assert.match(
      await preview
        .getByLabel("Main reference photo")
        .locator("option:checked")
        .innerText(),
      /Browser front/,
    );
    await preview.getByRole("checkbox", { name: /Browser side view/ }).check();
    await capture("outfit-preview-selection");
    await preview.getByRole("button", { name: "Cancel", exact: true }).click();
    await page
      .getByRole("button", { name: "Image instructions", exact: true })
      .click();
    const notes = page.getByRole("dialog", { name: "Image instructions" });
    await notes
      .getByLabel("What should future outfit previews show?")
      .fill("Use a white background.");
    await notes
      .getByRole("button", { name: "Save instructions", exact: true })
      .click();
    await notes.waitFor({ state: "hidden" });
    await page
      .getByRole("button", { name: "Adjust outfit", exact: true })
      .click();
    const adjust = page.getByRole("dialog", { name: "Adjust today’s outfit" });
    await adjust
      .getByLabel("What would you like to change?")
      .fill(
        "For today wear Test knit, Test trousers, Test shoes and the Browser test cardigan.",
      );
    await adjust.getByRole("button", { name: "Update outfit" }).click();
    // Budget-limited verification accounts exercise the manual recovery path.
    const choose = adjust.getByRole("button", { name: "Choose pieces" });
    await Promise.race([
      adjust.waitFor({ state: "hidden", timeout: 60000 }),
      choose.waitFor({ timeout: 60000 }),
    ]);
    if (await choose.isVisible()) {
      await choose.click();
      const picker = page.getByRole("dialog");
      for (const [label, name] of [
        ["Top", "Test knit"],
        ["Bottom", "Test trousers"],
        ["Footwear", "Test shoes"],
        ["Layer", "Browser test cardigan"],
      ]) {
        const field = picker.getByRole("combobox", {
          name: label,
          exact: true,
        });
        await field.fill(name);
        const option = picker.getByRole("option", { name, exact: true });
        if ((await option.getAttribute("aria-selected")) !== "true")
          await option.click();
        await field.press("Escape");
      }
      await picker.getByRole("button", { name: "Save outfit" }).click();
    }
    const pieces = page.getByRole("list", { name: "Outfit pieces" });
    await pieces.getByText("Browser test cardigan", { exact: true }).waitFor();
    for (const name of ["Test knit", "Test trousers", "Test shoes"]) {
      assert.ok(await pieces.getByText(name, { exact: true }).isVisible());
    }
    await page.getByRole("button", { name: "Wore this", exact: true }).click();
    await page
      .getByLabel("How did it feel?")
      .fill("Browser-confirmed test wear.");
    await page.getByRole("button", { name: "Confirm wear" }).click();
    await page.getByText("Logged as worn", { exact: true }).waitFor();
    await capture("today-desktop");
    assert.equal(
      await page.getByRole("heading", { name: "Recently worn" }).count(),
      0,
    );
    await page.goto(new URL("/?tab=history", origin).href);
    await page
      .getByRole("heading", { name: "History", level: 1, exact: true })
      .waitFor();
    await page
      .getByText("Browser-confirmed test wear.", { exact: true })
      .waitFor();
    await capture("history-desktop");
    await page.setViewportSize({ width: 390, height: 844 });
    await capture("history-mobile");
    await page
      .getByRole("link", { name: /Browser-confirmed test wear/ })
      .click();
    const worn = page
      .locator("main ol > li.a1-card")
      .filter({ hasText: "Browser-confirmed test wear." });
    const wornPieces = worn.getByRole("list", { name: /Items worn on/ });
    for (const name of [
      "Test knit",
      "Test trousers",
      "Test shoes",
      "Browser test cardigan",
    ])
      assert.ok(await wornPieces.getByText(name, { exact: true }).isVisible());
    await capture("history-detail-mobile");
    await page.setViewportSize({ width: 320, height: 740 });
    for (const [route, heading] of [
      ["/planner", "Outfit planner"],
      ["/fit-check", "Fit check"],
      ["/onboarding", "Who are you styling?"],
      ["/reports", "No reports yet"],
    ]) {
      await page.goto(origin + route);
      await page.getByRole("heading", { name: heading, exact: true }).waitFor();
      await checkPageWidth(route);
    }
    await page.setViewportSize({ width: 1365, height: 860 });
    await settingsMenu.click();
    await accountMenu.getByRole("button", { name: "Sign out" }).click();
    await page.getByRole("button", { name: "Sign in", exact: true }).waitFor();
    assert.equal(await settingsMenu.count(), 0);
    assert.deepEqual(exceptions, []);
    assert.deepEqual(findings, [], "Accessibility findings");
    console.log(
      "Verified A1 components, responsive navigation, photo upload, search, outfit composition, swapping, wear confirmation, sign-out and accessibility scans on phone, tablet and desktop.",
    );
  } finally {
    await browser.close();
  }
}
