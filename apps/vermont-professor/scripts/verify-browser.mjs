import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

export async function verifyBrowser(origin, account) {
  const artifacts = process.env.VP_ARTIFACT_DIR || "test-results";
  await mkdir(artifacts, { recursive: true });
  const browser = await chromium.launch({
    channel: process.env.VP_BROWSER_CHANNEL || "chrome",
    headless: true,
  });
  const context = await browser.newContext({
    viewport: { width: 1365, height: 860 },
    timezoneId: "UTC",
  });
  const page = await context.newPage();
  const settingsMenu = page.getByRole("button", { name: "Settings menu" });
  const accountMenu = page.getByRole("dialog", { name: "Settings menu" });
  const exceptions = [];
  const findings = [];
  page.on("pageerror", (e) => exceptions.push(e.message));
  async function capture(name) {
    await page.evaluate(() => document.fonts.ready);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "Horizontal overflow on " + name,
    );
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
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        "Horizontal overflow at " + width,
      );
    }
    await page.setViewportSize({ width: 1365, height: 860 });
    await capture("login-desktop");
    await page.setViewportSize({ width: 390, height: 844 });
    await capture("login-mobile");
    await page.getByLabel("Email address").fill(account.email);
    await page.getByLabel("Password", { exact: false }).fill(account.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page
      .getByRole("heading", { name: /^Today’s outfit for /, level: 1 })
      .waitFor();
    await capture("today-mobile");
    await settingsMenu.click();
    await accountMenu
      .getByRole("link", { name: "Settings", exact: true })
      .waitFor();
    assert.ok(
      await accountMenu.getByRole("button", { name: "Sign out" }).isVisible(),
    );
    await page.keyboard.press("Escape");
    await accountMenu.waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await page.getByRole("link", { name: "Wishlist", exact: true }).click();
    await page.getByRole("heading", { name: "Wishlist", level: 1 }).waitFor();
    await page.getByRole("heading", { name: "Sample wishlist" }).waitFor();
    assert.equal(
      await page
        .getByRole("list", { name: "Sample wishlist items" })
        .getByRole("listitem")
        .count(),
      2,
    );
    assert.ok(
      await page.getByRole("button", { name: "Add item" }).isDisabled(),
    );
    await capture("wishlist-mobile");
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await page.getByRole("link", { name: "Shopping", exact: true }).click();
    await page.getByRole("heading", { name: "Shopping", level: 1 }).waitFor();
    const purchase = page.getByRole("checkbox", { name: "Wool scarf" });
    await purchase.check();
    assert.ok(await purchase.isChecked());
    await page.getByRole("button", { name: "Evaluate an item" }).click();
    const evaluator = page.getByRole("dialog", { name: "Evaluate an item" });
    await evaluator.getByLabel("Item photo").setInputFiles({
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
    assert.deepEqual(await evaluator.locator("dt").allTextContents(), [
      "Brand",
      "Size",
      "Fit",
      "Condition",
    ]);
    await capture("shopping-evaluator-mobile");
    await evaluator.getByRole("button", { name: "Done" }).click();
    await page.setViewportSize({ width: 1365, height: 860 });
    await capture("shopping-desktop");
    await page.getByRole("link", { name: "Wishlist", exact: true }).click();
    await page.getByRole("heading", { name: "Sample wishlist" }).waitFor();
    await capture("wishlist-desktop");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(origin);
    await page
      .getByRole("heading", { name: /^Today’s outfit for /, level: 1 })
      .waitFor();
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
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await page.getByRole("link", { name: "Wardrobe", exact: true }).click();
    await page
      .getByRole("heading", { name: "Wardrobe", exact: true })
      .waitFor();
    await page
      .getByRole("button", { name: "Add garment", exact: true })
      .click();
    await page.getByLabel("Garment name").fill("Browser test cardigan");
    await page.getByLabel("Brand", { exact: true }).fill("Green Mill");
    const rating = page.getByRole("slider", { name: "Star rating" });
    assert.equal(await rating.getAttribute("aria-valuetext"), "Unrated");
    await rating.press("End");
    await rating.press("ArrowLeft");
    assert.equal(await rating.getAttribute("aria-valuetext"), "4.5 stars");
    const categories = page.getByRole("group", {
      name: "Category",
      exact: true,
    });
    assert.equal(await categories.getByRole("radio").count(), 10);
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
      canvas.width = canvas.height = 8;
      canvas.getContext("2d").fillRect(0, 0, 8, 8);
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
    await page.getByRole("option", { name: "Green Mill", exact: true }).click();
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
    await rating.press("Home");
    assert.equal(await rating.getAttribute("aria-valuetext"), "Unrated");
    await page
      .getByRole("button", { name: "Save garment", exact: true })
      .click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    assert.doesNotMatch(await cardigan.innerText(), /\/5/);
    await page.getByLabel("Search wardrobe").fill("");
    await page.setViewportSize({ width: 820, height: 1050 });
    await capture("wardrobe-tablet");
    await page.setViewportSize({ width: 1365, height: 860 });
    await capture("wardrobe-desktop");
    if (process.argv.includes("--live-image-ui")) {
      await cardigan.click();
      await page
        .getByRole("button", { name: "Create image", exact: true })
        .click();
      const swatch = await page.evaluate(() => {
        const canvas = document.createElement("canvas");
        canvas.width = 180;
        canvas.height = 240;
        const c = canvas.getContext("2d");
        c.fillStyle = "#f3eddd";
        c.fillRect(0, 0, 180, 240);
        c.fillStyle = "#4c6555";
        c.beginPath();
        c.moveTo(64, 45);
        c.lineTo(35, 60);
        c.lineTo(12, 151);
        c.lineTo(39, 160);
        c.lineTo(54, 111);
        c.lineTo(51, 202);
        c.lineTo(130, 202);
        c.lineTo(127, 111);
        c.lineTo(142, 160);
        c.lineTo(167, 151);
        c.lineTo(142, 60);
        c.lineTo(115, 45);
        c.lineTo(90, 85);
        c.closePath();
        c.fill();
        c.fillStyle = "#473b31";
        for (let y = 88; y < 190; y += 20) {
          c.beginPath();
          c.arc(90, y, 2, 0, Math.PI * 2);
          c.fill();
        }
        return canvas.toDataURL("image/png").split(",")[1];
      });
      await page.getByLabel("Reference photo").setInputFiles({
        name: "reference-cardigan.png",
        mimeType: "image/png",
        buffer: Buffer.from(swatch, "base64"),
      });
      await page
        .getByRole("button", { name: "Generate image", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Regenerate image", exact: true })
        .waitFor({ timeout: 255000 });
      await page
        .getByRole("dialog")
        .locator("figure img")
        .first()
        .evaluate((img) => img.decode());
      await page.getByRole("button", { name: "Back to garment" }).click();
      await page.getByRole("button", { name: "Cancel", exact: true }).click();
      assert.ok(await cardigan.getByText(/AI illustration/).isVisible());
      console.log(
        "Verified a live image returned to the production browser after uploading a reference photo.",
      );
    }

    if (process.argv.includes("--live-images")) {
      await page.getByRole("button", { name: /Verification wool cap/ }).click();
      await page
        .getByRole("button", { name: "Edit image", exact: true })
        .click();
      await page.getByLabel("Describe a change").fill("Darker gray");
      await page.getByLabel("Reference photo").waitFor();
      await page
        .getByRole("button", { name: "Regenerate image", exact: true })
        .waitFor();
      await capture("garment-image-editor");
      await page.getByRole("button", { name: "Back to garment" }).click();
      await page.getByRole("button", { name: "Cancel", exact: true }).click();
    }
    await settingsMenu.press("Enter");
    await accountMenu
      .getByRole("link", { name: "Settings", exact: true })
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
    await page.getByRole("link", { name: "Today", exact: true }).click();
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
    await page.getByRole("link", { name: "History", exact: true }).click();
    await page.getByRole("heading", { name: "History", level: 1 }).waitFor();
    await page
      .getByText("Browser-confirmed test wear.", { exact: true })
      .waitFor();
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
    await capture("history-desktop");
    await page.setViewportSize({ width: 390, height: 844 });
    await capture("history-mobile");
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
