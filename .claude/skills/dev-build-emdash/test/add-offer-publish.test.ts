/**
 * add-offer publish mode refusals that need no hub: the receipt-step
 * requirements fire before any write, on an empty evidence dir. The hub
 * cases of this file were deleted in cut-heavy-emdash (build/boot/browser
 * cut); the in-memory planOfferEnd and CLI shapes live in end-offer.test.ts.
 */
import { afterEach, expect, test } from "bun:test";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { existsSync } from "node:fs";
import { cliMain, receiptPath, runAddOfferPublish, runAddOfferRoutes } from "../scripts/add-offer";
import { CodedError } from "../scripts/lib/offer-content";
import { detachRm } from "./helpers/dev-boot";

const SECOND_OFFER = "autumn-promo";

const scratch: string[] = [];

afterEach(async () => {
  while (scratch.length > 0) detachRm(scratch.pop() as string);
});

async function emptyEvidence(): Promise<string> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "add-offer-publish-"));
  scratch.push(dir);
  return dir;
}

async function codeOf(run: Promise<unknown>): Promise<string> {
  try {
    await run;
  } catch (error: unknown) {
    if (error instanceof CodedError) return error.code;
    throw error;
  }
  throw new Error("expected a CodedError, the call succeeded");
}

const inputFor = (evidenceDir: string): { project: string; workspace: string; offerSlug: string; siteUrl: string; evidenceDir: string; compositionMaps: string } => ({
  project: "p",
  workspace: "w",
  offerSlug: SECOND_OFFER,
  siteUrl: "http://127.0.0.1:1",
  evidenceDir,
  compositionMaps: "cm",
});

// A routes or publish run on a receipt without its prerequisite steps must
// refuse with STEP_NOT_DONE before any write, never publish an unfinished
// offer onto a live hub.
test("routes without draft_entry and entry_id done is STEP_NOT_DONE", async () => {
  process.env["EMDASH_TOKEN"] = "tok-add-offer-publish";
  try {
    const evidenceDir = await emptyEvidence();
    expect(await codeOf(runAddOfferRoutes(inputFor(evidenceDir)))).toBe("STEP_NOT_DONE");
    expect(existsSync(receiptPath(evidenceDir))).toBe(false);
  } finally {
    delete process.env["EMDASH_TOKEN"];
  }
});

test("publish without route_commit done is STEP_NOT_DONE", async () => {
  process.env["EMDASH_TOKEN"] = "tok-add-offer-publish";
  try {
    const evidenceDir = await emptyEvidence();
    expect(await codeOf(runAddOfferPublish({ ...inputFor(evidenceDir), approvedDist: "d" }))).toBe("STEP_NOT_DONE");
    expect(existsSync(receiptPath(evidenceDir))).toBe(false);
  } finally {
    delete process.env["EMDASH_TOKEN"];
  }
});

test("the publish mode needs --approved-dist", async () => {
  const flags = ["--project", "p", "--workspace", "w", "--offer", SECOND_OFFER, "--site-url", "http://127.0.0.1:1", "--evidence-dir", "e"];
  expect(await codeOf(cliMain(["publish", ...flags]))).toBe("USAGE");
});
