#!/usr/bin/env bun
/**
 * freeze-check.spec.ts -- anonymous freeze proof for the upgrade route.
 *
 * Usage:
 *   FREEZE_CHECK_BASE_URL=<url> bun scripts/freeze-check.spec.ts [--evidence-dir <dir>]
 *   bun scripts/freeze-check.spec.ts --base-url <url> [--evidence-dir <dir>]
 *
 * Runs headless Chromium with trace on and video off. An anonymous load of
 * "/" fails on any response status >= 400 or any redirect whose Location
 * lands on *.cloudflareaccess.com, and fails when any <img> has
 * naturalWidth 0. An anonymous GET /_emdash/admin must land on a
 * *.cloudflareaccess.com redirect. Writes freeze-check.json and
 * freeze-check-trace.zip into the evidence dir and prints the trace path.
 *
 * Failure codes: FREEZE_CHECK_FAILED, USAGE.
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

type Page = import("@playwright/test").Page;
type BrowserContext = import("@playwright/test").BrowserContext;

class CodedError extends Error {
  readonly code: string;
  constructor(code: string, detail: string) {
    super(code + ": " + detail);
    this.name = "CodedError";
    this.code = code;
  }
}

interface CliArgs {
  baseUrl: string;
  evidenceDir: string;
}

function parseArgs(argv: string[], env: NodeJS.ProcessEnv): CliArgs {
  const args: CliArgs = {
    baseUrl: env["FREEZE_CHECK_BASE_URL"] ?? "",
    evidenceDir: env["FREEZE_CHECK_EVIDENCE_DIR"] ?? "",
  };
  for (let i = 0; i < argv.length; i++) {
    const flag: string = argv[i] as string;
    const next: string | undefined = argv[i + 1] as string | undefined;
    const take = (): string => {
      if (next === undefined || next.startsWith("--")) throw new CodedError("USAGE", "missing value for " + flag);
      i++;
      return next;
    };
    if (flag === "--base-url") args.baseUrl = take();
    else if (flag === "--evidence-dir") args.evidenceDir = take();
    else if (flag.startsWith("--base-url=")) args.baseUrl = flag.slice("--base-url=".length);
    else if (flag.startsWith("--evidence-dir=")) args.evidenceDir = flag.slice("--evidence-dir=".length);
    else throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag));
  }
  if (args.baseUrl === "") {
    throw new CodedError("USAGE", "required: FREEZE_CHECK_BASE_URL env or --base-url <url>");
  }
  if (args.evidenceDir === "") args.evidenceDir = "freeze-check-evidence";
  return args;
}

function isAccessHost(location: string | null): boolean {
  if (location === null) return false;
  try {
    return new URL(location).hostname.endsWith(".cloudflareaccess.com");
  } catch {
    return false;
  }
}

export interface FreezeCheckResult {
  at: string;
  siteUrl: string;
  ok: boolean;
  failures: string[];
  trace: string;
}

export async function freezeCheck(baseUrl: string, evidenceDir: string): Promise<FreezeCheckResult> {
  const base: string = baseUrl.replace(/\/+$/, "");
  const dir: string = path.resolve(evidenceDir);
  await mkdir(dir, { recursive: true });
  const failures: string[] = [];
  const tracePath: string = path.join(dir, "freeze-check-trace.zip");

  const { chromium } = await import("@playwright/test");
  const { launchTestBrowser } = await import("../../_shared/libraries/browser-owner/index.mjs");
  const browser = await launchTestBrowser(chromium, { channel: "chromium", headless: true } as Record<string, unknown>);
  const ctx: BrowserContext = await browser.newContext();
  await ctx.tracing.start({ screenshots: true, snapshots: true });
  try {
    const page: Page = await ctx.newPage();
    page.on("response", (response) => {
      const status: number = response.status();
      const location: string | null = response.headers()["location"] ?? null;
      if (status >= 300 && status < 400 && isAccessHost(location)) {
        failures.push("page redirect to access: " + response.url() + " -> " + String(location));
      }
      if (status >= 400) {
        failures.push("response status " + String(status) + ": " + response.url());
      }
    });
    await page.goto(base + "/", { waitUntil: "load", timeout: 60000 }).catch((error: unknown) => {
      failures.push("page load failed: " + (error instanceof Error ? error.message : String(error)));
    });
    if (isAccessHost(page.url())) {
      failures.push("page landed on access: " + page.url());
    }
    await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
    const brokenImages: string[] = await page.evaluate((): string[] => {
      const broken: string[] = [];
      for (const img of Array.from(document.querySelectorAll("img"))) {
        if (img.naturalWidth === 0) broken.push(img.currentSrc || img.src || "<no src>");
      }
      return broken;
    });
    for (const src of brokenImages) {
      failures.push("img naturalWidth 0: " + src);
    }

    const adminRes = await ctx.request.get(base + "/_emdash/admin", { maxRedirects: 0 });
    const adminLocation: string | null = adminRes.headers()["location"] ?? null;
    const adminStatus: number = adminRes.status();
    if (!(adminStatus >= 300 && adminStatus < 400) || !isAccessHost(adminLocation)) {
      failures.push(
        "admin not gated: status " + String(adminStatus) + " location " + String(adminLocation),
      );
    }
  } finally {
    await ctx.tracing.stop({ path: tracePath }).catch(() => {});
    await ctx.close().catch(() => {});
    await browser.close().catch(() => {});
  }

  const result: FreezeCheckResult = {
    at: new Date().toISOString(),
    siteUrl: base,
    ok: failures.length === 0,
    failures,
    trace: tracePath,
  };
  await writeFile(path.join(dir, "freeze-check.json"), JSON.stringify(result, null, 2) + "\n", "utf8");
  return result;
}

async function cliMain(): Promise<void> {
  const args: CliArgs = parseArgs(process.argv.slice(2), process.env);
  const result: FreezeCheckResult = await freezeCheck(args.baseUrl, args.evidenceDir);
  console.log("freeze-check: trace=" + result.trace);
  if (!result.ok) {
    throw new CodedError("FREEZE_CHECK_FAILED", result.failures.join("; "));
  }
  console.log("freeze-check: ok");
}

if (import.meta.main) {
  try {
    await cliMain();
  } catch (error: unknown) {
    if (error instanceof CodedError) {
      console.error(error.message);
      process.exit(error.code === "USAGE" ? 2 : 1);
    }
    console.error("FREEZE_CHECK_FAILED: " + (error instanceof Error ? error.message : String(error)));
    process.exit(1);
  }
}
