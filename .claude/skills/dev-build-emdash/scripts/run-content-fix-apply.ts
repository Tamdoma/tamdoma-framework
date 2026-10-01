#!/usr/bin/env bun
/**
 * run-content-fix-apply.ts -- apply an approved content-fix plan.
 *
 * Usage:
 *   bun scripts/run-content-fix-apply.ts --site <url> --plan <approved-plan.json> --out <receipt.json>
 *
 * Reads the approved plan, calls applyContentFix per approved owner:emdash
 * item, proves each applied item on the served page with proveServedPage,
 * and writes content-fix-receipt.json to --out. Plan-time code and
 * pending_draft items are carried as returned_for_review without calling
 * apply. Reads EMDASH_TOKEN from env, never prints it. Thin wrapper: only
 * the CLI writes the file.
 *
 * Failure codes: USAGE, FIX_APPLY_FAILED.
 */

import { readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { applyContentFix, proveServedPage, type ContentFixResult, type PlannedContentFix } from "./content-update";
import type { ContentFixReceipt, ContentFixReceiptItem } from "./verify-content-fix-receipt";

const PROOF_TIMEOUT_MS: number = 30000;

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
  plan: string;
  out: string;
}

function parseCliArgs(argv: string[]): CliArgs {
  const args: CliArgs = { site: "", plan: "", out: "" };
  for (let i = 0; i < argv.length; i++) {
    const flag: string = argv[i] as string;
    const next: string | undefined = argv[i + 1] as string | undefined;
    if ((flag === "--site" || flag === "--plan" || flag === "--out") && next !== undefined && !next.startsWith("--")) {
      if (flag === "--site") args.site = next;
      else if (flag === "--plan") args.plan = next;
      else args.out = next;
      i++;
    } else if (flag.startsWith("--site=")) {
      args.site = flag.slice("--site=".length);
    } else if (flag.startsWith("--plan=")) {
      args.plan = flag.slice("--plan=".length);
    } else if (flag.startsWith("--out=")) {
      args.out = flag.slice("--out=".length);
    } else {
      throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag));
    }
  }
  if (args.site === "" || args.plan === "" || args.out === "") {
    throw new CodedError("USAGE", "required: --site <url> --plan <approved-plan.json> --out <receipt.json>");
  }
  return args;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readPlan(planPath: string): PlannedContentFix[] {
  let raw: string;
  try {
    raw = readFileSync(planPath, "utf8");
  } catch {
    throw new CodedError("USAGE", "cannot read " + planPath);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    throw new CodedError("USAGE", planPath + " is not JSON");
  }
  if (!isRecord(parsed) || !Array.isArray(parsed["items"])) {
    throw new CodedError("USAGE", planPath + " must be {items: [...]}");
  }
  const items: unknown[] = parsed["items"] as unknown[];
  for (const item of items) {
    if (!isRecord(item)) throw new CodedError("USAGE", planPath + " plan item must be an object");
    if (item["owner"] !== "emdash" && item["owner"] !== "code") {
      throw new CodedError("USAGE", planPath + " plan item needs owner emdash|code");
    }
    if (typeof item["dataPath"] !== "string" || typeof item["field"] !== "string") {
      throw new CodedError("USAGE", planPath + " plan item needs dataPath/field");
    }
  }
  return items as PlannedContentFix[];
}

function siteBase(siteUrl: string): string {
  return siteUrl.replace(/\/+$/, "");
}

function proofStrings(oldValue: unknown, newValue: unknown): { present: string[]; absent: string[] } {
  const present: string[] = [];
  if (typeof newValue === "string" && newValue !== "") present.push(newValue);
  else if (newValue !== null && newValue !== undefined) present.push(String(newValue));
  const absent: string[] = [];
  if (typeof oldValue === "string" && oldValue !== "" && oldValue !== newValue) absent.push(oldValue);
  return { present, absent };
}

async function cliMain(): Promise<void> {
  const args: CliArgs = parseCliArgs(process.argv.slice(2));
  const token: string = process.env["EMDASH_TOKEN"] ?? "";
  if (token === "") throw new CodedError("USAGE", "EMDASH_TOKEN is required in env");
  const items: PlannedContentFix[] = readPlan(args.plan);
  const receiptItems: ContentFixReceiptItem[] = [];
  for (const item of items) {
    if (item.owner === "code") {
      receiptItems.push({ dataPath: item.dataPath, field: item.field, status: "returned_for_review", reason: "value_changed" });
      continue;
    }
    if ("status" in item) {
      const pending = item as Extract<PlannedContentFix, { status: "returned_for_review" }>;
      receiptItems.push({
        dataPath: pending.dataPath,
        field: pending.field,
        fieldPath: pending.fieldPath,
        status: "returned_for_review",
        reason: pending.reason,
        entryId: pending.entryId,
      });
      continue;
    }
    const result: ContentFixResult = await applyContentFix(item, args.site);
    if (result.status === "returned_for_review") {
      receiptItems.push({
        dataPath: result.dataPath ?? item.dataPath,
        field: result.field ?? item.field,
        fieldPath: result.fieldPath ?? item.fieldPath,
        status: "returned_for_review",
        reason: result.reason,
        ...(result.entryId === undefined ? {} : { entryId: result.entryId }),
      });
      continue;
    }
    const route: string = item.route;
    const url: string = siteBase(args.site) + route;
    const expect: { present: string[]; absent: string[] } = proofStrings(result.oldValue, result.newValue);
    const proof = await proveServedPage(url, expect, PROOF_TIMEOUT_MS);
    const last = proof.polls[proof.polls.length - 1];
    receiptItems.push({
      dataPath: result.dataPath,
      field: result.field,
      fieldPath: result.fieldPath,
      status: "applied",
      entryId: result.entryId,
      revAfterPublish: result.revAfterPublish,
      updatedAtOrRevisionId: result.updatedAtOrRevisionId,
      servedPageCheck: {
        url,
        present: expect.present,
        absent: expect.absent,
        cfCacheStatus: last?.cfCacheStatus ?? null,
        age: last?.age ?? null,
        ok: proof.ok,
      },
    });
  }
  const receipt: ContentFixReceipt = { items: receiptItems };
  const outPath: string = path.resolve(args.out);
  await mkdir(path.dirname(outPath), { recursive: true });
  await writeFile(outPath, JSON.stringify(receipt, null, 2) + "\n");
  const failed: string[] = receiptItems
    .filter((r: ContentFixReceiptItem): boolean => r.status === "applied" && r.servedPageCheck?.ok !== true)
    .map((r: ContentFixReceiptItem): string => r.dataPath + "|" + r.field);
  if (failed.length > 0) {
    throw new CodedError("FIX_APPLY_FAILED", "served-page proof failed for " + failed.join(", "));
  }
  const applied: number = receiptItems.filter((r: ContentFixReceiptItem): boolean => r.status === "applied").length;
  console.log("content-fix-apply: ok applied=" + String(applied) + " returned=" + String(receiptItems.length - applied));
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
    console.error("FIX_APPLY_FAILED: " + message);
    process.exit(1);
  }
}
