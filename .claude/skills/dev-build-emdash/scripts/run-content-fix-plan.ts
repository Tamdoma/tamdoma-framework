#!/usr/bin/env bun
/**
 * run-content-fix-plan.ts -- plan stored-value fixes from a fixes list.
 *
 * Usage:
 *   bun scripts/run-content-fix-plan.ts --site <url> --entry-map <path> --fixes <fixes.json> --out <plan.json>
 *
 * Reads fixes.json ({fixes: [{dataPath, sectionId?, field, newValue}]}),
 * calls planContentFixes, and writes content-fix-plan.json to --out. Reads
 * EMDASH_TOKEN from env, never prints it. Thin wrapper: only the CLI writes
 * the file.
 *
 * Failure codes: USAGE, ENTRY_MAP_INVALID, FIX_PLAN_FAILED.
 */

import { readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { planContentFixes, type ContentFixRequest } from "./content-update";

class CodedError extends Error {
  readonly code: string;
  constructor(code: string, detail: string) {
    super(code + ": " + detail);
    this.name = "CodedError";
    this.code = code;
  }
}

interface CliArgs {
  site: string;
  entryMap: string;
  fixes: string;
  out: string;
}

function parseCliArgs(argv: string[]): CliArgs {
  const args: CliArgs = { site: "", entryMap: "", fixes: "", out: "" };
  for (let i = 0; i < argv.length; i++) {
    const flag: string = argv[i] as string;
    const next: string | undefined = argv[i + 1] as string | undefined;
    if ((flag === "--site" || flag === "--entry-map" || flag === "--fixes" || flag === "--out") && next !== undefined && !next.startsWith("--")) {
      if (flag === "--site") args.site = next;
      else if (flag === "--entry-map") args.entryMap = next;
      else if (flag === "--fixes") args.fixes = next;
      else args.out = next;
      i++;
    } else if (flag.startsWith("--site=")) {
      args.site = flag.slice("--site=".length);
    } else if (flag.startsWith("--entry-map=")) {
      args.entryMap = flag.slice("--entry-map=".length);
    } else if (flag.startsWith("--fixes=")) {
      args.fixes = flag.slice("--fixes=".length);
    } else if (flag.startsWith("--out=")) {
      args.out = flag.slice("--out=".length);
    } else {
      throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag));
    }
  }
  if (args.site === "" || args.entryMap === "" || args.fixes === "" || args.out === "") {
    throw new CodedError("USAGE", "required: --site <url> --entry-map <path> --fixes <fixes.json> --out <plan.json>");
  }
  return args;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readFixes(fixesPath: string): ContentFixRequest[] {
  let raw: string;
  try {
    raw = readFileSync(fixesPath, "utf8");
  } catch {
    throw new CodedError("USAGE", "cannot read " + fixesPath);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    throw new CodedError("USAGE", fixesPath + " is not JSON");
  }
  if (!isRecord(parsed) || !Array.isArray(parsed["fixes"])) {
    throw new CodedError("USAGE", fixesPath + " must be {fixes: [...]}");
  }
  const out: ContentFixRequest[] = [];
  for (const item of parsed["fixes"] as unknown[]) {
    if (!isRecord(item) || typeof item["dataPath"] !== "string" || item["dataPath"] === "") {
      throw new CodedError("USAGE", fixesPath + " fix needs dataPath");
    }
    if (typeof item["field"] !== "string" || item["field"] === "") {
      throw new CodedError("USAGE", fixesPath + " fix needs field");
    }
    if (!("newValue" in item)) {
      throw new CodedError("USAGE", fixesPath + " fix needs newValue");
    }
    if (item["sectionId"] !== undefined && typeof item["sectionId"] !== "string") {
      throw new CodedError("USAGE", fixesPath + " fix sectionId must be a string");
    }
    out.push({
      dataPath: item["dataPath"] as string,
      field: item["field"] as string,
      newValue: item["newValue"],
      ...(typeof item["sectionId"] === "string" && item["sectionId"] !== "" ? { sectionId: item["sectionId"] as string } : {}),
    });
  }
  return out;
}

async function cliMain(): Promise<void> {
  const args: CliArgs = parseCliArgs(process.argv.slice(2));
  const token: string = process.env["EMDASH_TOKEN"] ?? "";
  if (token === "") throw new CodedError("USAGE", "EMDASH_TOKEN is required in env");
  const fixes: ContentFixRequest[] = readFixes(args.fixes);
  const plan = await planContentFixes({ siteUrl: args.site, entryMapPath: args.entryMap, fixes });
  const outPath: string = path.resolve(args.out);
  await mkdir(path.dirname(outPath), { recursive: true });
  await writeFile(outPath, JSON.stringify(plan, null, 2) + "\n");
  console.log("content-fix-plan: ok items=" + String(plan.items.length));
}

if (import.meta.main) {
  try {
    await cliMain();
  } catch (error: unknown) {
    if (error instanceof CodedError) {
      console.error(error.message);
      process.exit(error.code === "USAGE" ? 2 : 1);
    }
    const err = error as { code?: unknown; message?: unknown };
    const code: string = typeof err.code === "string" ? err.code : "";
    const message: string = error instanceof Error ? error.message : String(error);
    if (code !== "") {
      console.error(message);
      process.exit(1);
    }
    if (message.startsWith("ENTRY_MAP_INVALID")) {
      console.error(message);
      process.exit(1);
    }
    console.error("FIX_PLAN_FAILED: " + message);
    process.exit(1);
  }
}
