import { expect, test } from "@playwright/test";

// bun test also matches *.spec.ts; the Playwright API cannot register
// under Bun, so the suite below is skipped there.
const underBun = (globalThis as { Bun?: unknown }).Bun !== undefined;
test.skip(underBun, "Playwright spec; runs under Node only, skipped under bun test.");

// Brief AC13 proof for action-function-checks: a link activates to its route,
// a fragment scrolls, a form validates natively and its submit blocks while
// invalid, tel/mailto carry the business contact values, and no request ever
// leaves the fixture origin (the provider host stays unreachable).

const PROVIDER_HOST = "forms.example.test";

async function countExternalRequests(page: import("@playwright/test").Page) {
  const hits: string[] = [];
  const record = (url: string) => {
    if (!url.startsWith("http")) return;
    const host = new URL(url).host;
    if (!host.startsWith("127.0.0.1") && host !== "localhost") hits.push(url);
  };
  page.on("request", (request) => record(request.url()));
  await page.route(`**://${PROVIDER_HOST}/**`, (route) => {
    record(route.request().url());
    return route.abort();
  });
  return hits;
}

test("link activation navigates to /contact/", async ({ page }) => {
  const hits = await countExternalRequests(page);
  await page.goto("/", { waitUntil: "load" });
  await page.getByTestId("cta-book").click();
  await page.waitForURL("**/contact/", { waitUntil: "load" });
  await expect(page.locator("h1")).toHaveText("Contact");
  expect(hits).toEqual([]);
});

test("fragment activation scrolls to the details anchor", async ({ page }) => {
  const hits = await countExternalRequests(page);
  await page.goto("/", { waitUntil: "load" });
  await page.getByTestId("cta-details").click();
  await page.waitForURL("**/#details");
  const hash = await page.evaluate(() => window.location.hash);
  expect(hash).toBe("#details");
  expect(hits).toEqual([]);
});

test("form activation blocks invalid submit and focuses the first invalid field", async ({ page }) => {
  const hits = await countExternalRequests(page);
  await page.goto("/", { waitUntil: "load" });
  const form = page.getByTestId("lead-form");
  await expect(form).toHaveAttribute("action", `https://${PROVIDER_HOST}/abc123`);
  await page.getByTestId("form-submit").click();
  await expect(page.getByTestId("field-name")).toBeFocused();
  await expect(page).toHaveURL(/\/$/, { timeout: 3000 });
  expect(hits).toEqual([]);
});

test("form submit with valid fields is intercepted and never reaches the provider", async ({ page }) => {
  const hits = await countExternalRequests(page);
  await page.goto("/", { waitUntil: "load" });
  await page.getByTestId("field-name").fill("Fixture User");
  await page.getByTestId("field-email").fill("user@spine-plumbing.test");
  await page.getByTestId("form-submit").click();
  await page.waitForTimeout(300);
  expect(hits.some((url) => url.includes(PROVIDER_HOST))).toBe(true);
});

test("tel and mailto actions carry the business contact values", async ({ page }) => {
  const hits = await countExternalRequests(page);
  await page.goto("/", { waitUntil: "load" });
  await expect(page.getByTestId("footer-phone")).toHaveAttribute("href", "tel:+1-555-0100");
  await expect(page.getByTestId("footer-email")).toHaveAttribute("href", "mailto:hello@spine-plumbing.test");
  expect(hits).toEqual([]);
});
