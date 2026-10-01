#!/usr/bin/env bun
/**
 * acceptance-labels.playwright.ts -- working-language label check.
 *
 * Usage:
 *   bun scripts/acceptance-labels.playwright.ts --site-url <url> --evidence-dir <dir> --client-env <path>
 *
 * Signs in via openAdminSession, asserts working-language labels in the
 * dropdown, selected value and list views, screenshots, trace on, signs
 * out at the end. Writes acceptance-labels.json. Expected labels come
 * from the conversion e2e constants (Croatian working language).
 *
 * Failure codes: ACCEPTANCE_LABELS_FAILED, USAGE.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { openAdminSession } from "./admin-session";
class CodedError extends Error {
  readonly code: string;
  constructor(code: string, detail: string) {
    super(code + ": " + detail);
    this.name = "CodedError";
    this.code = code;
  }
}
export interface CheckAdminLabelsInput {
  siteUrl: string;
  evidenceDir: string;
  clientEnvPath: string;
}
export interface CheckAdminLabelsResult {
  evidencePath: string;
}
const BLOCK_LABELS: string[] = ["Glavni tekst", "\u010cesta pitanja", "Poziv na akciju", "Galerija klijenata", "Uvod u odjeljak"];
const FIELD_LABELS: string[] = ["Naslov", "Vrsta", "Tekst", "Blokovi", "CTA tekst"];
const SIDEBAR_COLLECTIONS: string[] = ["Lokacije", "Stranice", "Web mjesto"];
function siteBase(siteUrl: string): string {
  return siteUrl.replace(/\/+$/, "");
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export async function checkAdminLabels(input: CheckAdminLabelsInput): Promise<CheckAdminLabelsResult> {
  const base: string = siteBase(input.siteUrl);
  const dir: string = path.resolve(input.evidenceDir);
  await mkdir(dir, { recursive: true });
  const envPath: string = path.resolve(input.clientEnvPath);
  const ctx = await openAdminSession(base, { clientEnvPath: envPath });
  const screenshots: string[] = [];
  const shot = async (page: import("@playwright/test").Page, name: string): Promise<void> => {
    const p: string = path.join(dir, name);
    await page.screenshot({ path: p });
    screenshots.push(p);
  };
  try {
    await ctx.tracing.start({ screenshots: true, snapshots: true });
    const page = await ctx.newPage();
    try {
      await page.goto(base + "/_emdash/admin", { waitUntil: "domcontentloaded", timeout: 60000 });
      await page.waitForTimeout(1500);
      await shot(page, "labels-01-admin.png");
      const aside = page.locator("aside");
      for (const name of SIDEBAR_COLLECTIONS) {
        const link = aside.getByRole("link", { name, exact: true });
        const count: number = await link.count();
        if (count === 0) throw new CodedError("ACCEPTANCE_LABELS_FAILED", "sidebar missing " + JSON.stringify(name));
      }
      await page.goto(base + "/_emdash/admin/content/pages", { waitUntil: "domcontentloaded", timeout: 60000 });
      await page.getByText("Published").first().waitFor({ timeout: 60000 }).catch(() => {});
      await shot(page, "labels-02-list.png");
      const listText: string = await page.evaluate((): string => document.body.innerText);
      if (listText.includes("Collection not found")) throw new CodedError("ACCEPTANCE_LABELS_FAILED", "pages list shows Collection not found");
      const listRes = await page.request.get(base + "/_emdash/api/content/pages?limit=1");
      if (listRes.status() !== 200) throw new CodedError("ACCEPTANCE_LABELS_FAILED", "pages api status " + String(listRes.status()));
      const listJson: unknown = await listRes.json();
      let homeId = "";
      if (isRecord(listJson) && isRecord(listJson["data"]) && Array.isArray(listJson["data"]["items"])) {
        for (const row of listJson["data"]["items"] as unknown[]) {
          if (isRecord(row) && typeof row["id"] === "string") {
            if (row["slug"] === "home") {
              homeId = row["id"] as string;
              break;
            }
            if (homeId === "") homeId = row["id"] as string;
          }
        }
      }
      if (homeId === "") throw new CodedError("ACCEPTANCE_LABELS_FAILED", "no page id for form check");
      await page.goto(base + "/_emdash/admin/content/pages/" + homeId, { waitUntil: "domcontentloaded", timeout: 60000 });
      await page.getByText("Blokovi").first().waitFor({ timeout: 60000 });
      for (const label of FIELD_LABELS) {
        const c: number = await page.getByText(label, { exact: true }).count();
        if (c === 0) throw new CodedError("ACCEPTANCE_LABELS_FAILED", "field label missing " + JSON.stringify(label));
      }
      await shot(page, "labels-03-form.png");
      const combo = page.locator('button[role="combobox"][aria-label="Vrsta"]');
      const comboText: string | null = await combo.textContent().catch(() => null);
      if (comboText === null || !comboText.includes("Standardna")) {
        throw new CodedError("ACCEPTANCE_LABELS_FAILED", "kind select missing Standardna");
      }
      await combo.click();
      const options = page.getByRole("option");
      const optionCount: number = await options.count();
      if (optionCount !== 2) throw new CodedError("ACCEPTANCE_LABELS_FAILED", "kind options count " + String(optionCount));
      const texts: string[] = await options.allInnerTexts();
      if (texts[0] !== "Standardna" || texts[1] !== "Odredi\u0161na") {
        throw new CodedError("ACCEPTANCE_LABELS_FAILED", "kind options mismatch");
      }
      await shot(page, "labels-04-dropdown.png");
      await page.keyboard.press("Escape");
      const before = new Map<string, number>();
      for (const label of BLOCK_LABELS) {
        before.set(label, await page.getByText(label, { exact: true }).count());
      }
      const addBlock = page.getByRole("button", { name: "Add block" }).first();
      await addBlock.scrollIntoViewIfNeeded();
      await addBlock.click();
      for (const label of BLOCK_LABELS) {
        const want: number = (before.get(label) as number) + 1;
        const el = page.getByText(label, { exact: true });
        let got = 0;
        for (let i = 0; i < 30; i++) {
          got = await el.count();
          if (got >= want) break;
          await page.waitForTimeout(500);
        }
        if (got < want) throw new CodedError("ACCEPTANCE_LABELS_FAILED", "block label missing " + JSON.stringify(label));
      }
      await shot(page, "labels-05-blocks.png");
      await page.keyboard.press("Escape");
      await page.request.post(base + "/_emdash/api/auth/logout").catch(() => null);
    } finally {
      await page.close().catch(() => {});
    }
    const tracePath: string = path.join(dir, "labels-trace.zip");
    await ctx.tracing.stop({ path: tracePath });
    const evidencePath: string = path.join(dir, "acceptance-labels.json");
    await writeFile(evidencePath, JSON.stringify({ at: new Date().toISOString(), siteUrl: base, blockLabels: BLOCK_LABELS, fieldLabels: FIELD_LABELS, sidebar: SIDEBAR_COLLECTIONS, screenshots, trace: tracePath }, null, 2) + "\n");
    return { evidencePath };
  } finally {
    try {
      await ctx.browser()?.close();
    } catch {
      // ignore
    }
  }
}
interface CliArgs {
  siteUrl: string;
  evidenceDir: string;
  clientEnv: string;
}
function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = { siteUrl: "", evidenceDir: "", clientEnv: "" };
  for (let i = 0; i < argv.length; i++) {
    const flag: string = argv[i] as string;
    const next: string | undefined = argv[i + 1] as string | undefined;
    const take = (): string => {
      if (next === undefined || next.startsWith("--")) throw new CodedError("USAGE", "missing value for " + flag);
      i++;
      return next;
    };
    if (flag === "--site-url") args.siteUrl = take();
    else if (flag === "--evidence-dir") args.evidenceDir = take();
    else if (flag === "--client-env") args.clientEnv = take();
    else if (flag.startsWith("--site-url=")) args.siteUrl = flag.slice("--site-url=".length);
    else if (flag.startsWith("--evidence-dir=")) args.evidenceDir = flag.slice("--evidence-dir=".length);
    else if (flag.startsWith("--client-env=")) args.clientEnv = flag.slice("--client-env=".length);
    else throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag));
  }
  if (args.siteUrl === "" || args.evidenceDir === "" || args.clientEnv === "") {
    throw new CodedError("USAGE", "required: --site-url <url> --evidence-dir <dir> --client-env <path>");
  }
  return args;
}
async function cliMain(): Promise<void> {
  const args: CliArgs = parseArgs(process.argv.slice(2));
  const result = await checkAdminLabels({ siteUrl: args.siteUrl, evidenceDir: path.resolve(args.evidenceDir), clientEnvPath: path.resolve(args.clientEnv) });
  console.log("labels: ok path=" + result.evidencePath);
}
if (import.meta.main) {
  try {
    await cliMain();
  } catch (error: unknown) {
    if (error instanceof CodedError) {
      console.error(error.message);
      process.exit(error.code === "USAGE" ? 2 : 1);
    }
    console.error("ACCEPTANCE_LABELS_FAILED: " + (error instanceof Error ? error.message : String(error)));
    process.exit(1);
  }
}
