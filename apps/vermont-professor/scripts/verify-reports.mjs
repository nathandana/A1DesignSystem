import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const origin = new URL(process.env.VP_VERIFY_URL);
assert.ok(
  origin.protocol === "https:" &&
    /^(professor\.a1design\.app|[a-z0-9-]+--a1design-professor\.netlify\.app)$/.test(
      origin.hostname,
    ),
);
const auth = { auth: { persistSession: false } },
  client = (k) => createClient(process.env.SUPABASE_URL, k, auth),
  db = client(process.env.SUPABASE_SERVICE_ROLE_KEY);
const checked = (r) => {
    assert.ifError(r.error);
    return r.data;
  },
  ids = [],
  pw = crypto.randomUUID() + "X3!",
  browser = await chromium.launch({ channel: "chrome" });
async function member() {
  const email = "vp-report-" + crypto.randomUUID() + "@example.com";
  const { user } = checked(
    await db.auth.admin.createUser({
      email,
      password: pw,
      email_confirm: true,
    }),
  );
  ids.push(user.id);
  checked(await db.from("vp_members").insert({ user_id: user.id }));
  const c = client(process.env.SUPABASE_ANON_KEY);
  const token = checked(
    await c.auth.signInWithPassword({ email, password: pw }),
  ).session.access_token;
  return { email, c, token, id: user.id };
}
const api = (token, body) =>
  fetch(new URL("/api/reports", origin), {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: body && JSON.stringify(body),
  });
try {
  const own = await member(),
    other = await member();
  assert.equal((await api()).status, 401);
  const f = {
    id: crypto.randomUUID(),
    kind: "bug",
    title: "Sleeve detail",
    details: "Sleeve lengths differ between photos.",
    page: "/wardrobe",
  };
  assert.equal((await api(own.token, f)).status, 200);
  assert.equal((await api(own.token, f)).status, 200);
  assert.equal(
    (await api(own.token, { ...f, title: "Different" })).status,
    409,
  );
  assert.equal((await (await api(other.token)).json()).reports.length, 0);
  assert.ok(
    (
      await own.c
        .from("vp_reports")
        .update({ status: "released" })
        .eq("id", f.id)
    ).error,
  );
  const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
    }),
    page = await ctx.newPage();
  await page.goto(origin.origin + "/reports");
  await page.getByLabel("Email address").fill(own.email);
  await page.locator("input[name=password]").fill(pw);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("heading", { name: f.title }).waitFor();
  const report = page.getByRole("button", { name: "Report", exact: true });
  const newReport = page.getByRole("button", {
    name: "New report",
    exact: true,
  });
  await expect(newReport).toBeVisible();
  await page.getByRole("button", { name: "More", exact: true }).click();
  const moreMenu = page.getByRole("dialog", { name: "More" });
  await expect(
    moreMenu.getByRole("link", { name: "My reports" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(report).toHaveAttribute("aria-haspopup", "dialog");
  await report.click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Feature request", { exact: true }).click();
  await dialog.getByLabel("Title", { exact: false }).fill("Shoe care");
  await dialog
    .getByLabel("Details", { exact: false })
    .fill("Track the last time shoes were polished.");
  const scan = await new AxeBuilder({ page })
    .include('dialog[open], [role="dialog"]')
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  assert.deepEqual(
    scan.violations.map((v) => v.id),
    [],
  );
  await dialog.getByRole("button", { name: "Submit report" }).click();
  await dialog.getByRole("link", { name: "View my reports" }).click();
  await page.getByRole("heading", { name: "Shoe care" }).waitFor();
  await page.setViewportSize({ width: 1365, height: 860 });
  for (const trigger of [report, newReport]) {
    await expect(trigger).toHaveClass(/\ba1-icon-button\b/);
    await expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    const glyphFits = await trigger
      .locator('.a1-icon[aria-hidden="true"]')
      .evaluate(async (icon) => {
        await document.fonts.ready;
        const range = document.createRange();
        range.selectNodeContents(icon);
        const width = range.getBoundingClientRect().width;
        return width > 0 && width <= icon.clientWidth + 1;
      });
    assert.ok(glyphFits, "The report action displays a single icon glyph");
  }
  await newReport.press("Enter");
  await expect(dialog.getByLabel("Title", { exact: false })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  assert.equal((await (await api(own.token)).json()).reports.length, 2);
  console.log(
    "Verified mobile and desktop reporting, bug and feature creation, repeat submission, accessible form, persistent report list, and account isolation.",
  );
} finally {
  await browser.close();
  for (const id of ids) checked(await db.auth.admin.deleteUser(id));
}
