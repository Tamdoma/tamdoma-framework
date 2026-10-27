import { expect, test, type Page } from "@playwright/test";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";

import { assertLogoContrast, primarySvgFill } from "../scripts/lib/contrast";
import { startLocalEmDash } from "../../dev-build-astro/kit/emdash/local-dev";

// Playwright runs specs under Node while local-dev.ts targets Bun globals;
// the three members it touches map onto Node primitives.
const bunGlobal = globalThis as { Bun?: Record<string, unknown> };
// bun test also matches *.spec.ts; the Playwright API cannot register
// under Bun, so the suite below is skipped there. Captured before the
// shim below defines globalThis.Bun.
const underBun = bunGlobal.Bun !== undefined;
bunGlobal.Bun ??= {
  write: (file: string, data: string) => writeFile(file, data),
  spawn: (cmd: string[], opts: Record<string, unknown>) => {
    const child = spawn(cmd[0]!, cmd.slice(1), opts as never);
    return Object.assign(child, {
      exited: new Promise<number>((resolve) => child.once("exit", (code) => resolve(code ?? 1))),
    });
  },
  spawnSync: (cmd: string[], opts: Record<string, unknown>) => {
    const res = spawnSync(cmd[0]!, cmd.slice(1), opts as never);
    return { success: res.status === 0, exitCode: res.status };
  },
};

const HERE = __dirname;
const FIXTURE_DIR = path.join(HERE, "fixture");
const NEG_FILES = path.join(HERE, "negative", "logo-contrast-low", "files");
// Second run points the e2e at the low-contrast-logo fixture: the overlay
// lands on the scratch copy before the chain, and the contrast assertion
// expects LOGO_CONTRAST_LOW instead of passing.
const NEGATIVE = process.env["EMDASH_CONVERSION_E2E_NEGATIVE"] === "logo-contrast-low";
const WRITE_PROFILE = path.join(HERE, "..", "scripts", "write-profile.ts");
const BUILD_SEED = path.join(HERE, "..", "scripts", "build-seed.ts");
const FILL_LOCAL = path.join(HERE, "..", "scripts", "fill-local.ts");
const FOOTER_LABEL = "U8 E2E Footer";
// WCAG 1.4.11 non-text minimum for meaningful graphics; matches
// negative/logo-contrast-low/colors.json min (pinned by contrast.test.ts).
const LOGO_CONTRAST_MIN = 3;
const CROATIAN_BLOCK_LABELS = [
  "Glavni tekst",
  "\u010cesta pitanja",
  "Poziv na akciju",
  "Galerija klijenata",
  "Uvod u odjeljak",
];
const CROATIAN_FIELD_LABELS = ["Naslov", "Vrsta", "Tekst", "Blokovi", "CTA tekst"];
const SIDEBAR_COLLECTIONS = ["Lokacije", "Stranice", "Web mjesto"];

// The dev-bypass token is a live admin credential: it stays in this variable
// and is never printed or written.
let token = "";
let server: { origin: string; stop: () => Promise<void> } | undefined;
let projectDir = "";
let scratchParent = "";
let homeId = "";
let gitBefore = "";

const authHeaders = () => ({
  Authorization: `Bearer ${token}`,
  "Content-Type": "application/json",
});

/** Free ephemeral port: bind :0, read the assignment, release it. */
function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      if (address === null || typeof address === "string") {
        probe.close(() => reject(new Error("listen(0) returned no port")));
        return;
      }
      const port = address.port;
      probe.close(() => resolve(port));
    });
  });
}

/** Poll a URL until predicate passes or the deadline runs out. */
async function pollUntil(
  url: string,
  ok: (res: { status: number; body: string }) => boolean,
  deadlineMs = 180_000,
): Promise<void> {
  const deadline = Date.now() + deadlineMs;
  let last = "no response";
  for (;;) {
    try {
      const res = await fetch(url);
      const body = await res.text();
      if (ok({ status: res.status, body })) return;
      last = `HTTP ${res.status}`;
    } catch {
      last = "connection refused";
    }
    if (Date.now() > deadline) throw new Error(`pollUntil timeout on ${url}: last=${last}`);
    await new Promise((r) => setTimeout(r, 1500));
  }
}

/** Origin the runner promises: http://127.0.0.1:<port>. */
function originOf(): string {
  if (!server) throw new Error("server not started");
  return server.origin;
}

/** Scratch copy of the committed fixture, outside any git repo. */
function copyFixtureLocal(name: string): string {
  const source = path.join(HERE, name);
  if (!existsSync(source)) throw new Error("copyFixture: unknown fixture " + name);
  const root = mkdtempSync(path.join(os.tmpdir(), name + "-"));
  const dest = path.join(root, name);
  cpSync(source, dest, { recursive: true });
  let cur: string = dest;
  for (;;) {
    if (existsSync(path.join(cur, ".git"))) {
      throw new Error("copyFixture: scratch dir inside git repo: " + dest);
    }
    const parent: string = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  scratchParent = root;
  return dest;
}

function runBun(script: string, args: string[]): { exitCode: number | null; out: string } {
  const res = spawnSync("bun", [script, ...args], { encoding: "utf8" });
  return { exitCode: res.status, out: String(res.stdout ?? "") + "\n" + String(res.stderr ?? "") };
}

function gitFixtureStatus(): string {
  return execFileSync("git", ["status", "--porcelain", "--", FIXTURE_DIR], { cwd: HERE }).toString("utf8");
}

/** Real dev-bypass sign-in, then dismiss the Get Started dialog if present. */
async function signIn(page: Page): Promise<void> {
  await page.request.get(`${originOf()}/_emdash/api/auth/dev-bypass`);
  await page.goto(`${originOf()}/_emdash/admin`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !document.body.innerText.includes("Loading Fixture Site"), null, {
    timeout: 120_000,
  });
  await page.waitForTimeout(1500);
  if ((await page.getByRole("dialog").count()) > 0) {
    await page.getByRole("button", { name: "Get Started" }).first().click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
}

if (!underBun) {
  test.describe.configure({ timeout: 300_000 });

  test.describe("emdash-conversion e2e", () => {
    // biome-ignore lint/correctness/noEmptyPattern: hook testInfo is the second parameter; no fixtures needed.
    test.beforeAll(async ({}, testInfo) => {
      testInfo.setTimeout(300_000);
      gitBefore = gitFixtureStatus();
      process.env["TEST_EMDASH_FOOTER_LABEL"] = FOOTER_LABEL;
      process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.u8-e2e.invalid";
      projectDir = copyFixtureLocal("fixture");
      if (NEGATIVE) cpSync(NEG_FILES, projectDir, { recursive: true });
      const profile = runBun(WRITE_PROFILE, [
        "--project", projectDir,
        "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
        "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
        "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
        "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
      ]);
      expect(profile.exitCode, profile.out.slice(-2000)).toBe(0);
      const seed = runBun(BUILD_SEED, [
        "--project", projectDir,
        "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
        "--redirect-map", path.join(projectDir, "inputs", "approved-redirect-map.json"),
      ]);
      expect(seed.exitCode, seed.out.slice(-2000)).toBe(0);
      const fill = runBun(FILL_LOCAL, ["--project", projectDir]);
      expect(fill.exitCode, fill.out.slice(-2000)).toBe(0);
      expect(fill.out).not.toContain("FAILED");
      homeId = (JSON.parse(readFileSync(path.join(projectDir, "src", "emdash", "entry-ids.json"), "utf8")) as {
        home: string;
      }).home;
      // Restart on the SAME localId so the filled local D1 carries over.
      server = await startLocalEmDash({ projectPath: projectDir, port: await freePort(), localId: "emdash-src" });
      await pollUntil(`${server.origin}/`, ({ status, body }) => status === 200 && body.includes("Fixture Site"));
      const bypass = await fetch(`${server.origin}/_emdash/api/setup/dev-bypass?token=1`);
      const body = (await bypass.json()) as { data?: { token?: string } };
      if (bypass.status !== 200 || typeof body.data?.token !== "string") {
        throw new Error(`dev-bypass fill failed: HTTP ${bypass.status}`);
      }
      token = body.data.token;
    });

    test.afterAll(async () => {
      const running = server;
      server = undefined;
      await running?.stop();
      // Committed fixture files are byte-identical: the run only touched
      // the scratch copy.
      expect(gitFixtureStatus()).toBe(gitBefore);
      // The dev token stayed in memory: it appears in no written file.
      // Received values are booleans, so the token never reaches output.
      const entryIdsRaw = readFileSync(path.join(projectDir, "src", "emdash", "entry-ids.json"), "utf8");
      const pageMapRaw = readFileSync(path.join(projectDir, "page-entry-map.json"), "utf8");
      expect(entryIdsRaw.includes(token)).toBe(false);
      expect(pageMapRaw.includes(token)).toBe(false);
      if (scratchParent !== "") rmSync(scratchParent, { recursive: true, force: true });
    });

    test("admin shows branding; logo meets the contrast check", async ({ page, request }) => {
      const origin = originOf();
      await signIn(page);
      await expect(page).toHaveTitle("Fixture Site Admin");
      const aside = page.locator("aside");
      await expect(aside.getByRole("link", { name: "Fixture Site" }).first()).toBeVisible();
      await expect(aside.locator('img[src="/images/brand/logo.svg"]')).toBeVisible();
      expect(await page.getAttribute('link[rel="icon"]', "href")).toBe("/images/brand/favicon.svg");
      await expect(aside.getByText(FOOTER_LABEL)).toBeVisible();

      // The worker wraps every response in the compiled policy header, so
      // public and EmDash-owned admin/API responses carry the identical CSP.
      const home = await request.get(`${origin}/`);
      expect(home.headers()["content-security-policy"]).toContain("default-src 'self'");
      const homeCsp = home.headers()["content-security-policy"];
      const adminHtml = await page.request.get(`${origin}/_emdash/admin`);
      expect(adminHtml.status()).toBe(200);
      expect(adminHtml.headers()["content-security-policy"]).toBe(homeCsp);
      const manifest = await request.get(`${origin}/_emdash/api/manifest`, { headers: authHeaders() });
      expect(manifest.headers()["content-security-policy"]).toBe(homeCsp);
      const manifestBody = (await manifest.json()) as { data?: { admin?: Record<string, unknown> } };
      expect(manifestBody.data?.admin).toMatchObject({
        siteName: "Fixture Site",
        logo: "/images/brand/logo.svg",
        favicon: "/images/brand/favicon.svg",
        footerLabel: FOOTER_LABEL,
      });

      const headerBg = await page.evaluate(() => {
        const img = document.querySelector("aside img");
        if (img === null) throw new Error("no sidebar logo");
        let el: HTMLElement | null = img.parentElement;
        while (el !== null) {
          const bg = getComputedStyle(el).backgroundColor;
          if (!/transparent|rgba\(0,\s*0,\s*0,\s*0\)|\/\s*0\s*\)$/.test(bg)) return bg;
          el = el.parentElement;
        }
        return getComputedStyle(document.body).backgroundColor;
      });
      const logoRes = await request.get(`${origin}/images/brand/logo.svg`);
      expect(logoRes.status()).toBe(200);
      const logoColor = primarySvgFill(await logoRes.text());
      if (NEGATIVE) {
        expect(() => assertLogoContrast(logoColor, headerBg, LOGO_CONTRAST_MIN)).toThrow("LOGO_CONTRAST_LOW");
      } else {
        assertLogoContrast(logoColor, headerBg, LOGO_CONTRAST_MIN);
      }
    });

    test("croatian labels in picker and form; kind select reads plain options", async ({ page }) => {
      await signIn(page);
      await page.goto(`${originOf()}/_emdash/admin/content/pages/${homeId}`, { waitUntil: "domcontentloaded" });
      await page.getByText("Blokovi").first().waitFor({ timeout: 60_000 });
      for (const label of CROATIAN_FIELD_LABELS) {
        await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
      }
      const combo = page.locator('button[role="combobox"][aria-label="Vrsta"]');
      await expect(combo).toContainText("Standardna");
      await combo.click();
      await expect(page.getByRole("option")).toHaveCount(2);
      expect(await page.getByRole("option").allInnerTexts()).toEqual(["Standardna", "Odredišna"]);
      await page.keyboard.press("Escape");
      const before = new Map<string, number>();
      for (const label of CROATIAN_BLOCK_LABELS) before.set(label, await page.getByText(label, { exact: true }).count());
      const addBlock = page.getByRole("button", { name: "Add block" }).first();
      await addBlock.scrollIntoViewIfNeeded();
      await addBlock.click();
      for (const label of CROATIAN_BLOCK_LABELS) {
        await expect(page.getByText(label, { exact: true })).toHaveCount((before.get(label) as number) + 1);
      }
      await page.keyboard.press("Escape");
    });

    test("sidebar collections and list rows load", async ({ page }) => {
      await signIn(page);
      const aside = page.locator("aside");
      for (const name of SIDEBAR_COLLECTIONS) {
        // Exact: "Web mjesto" must not match the "Fixture Site" brand link.
        await expect(aside.getByRole("link", { name, exact: true })).toBeVisible();
      }
      await page.goto(`${originOf()}/_emdash/admin/content/pages`, { waitUntil: "domcontentloaded" });
      await expect(page.getByText("Home hero heading")).toBeVisible({ timeout: 60_000 });
      await expect(page.getByText("About hero heading")).toBeVisible();
      await expect(page.getByText("Published").first()).toBeVisible();
      const text = await page.evaluate(() => document.body.innerText);
      expect(text).not.toContain("Collection not found");
      expect(text).not.toContain("not found");
    });
  });
}
