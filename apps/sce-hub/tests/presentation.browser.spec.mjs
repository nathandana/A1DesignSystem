import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("private planning presentation supports navigation, notes and responsive reading", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  const setup = await page.evaluate(async () => (await fetch("/api/session")).json());
  const status = await page.evaluate(async (required) => (await fetch(required ? "/api/setup" : "/api/login", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Browser test owner", email: "browser@example.test", password: "test-only-password-12345" }),
  })).status, setup.setupRequired);
  expect(status).toBeLessThan(300);
  await page.goto("/#presentation");
  await expect(page.getByRole("heading", { level: 1, name: "Planning presentation" })).toBeVisible();
  await expect(page.getByRole("group", { name: "1 of 22: Connect the system, prove the workflow" })).toBeVisible();
  await page.getByRole("button", { name: "Next slide" }).click();
  await expect(page.getByRole("group", { name: "2 of 22: Discover and align" })).toBeVisible();
  await page.getByRole("region", { name: /Proposed SCE planning presentation/ }).focus();
  await page.keyboard.press("End");
  await expect(page.getByRole("group", { name: "22 of 22: Approve priorities, capacity and decision gates" })).toBeVisible();
  await page.getByRole("button", { name: "Speaker notes" }).click();
  await expect(page.getByText(/Overlap does not imply one person/)).toBeVisible();
  await page.getByLabel("Go to slide").selectOption("3");
  await expect(page.getByRole("group", { name: "4 of 22: Decide whether we are enabling prototypes or production" })).toBeVisible();
  await page.getByRole("button", { name: "Present full screen" }).click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await expect(page.locator("[data-fullscreen-toggle]")).toBeHidden();
  await expect(page.locator(".a1-slides > .a1-stack")).toBeHidden();
  const size = await page.locator(".a1-slides__stage").evaluate(node => ({ width: node.getBoundingClientRect().width, expected: Math.min(innerWidth, innerHeight * 16 / 9) }));
  expect(Math.abs(size.width - size.expected)).toBeLessThanOrEqual(1);
  const bounds = await page.locator(".a1-sce-presentation").evaluate(node => ({ client: node.clientHeight, scroll: node.scrollHeight }));
  expect(bounds.scroll).toBeLessThanOrEqual(bounds.client + 1);
  const stage = page.getByRole("region", { name: /Proposed SCE planning presentation/ });
  await expect(stage).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("group", { name: "5 of 22: Prove one representative workflow first" })).toBeVisible();
  await stage.evaluate(element => {
    const point = x => new Touch({ identifier: 1, target: element, clientX: x, clientY: 100 });
    const first = point(180), last = point(60);
    element.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, touches: [first], changedTouches: [first] }));
    element.dispatchEvent(new TouchEvent("touchend", { bubbles: true, touches: [], changedTouches: [last] }));
  });
  await expect(page.getByRole("group", { name: "6 of 22: Show how the system fits together" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
  await expect(page.getByRole("button", { name: "Present full screen" })).toBeFocused();
  await page.getByRole("button", { name: "Present full screen" }).click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await page.evaluate(() => document.exitFullscreen());
  await expect(page.getByRole("button", { name: "Present full screen" })).toBeFocused();
  for (let i = 0; i < 22; i++) {
    await page.getByLabel("Go to slide").selectOption(String(i));
    const activeSlide = page.locator('.a1-slides__slide[data-layer="in"]');
    await expect(activeSlide).toHaveAttribute("aria-label", new RegExp(`^${i + 1} of 22:`));
    const overflowing = await activeSlide.evaluate(node => {
      const layout = node.querySelector('.a1-sce-slide').getBoundingClientRect();
      return [...node.querySelectorAll('.a1-sce-slide h2, .a1-sce-slide h3, .a1-sce-slide p, .a1-sce-slide li, .a1-sce-slide dt, .a1-sce-slide dd')]
        .filter(el => { const rect = el.getBoundingClientRect(); return rect.bottom > layout.bottom + 1 || rect.right > layout.right + 1; })
        .map(el => el.textContent);
    });
    expect(overflowing, `slide ${i + 1} should fit the slide canvas`).toEqual([]);
    if (i === 20) {
      await expect(activeSlide.getByRole("table", { name: "Proposed phase schedule and lead effort" })).toBeVisible();
      const tracks = await activeSlide.locator(".a1-sce-gantt__track").evaluateAll(nodes => nodes.map(node => {
        const track = node.getBoundingClientRect(), bar = node.firstElementChild.getBoundingClientRect();
        return { start: (bar.left - track.left) / track.width, width: bar.width / track.width };
      }));
      for (const [index, start] of [1, 7, 14, 35, 49].entries()) {
        expect(tracks[index].start).toBeCloseTo(start / 63, 2);
        expect(tracks[index].width).toBeCloseTo([4, 12, 19, 12, 10][index] / 63, 2);
      }
    }
    const slideScan = await new AxeBuilder({ page }).include(".a1-sce-presentation").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(slideScan.violations.filter(item => ["serious", "critical"].includes(item.impact)), `slide ${i + 1}`).toEqual([]);
  }
  await page.getByLabel("Go to slide").selectOption("3");
  await page.getByRole("button", { name: "Source brief" }).click();
  await expect(page.getByText(/Compare two targets/)).toBeVisible();
  await page.getByLabel("Go to slide").selectOption("7");
  for (const theme of ["base", "a1-theme-accessible", "a1-theme-heritage"]) {
    await page.evaluate(value => { document.documentElement.classList.remove("a1-theme-accessible", "a1-theme-heritage"); if (value !== "base") document.documentElement.classList.add(value); }, theme);
    for (const width of [375, 640, 900, 1200, 1600]) {
      await page.setViewportSize({ width, height: 900 });
      const scan = await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(scan.violations.filter(item => ["serious", "critical"].includes(item.impact)), `${theme} ${width}`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${theme} ${width} overflow`).toBe(true);
      if (width <= 640) await expect(page.locator(".a1-sce-slide-text")).toBeVisible();
    }
  }
  let demoRequests = 0;
  page.on("request", request => { if (request.url().includes("/api/presentation")) demoRequests++; });
  await page.goto("/?collection=demo#presentation");
  await expect(page.getByText("The planning presentation is available in the SCE source material collection.")).toBeVisible();
  expect(demoRequests).toBe(0);
  expect(errors).toEqual([]);
});
