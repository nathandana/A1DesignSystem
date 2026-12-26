import assert from "node:assert/strict";
import { chromium, webkit, devices, expect } from "@playwright/test";

const origin = new URL(
  process.env.VP_VERIFY_URL || "https://professor.a1design.app",
);
const useWebKit = process.argv.includes("--webkit");
const browser = useWebKit
  ? await webkit.launch()
  : await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext({
    ...devices["iPhone 13"],
    defaultBrowserType: undefined,
  });
  const page = await context.newPage();
  await page.setViewportSize({ width: 390, height: 480 });
  await page.goto(origin.href);
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeVisible();
  const header = page.getByRole("banner");
  await expect(header).toBeVisible();
  await expect(
    page.locator('meta[name="apple-mobile-web-app-status-bar-style"]'),
  ).toHaveCount(0);
  assert.match(
    await page.locator('meta[name="viewport"]').getAttribute("content"),
    /viewport-fit=cover/,
  );
  if (!useWebKit) {
    const devtools = await context.newCDPSession(page);
    await devtools.send("Emulation.setSafeAreaInsetsOverride", {
      insets: { top: 47, bottom: 34 },
    });
    await expect
      .poll(() => header.evaluate((el) => getComputedStyle(el).paddingTop))
      .toBe("47px");
  }
  for (const scheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: scheme });
    await expect(page.locator("html")).toHaveClass(
      new RegExp("a1-theme-" + scheme),
    );
    await expect
      .poll(() =>
        header.evaluate(
          (el) =>
            getComputedStyle(el).backgroundColor ===
              getComputedStyle(document.body).backgroundColor &&
            getComputedStyle(el).backgroundColor ===
              getComputedStyle(document.documentElement).backgroundColor,
        ),
      )
      .toBe(true);
    const style = await header.evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        position: s.position,
        color: s.backgroundColor,
        page: getComputedStyle(document.body).backgroundColor,
        root: getComputedStyle(document.documentElement).backgroundColor,
        top: s.top,
        z: s.zIndex,
      };
    });
    assert.equal(style.position, "sticky");
    assert.equal(style.top, "0px");
    assert.ok(Number(style.z) >= 100);
    assert.equal(style.color, style.page);
    assert.equal(style.color, style.root);
    assert.ok(!/^rgba\(.*, 0\)$/.test(style.color));
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    assert.ok(Math.abs((await header.boundingBox()).y) <= 1);
    await expect(
      page.getByRole("navigation", { name: "Primary navigation" }),
    ).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
  }
  console.log(
    "Verified the opaque sticky header and viewport metadata in light and dark mode on " +
      (useWebKit
        ? "mobile WebKit."
        : "mobile Chromium with a 47px top safe area."),
  );
} finally {
  await browser.close();
}
