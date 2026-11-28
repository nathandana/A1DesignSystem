import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("roadmap presents three read-only views across themes and screen sizes", async ({
  page,
}) => {
  await page.goto("/");
  const setup = await page.evaluate(async () =>
    (await fetch("/api/session")).json(),
  );
  const status = await page.evaluate(async (required) => {
    const response = await fetch(required ? "/api/setup" : "/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Browser test owner",
        email: "browser@example.test",
        password: "test-only-password-12345",
      }),
    });
    return response.status;
  }, setup.setupRequired);
  expect(status).toBeLessThan(300);
  await page.goto("/#roadmap");
  await expect(
    page.getByRole("heading", { name: "Project roadmap", level: 1 }),
  ).toBeVisible();
  await expect(page.getByRole("tab")).toHaveText([
    "Overview",
    "Timeline",
    "Phases",
  ]);
  await expect(page.getByText("265–490", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "Overview", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("tab", { name: "Timeline", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".a1-sce-roadmap-phase-bar")).toHaveCount(6);
  const checkWeekDividers = async () => {
    const geometry = await page
      .locator(".a1-sce-roadmap-phase .a1-sce-roadmap-grid")
      .first()
      .evaluate((grid) => ({
        background: getComputedStyle(grid).backgroundImage,
        interval: parseFloat(getComputedStyle(grid).backgroundSize),
        columns: getComputedStyle(grid)
          .gridTemplateColumns.split(" ")
          .map(parseFloat),
      }));
    expect(geometry.background).toContain("linear-gradient");
    expect(geometry.interval).toBeCloseTo(geometry.columns[0], 1);
  };
  await checkWeekDividers();
  const phaseColors = await page
    .locator(".a1-sce-roadmap-phase")
    .evaluateAll((rows) =>
      Object.fromEntries(
        rows.map((row) => [
          row.dataset.phase,
          getComputedStyle(row.querySelector(".a1-sce-roadmap-phase-bar"))
            .backgroundColor,
        ]),
      ),
    );
  expect(new Set(Object.values(phaseColors)).size).toBe(6);
  await expect(page.getByText(/Weeks 1–4/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Zoom out" })).toBeDisabled();
  await page.getByRole("button", { name: "Zoom in" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Zoom in" })).toBeDisabled();
  await checkWeekDividers();
  await expect(page.locator(".a1-sce-roadmap-dates").first()).toHaveText(
    /Nov 2\s*–\s*9/,
  );
  await expect(page.locator(".a1-sce-roadmap-dates")).toHaveCount(24);
  await page.getByRole("button", { name: "Zoom out" }).click();
  await expect(page.locator(".a1-sce-roadmap-dates")).toHaveCount(0);
  await page.getByRole("tab", { name: "Phases", exact: true }).click();
  const cardColors = await page
    .locator(".a1-sce-roadmap-phase-card")
    .evaluateAll((cards) =>
      Object.fromEntries(
        cards.map((card) => [
          card.dataset.phase,
          getComputedStyle(card).borderInlineStartColor,
        ]),
      ),
    );
  expect(cardColors).toEqual(phaseColors);
  await expect(
    page.getByText("Stakeholder interviews", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Research findings report", { exact: true }),
  ).toBeVisible();
  await expect(
    page.locator(
      'main input, main select, main textarea, main [role="dialog"]',
    ),
  ).toHaveCount(0);

  for (const theme of ["base", "a1-theme-accessible", "a1-theme-heritage"]) {
    await page.evaluate((value) => {
      document.documentElement.classList.remove(
        "a1-theme-accessible",
        "a1-theme-heritage",
      );
      if (value !== "base") document.documentElement.classList.add(value);
    }, theme);
    for (const width of [375, 640, 900, 1200, 1600]) {
      await page.setViewportSize({ width, height: 900 });
      for (const view of ["Overview", "Timeline", "Phases"]) {
        await page.getByRole("tab", { name: view, exact: true }).click();
        if (view === "Timeline") {
          const zoom = page.getByRole("button", { name: "Zoom in" });
          if (await zoom.isEnabled()) await zoom.click();
        }
        const scan = await new AxeBuilder({ page })
          .include("main")
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(
          scan.violations.filter((violation) =>
            ["critical", "serious"].includes(violation.impact),
          ),
          `${theme} ${width}px ${view}`,
        ).toEqual([]);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          `${theme} ${width}px ${view}`,
        ).toBeTruthy();
      }
    }
  }
});
