#!/usr/bin/env bun
/**
 * verify-content-fix-receipt.ts -- the one receipt rule for content fixes.
 *
 * Usage:
 *   bun scripts/verify-content-fix-receipt.ts --plan <plan.json> --receipt <receipt.json>
 *   bun scripts/verify-content-fix-receipt.ts --self-test
 *
 * Reads the plan ({items: [...]}) and receipt ({items: [...]}) files and
 * checks every approved owner:emdash item has entry ID, _rev after publish,
 * updated_at or revision row ID, and a served-page check. Plan-time code and
 * pending_draft items must be carried as returned_for_review. Applied items
 * for those, omitted approved items, invalid reasons, extra items, and any
 * published_at evidence all fail. Exports verifyContentFixReceipt for
 * in-process use (spine stage 3). --self-test runs one pass case plus each
 * fail mode and exits 0 on green.
 *
 * Failure codes: RECEIPT_PLAN_INVALID, RECEIPT_INVALID, RECEIPT_OMITTED_ITEM,
 * RECEIPT_MISLISTED_RETURN, RECEIPT_MISSING_ENTRY, RECEIPT_MISSING_REV,
 * RECEIPT_MISSING_UPDATED, RECEIPT_PUBLISHED_AT, RECEIPT_MISSING_PROOF,
 * RECEIPT_INVALID_PROOF, RECEIPT_ENTRY_MISMATCH, RECEIPT_PROOF_FAILED, USAGE.
 */

import { readFileSync } from "node:fs";

export interface ServedPageCheck {
  url: string;
  present: string[];
  absent: string[];
  cfCacheStatus: string | null;
  age: string | null;
  ok: boolean;
}

export interface ContentFixReceiptItem {
  dataPath: string;
  field: string;
  fieldPath?: string;
  status: "applied" | "returned_for_review";
  reason?: string;
  entryId?: string;
  revAfterPublish?: string;
  updatedAtOrRevisionId?: string;
  servedPageCheck?: ServedPageCheck;
}

export interface ContentFixReceipt {
  items: ContentFixReceiptItem[];
}

class CodedError extends Error {
  readonly code: string;
  constructor(code: string, detail: string) {
    super(code + ": " + detail);
    this.name = "CodedError";
    this.code = code;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidReason(reason: unknown): reason is "conflict" | "locked" | "pending_draft" | "value_changed" {
  return reason === "conflict" || reason === "locked" || reason === "pending_draft" || reason === "value_changed";
}

function itemKey(item: Record<string, unknown>): string {
  const fp: unknown = item["fieldPath"];
  return String(item["dataPath"]) + "|" + String(item["field"]) + "|" + (typeof fp === "string" ? fp : "");
}

export function verifyContentFixReceipt(plan: unknown, receipt: unknown): void {
  if (!isRecord(plan) || !Array.isArray(plan["items"])) {
    throw new CodedError("RECEIPT_PLAN_INVALID", "plan must be {items: [...]}");
  }
  const planItems: unknown[] = plan["items"] as unknown[];
  if (!isRecord(receipt) || !Array.isArray(receipt["items"])) {
    throw new CodedError("RECEIPT_INVALID", "receipt must be {items: [...]}");
  }
  const receiptItems: unknown[] = receipt["items"] as unknown[];
  for (const item of receiptItems) {
    if (!isRecord(item)) throw new CodedError("RECEIPT_INVALID", "receipt item must be an object");
    if (typeof item["dataPath"] !== "string" || item["dataPath"] === "") {
      throw new CodedError("RECEIPT_INVALID", "receipt item needs dataPath");
    }
    if (typeof item["field"] !== "string" || item["field"] === "") {
      throw new CodedError("RECEIPT_INVALID", "receipt item needs field");
    }
    if (item["status"] !== "applied" && item["status"] !== "returned_for_review") {
      throw new CodedError("RECEIPT_INVALID", "receipt item needs status applied|returned_for_review");
    }
    if ("published_at" in item || "publishedAt" in item) {
      throw new CodedError(
        "RECEIPT_PUBLISHED_AT",
        "receipt must use updated_at or revision row, never published_at for " + String(item["dataPath"]) + " " + String(item["field"]),
      );
    }
  }
  for (const item of planItems) {
    if (!isRecord(item)) throw new CodedError("RECEIPT_PLAN_INVALID", "plan item must be an object");
    if (typeof item["dataPath"] !== "string" || typeof item["field"] !== "string") {
      throw new CodedError("RECEIPT_PLAN_INVALID", "plan item needs dataPath/field");
    }
    if (item["owner"] !== "emdash" && item["owner"] !== "code") {
      throw new CodedError("RECEIPT_PLAN_INVALID", "plan item needs owner emdash|code");
    }
  }
  const planKeys: string[] = (planItems as Array<Record<string, unknown>>).map(itemKey);
  if (new Set(planKeys).size !== planKeys.length) {
    throw new CodedError("RECEIPT_PLAN_INVALID", "plan has duplicate dataPath|field|fieldPath");
  }
  const receiptByKey: Map<string, Record<string, unknown>> = new Map();
  for (const item of receiptItems as Array<Record<string, unknown>>) {
    const key: string = itemKey(item);
    if (receiptByKey.has(key)) throw new CodedError("RECEIPT_MISLISTED_RETURN", "duplicate receipt item for " + key);
    receiptByKey.set(key, item);
  }
  for (const item of planItems as Array<Record<string, unknown>>) {
    const key: string = itemKey(item);
    const got: Record<string, unknown> | undefined = receiptByKey.get(key);
    if (got === undefined) throw new CodedError("RECEIPT_OMITTED_ITEM", "plan item missing from receipt: " + key);
    if (item["owner"] === "code") {
      if (got["status"] !== "returned_for_review") {
        throw new CodedError("RECEIPT_MISLISTED_RETURN", "code-owned plan item must be returned_for_review: " + key);
      }
      if (!isValidReason(got["reason"])) {
        throw new CodedError("RECEIPT_MISLISTED_RETURN", "returned item needs a valid reason: " + key);
      }
      continue;
    }
    if (item["status"] === "returned_for_review") {
      if (got["status"] !== "returned_for_review") {
        throw new CodedError("RECEIPT_MISLISTED_RETURN", "plan-time returned item must stay returned: " + key);
      }
      if (item["reason"] === "pending_draft" && got["reason"] !== "pending_draft") {
        throw new CodedError("RECEIPT_MISLISTED_RETURN", "plan-time pending_draft must stay pending_draft: " + key);
      }
      if (!isValidReason(got["reason"])) {
        throw new CodedError("RECEIPT_MISLISTED_RETURN", "returned item needs a valid reason: " + key);
      }
      continue;
    }
    if (got["status"] === "returned_for_review") {
      if (!isValidReason(got["reason"])) {
        throw new CodedError("RECEIPT_MISLISTED_RETURN", "returned item needs a valid reason: " + key);
      }
      continue;
    }
    if (typeof got["entryId"] !== "string" || got["entryId"] === "") {
      throw new CodedError("RECEIPT_MISSING_ENTRY", "applied item needs entryId: " + key);
    }
    if (typeof item["entryId"] === "string" && item["entryId"] !== "" && got["entryId"] !== item["entryId"]) {
      throw new CodedError("RECEIPT_ENTRY_MISMATCH", "entryId mismatch for " + key);
    }
    if (typeof got["revAfterPublish"] !== "string" || got["revAfterPublish"] === "") {
      throw new CodedError("RECEIPT_MISSING_REV", "applied item needs revAfterPublish: " + key);
    }
    if (typeof got["updatedAtOrRevisionId"] !== "string" || got["updatedAtOrRevisionId"] === "") {
      throw new CodedError("RECEIPT_MISSING_UPDATED", "applied item needs updatedAtOrRevisionId: " + key);
    }
    const proof: unknown = got["servedPageCheck"];
    if (!isRecord(proof)) throw new CodedError("RECEIPT_MISSING_PROOF", "applied item needs servedPageCheck: " + key);
    if (typeof proof["url"] !== "string" || proof["url"] === "") {
      throw new CodedError("RECEIPT_INVALID_PROOF", "servedPageCheck needs url: " + key);
    }
    if (!Array.isArray(proof["present"]) || !Array.isArray(proof["absent"])) {
      throw new CodedError("RECEIPT_INVALID_PROOF", "servedPageCheck needs present/absent arrays: " + key);
    }
    if (!("cfCacheStatus" in proof) || !("age" in proof)) {
      throw new CodedError("RECEIPT_INVALID_PROOF", "servedPageCheck needs cfCacheStatus and age: " + key);
    }
    const cfc: unknown = proof["cfCacheStatus"];
    const age: unknown = proof["age"];
    if (cfc !== null && typeof cfc !== "string") {
      throw new CodedError("RECEIPT_INVALID_PROOF", "servedPageCheck cfCacheStatus must be string|null: " + key);
    }
    if (age !== null && typeof age !== "string") {
      throw new CodedError("RECEIPT_INVALID_PROOF", "servedPageCheck age must be string|null: " + key);
    }
    for (const s of proof["present"] as unknown[]) {
      if (typeof s !== "string") throw new CodedError("RECEIPT_INVALID_PROOF", "servedPageCheck present must be strings: " + key);
    }
    for (const s of proof["absent"] as unknown[]) {
      if (typeof s !== "string") throw new CodedError("RECEIPT_INVALID_PROOF", "servedPageCheck absent must be strings: " + key);
    }
    if (proof["ok"] !== true) {
      throw new CodedError("RECEIPT_PROOF_FAILED", "served-page proof failed for " + key);
    }
  }
  const planKeySet: Set<string> = new Set(planKeys);
  for (const item of receiptItems as Array<Record<string, unknown>>) {
    const key: string = itemKey(item);
    if (!planKeySet.has(key)) throw new CodedError("RECEIPT_MISLISTED_RETURN", "receipt item not in plan: " + key);
  }
}

function approvedPlanItem(dataPath: string, field: string, entryId: string, fieldPath?: string): Record<string, unknown> {
  return {
    owner: "emdash",
    collection: "pages",
    entryId,
    rev: "rev-1",
    fieldPath: fieldPath ?? "blocks.key1." + field,
    oldValue: "old text",
    newValue: "new text",
    dataPath,
    field,
    sectionId: "intro",
    blockKey: "key1",
    kind: "data",
    route: "/",
    hasPendingDraft: false,
  };
}

function appliedReceiptItem(dataPath: string, field: string, entryId: string, fieldPath?: string): Record<string, unknown> {
  return {
    dataPath,
    field,
    fieldPath: fieldPath ?? "blocks.key1." + field,
    status: "applied",
    entryId,
    revAfterPublish: "rev-2",
    updatedAtOrRevisionId: "2026-01-01T00:00:00.000Z",
    servedPageCheck: { url: "http://127.0.0.1/", present: ["new text"], absent: ["old text"], cfCacheStatus: null, age: null, ok: true },
  };
}

function returnedReceiptItem(dataPath: string, field: string, reason: string, fieldPath?: string): Record<string, unknown> {
  return { dataPath, field, fieldPath: fieldPath ?? "blocks.key1." + field, status: "returned_for_review", reason, entryId: "entry-1" };
}

function expectPass(name: string, plan: unknown, receipt: unknown): void {
  try {
    verifyContentFixReceipt(plan, receipt);
  } catch (error: unknown) {
    const message: string = error instanceof Error ? error.message : String(error);
    throw new CodedError("SELF_TEST_FAILED", name + " should pass but failed: " + message);
  }
}

function expectFail(name: string, code: string, plan: unknown, receipt: unknown): void {
  try {
    verifyContentFixReceipt(plan, receipt);
  } catch (error: unknown) {
    if (error instanceof CodedError && error.code === code) return;
    const message: string = error instanceof Error ? error.message : String(error);
    throw new CodedError("SELF_TEST_FAILED", name + " should fail " + code + " but got: " + message);
  }
  throw new CodedError("SELF_TEST_FAILED", name + " should fail " + code + " but passed");
}

function runSelfTest(): void {
  const planPass: unknown = { items: [approvedPlanItem("src/data/pages/home.json", "heading", "entry-1"), approvedPlanItem("src/data/pages/about.json", "heading", "entry-2")] };
  const receiptPass: unknown = {
    items: [appliedReceiptItem("src/data/pages/home.json", "heading", "entry-1"), returnedReceiptItem("src/data/pages/about.json", "heading", "conflict")],
  };
  expectPass("pass-applied-plus-returned", planPass, receiptPass);

  const planCarry: unknown = {
    items: [
      { owner: "code", dataPath: "src/data/products/widget.json", field: "heading", newValue: "x", reason: "unmapped dataPath" },
      {
        owner: "emdash",
        status: "returned_for_review",
        reason: "pending_draft",
        collection: "pages",
        entryId: "entry-9",
        rev: "rev-9",
        fieldPath: "blocks.key9.heading",
        oldValue: "old",
        newValue: "new",
        dataPath: "src/data/pages/home.json",
        field: "heading",
      },
    ],
  };
  const receiptCarry: unknown = {
    items: [
      { dataPath: "src/data/products/widget.json", field: "heading", status: "returned_for_review", reason: "value_changed" },
      {
        dataPath: "src/data/pages/home.json",
        field: "heading",
        fieldPath: "blocks.key9.heading",
        status: "returned_for_review",
        reason: "pending_draft",
        entryId: "entry-9",
      },
    ],
  };
  expectPass("pass-plan-time-carry", planCarry, receiptCarry);

  const planOne: unknown = { items: [approvedPlanItem("src/data/pages/home.json", "heading", "entry-1")] };
  const published: Record<string, unknown> = appliedReceiptItem("src/data/pages/home.json", "heading", "entry-1");
  delete published["updatedAtOrRevisionId"];
  published["published_at"] = "2026-01-01T00:00:00.000Z";
  expectFail("fail-published-at", "RECEIPT_PUBLISHED_AT", planOne, { items: [published] });

  const noProof: Record<string, unknown> = appliedReceiptItem("src/data/pages/home.json", "heading", "entry-1");
  delete noProof["servedPageCheck"];
  expectFail("fail-missing-proof", "RECEIPT_MISSING_PROOF", planOne, { items: [noProof] });

  expectFail("fail-omitted-item", "RECEIPT_OMITTED_ITEM", planOne, { items: [] });

  expectFail(
    "fail-mislisted-return",
    "RECEIPT_MISLISTED_RETURN",
    planOne,
    { items: [returnedReceiptItem("src/data/pages/home.json", "heading", "oops")] },
  );

  const proofFailed: Record<string, unknown> = appliedReceiptItem("src/data/pages/home.json", "heading", "entry-1");
  (proofFailed["servedPageCheck"] as Record<string, unknown>)["ok"] = false;
  expectFail("fail-proof-failed", "RECEIPT_PROOF_FAILED", planOne, { items: [proofFailed] });

  const planTwoSection: unknown = {
    items: [
      approvedPlanItem("src/data/pages/home.json", "heading", "entry-1", "blocks.key-intro.heading"),
      approvedPlanItem("src/data/pages/home.json", "heading", "entry-1", "blocks.key-story.heading"),
    ],
  };
  const receiptTwoSection: unknown = {
    items: [
      appliedReceiptItem("src/data/pages/home.json", "heading", "entry-1", "blocks.key-intro.heading"),
      returnedReceiptItem("src/data/pages/home.json", "heading", "conflict", "blocks.key-story.heading"),
    ],
  };
  expectPass("pass-two-section-distinct-fieldpath", planTwoSection, receiptTwoSection);
  console.log("verify-content-fix-receipt self-test: ok");
}

interface CliArgs {
  plan: string;
  receipt: string;
  selfTest: boolean;
}

function parseCliArgs(argv: string[]): CliArgs {
  const args: CliArgs = { plan: "", receipt: "", selfTest: false };
  for (let i = 0; i < argv.length; i++) {
    const flag: string = argv[i] as string;
    if (flag === "--self-test") {
      args.selfTest = true;
      continue;
    }
    const next: string | undefined = argv[i + 1] as string | undefined;
    if ((flag === "--plan" || flag === "--receipt") && next !== undefined && !next.startsWith("--")) {
      if (flag === "--plan") args.plan = next;
      else args.receipt = next;
      i++;
    } else if (flag.startsWith("--plan=")) {
      args.plan = flag.slice("--plan=".length);
    } else if (flag.startsWith("--receipt=")) {
      args.receipt = flag.slice("--receipt=".length);
    } else {
      throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag));
    }
  }
  if (args.selfTest) return args;
  if (args.plan === "" || args.receipt === "") {
    throw new CodedError("USAGE", "required: --plan <plan.json> --receipt <receipt.json> or --self-test");
  }
  return args;
}

function readJsonFile(path: string, code: string): unknown {
  let raw: string;
  try {
    raw = readFileSync(path, "utf8");
  } catch {
    throw new CodedError("USAGE", "cannot read " + path);
  }
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw new CodedError(code, path + " is not JSON");
  }
}

function cliMain(): void {
  const args: CliArgs = parseCliArgs(process.argv.slice(2));
  if (args.selfTest) {
    runSelfTest();
    return;
  }
  const plan: unknown = readJsonFile(args.plan, "RECEIPT_PLAN_INVALID");
  const receipt: unknown = readJsonFile(args.receipt, "RECEIPT_INVALID");
  verifyContentFixReceipt(plan, receipt);
  console.log("receipt: ok");
}

if (import.meta.main) {
  try {
    cliMain();
  } catch (error: unknown) {
    if (error instanceof CodedError) {
      console.error(error.message);
      process.exit(error.code === "USAGE" ? 2 : 1);
    }
    console.error("RECEIPT_INVALID: " + (error instanceof Error ? error.message : String(error)));
    process.exit(1);
  }
}
