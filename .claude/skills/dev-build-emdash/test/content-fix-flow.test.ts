import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { verifyContentFixReceipt } from "../scripts/verify-content-fix-receipt";
import { setupContentFixture, type ContentFixture } from "./helpers/content-fixture";

process.env["TEST_EMDASH_FOOTER_LABEL"] = "U2 Flow Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.u2-flow.invalid";

const HERE: string = import.meta.dir;
const RUN_PLAN: string = path.join(HERE, "..", "scripts", "run-content-fix-plan.ts");
const RUN_APPLY: string = path.join(HERE, "..", "scripts", "run-content-fix-apply.ts");
const VERIFY: string = path.join(HERE, "..", "scripts", "verify-content-fix-receipt.ts");

const NEW_HEADING: string = "U2 Flow Heading Fixed 4d2c";
const OLD_HEADING: string = "Intro heading";
const TWO_INTRO_NEW: string = "R1 TwoSection Intro Fixed 9f3a";
const TWO_STORY_NEW: string = "R1 TwoSection Story Fixed 9f3a";
const STUB_OLD: string = "Old Stub Heading R1";
const STUB_NEW: string = "New Stub Heading R1 failproof";

let fixture: ContentFixture;
let scratchDir: string = "";

beforeAll(async () => {
  delete process.env["EMDASH_TOKEN"];
  fixture = await setupContentFixture();
  scratchDir = await mkdtemp(path.join(os.tmpdir(), "u2-flow-"));
}, 600000);

afterAll(async () => {
  delete process.env["EMDASH_TOKEN"];
  if (fixture !== undefined) await fixture.stop();
  if (scratchDir !== "") detachRm(scratchDir);
});

interface RunResult {
  exitCode: number | null;
  out: string;
}

function run(script: string, args: string[], extraEnv?: Record<string, string>): RunResult {
  const proc = Bun.spawnSync([process.execPath, script, ...args], {
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env, ...(extraEnv ?? {}) },
  });
  return { exitCode: proc.exitCode, out: proc.stdout.toString() + "\n" + proc.stderr.toString() };
}

async function runAsync(script: string, args: string[], extraEnv?: Record<string, string>): Promise<RunResult> {
  const proc = Bun.spawn([process.execPath, script, ...args], {
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env, ...(extraEnv ?? {}) },
  });
  const [out, err, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { exitCode, out: out + "\n" + err };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

test("plan then apply CLIs fix one pages block text end to end", async () => {
  const fixesPath: string = path.join(scratchDir, "fixes.json");
  const planPath: string = path.join(scratchDir, "content-fix-plan.json");
  const receiptPath: string = path.join(scratchDir, "content-fix-receipt.json");
  const receipt2Path: string = path.join(scratchDir, "content-fix-receipt-2.json");
  await Bun.write(
    fixesPath,
    JSON.stringify({ fixes: [{ dataPath: "src/data/pages/home.json", sectionId: "intro", field: "heading", newValue: NEW_HEADING }] }),
  );

  const planRun: RunResult = run(
    RUN_PLAN,
    ["--site", fixture.origin, "--entry-map", fixture.entryMapPath, "--fixes", fixesPath, "--out", planPath],
    { EMDASH_TOKEN: fixture.token },
  );
  expect(planRun.exitCode).toBe(0);
  expect(planRun.out).not.toContain(fixture.token);
  const plan: unknown = JSON.parse(readFileSync(planPath, "utf8")) as unknown;
  if (!isRecord(plan) || !Array.isArray(plan["items"])) throw new Error("plan file has no items array");
  expect(plan["items"].length).toBe(1);
  const planned = plan["items"][0] as Record<string, unknown>;
  expect(planned["owner"]).toBe("emdash");
  expect(planned["collection"]).toBe("pages");
  expect(typeof planned["entryId"]).toBe("string");
  expect(typeof planned["rev"]).toBe("string");
  expect(planned["oldValue"]).toBe(OLD_HEADING);
  expect(planned["newValue"]).toBe(NEW_HEADING);

  const applyRun: RunResult = run(RUN_APPLY, ["--site", fixture.origin, "--plan", planPath, "--out", receiptPath], {
    EMDASH_TOKEN: fixture.token,
  });
  expect(applyRun.exitCode).toBe(0);
  expect(applyRun.out).not.toContain(fixture.token);
  const receipt: unknown = JSON.parse(readFileSync(receiptPath, "utf8")) as unknown;
  if (!isRecord(receipt) || !Array.isArray(receipt["items"])) throw new Error("receipt file has no items array");
  expect(receipt["items"].length).toBe(1);
  const receiptItem = receipt["items"][0] as Record<string, unknown>;
  expect(receiptItem["status"]).toBe("applied");
  expect(typeof receiptItem["entryId"]).toBe("string");
  expect((receiptItem["entryId"] as string).length).toBeGreaterThan(0);
  expect(typeof receiptItem["revAfterPublish"]).toBe("string");
  expect(typeof receiptItem["updatedAtOrRevisionId"]).toBe("string");
  expect((receiptItem["updatedAtOrRevisionId"] as string).length).toBeGreaterThan(0);
  expect(JSON.stringify(receipt)).not.toContain("published_at");
  expect(JSON.stringify(receipt)).not.toContain(fixture.token);
  if (!isRecord(receiptItem["servedPageCheck"])) throw new Error("receipt applied item has no servedPageCheck");
  const check = receiptItem["servedPageCheck"] as Record<string, unknown>;
  expect(typeof check["url"]).toBe("string");
  expect(check["url"]).toBe(fixture.origin + "/");
  expect(check["present"]).toEqual([NEW_HEADING]);
  expect(check["absent"]).toEqual([OLD_HEADING]);

  const verifyRun: RunResult = run(VERIFY, ["--plan", planPath, "--receipt", receiptPath]);
  expect(verifyRun.exitCode).toBe(0);
  expect(verifyRun.out).toContain("receipt: ok");

  const page: Response = await fetch(fixture.origin + "/");
  expect(page.status).toBe(200);
  const html: string = await page.text();
  expect(html).toContain(NEW_HEADING);
  expect(html).not.toContain(OLD_HEADING);

  const apply2Run: RunResult = run(RUN_APPLY, ["--site", fixture.origin, "--plan", planPath, "--out", receipt2Path], {
    EMDASH_TOKEN: fixture.token,
  });
  expect(apply2Run.exitCode).toBe(0);
  expect(apply2Run.out).not.toContain(fixture.token);
  const receipt2: unknown = JSON.parse(readFileSync(receipt2Path, "utf8")) as unknown;
  if (!isRecord(receipt2) || !Array.isArray(receipt2["items"])) throw new Error("second receipt has no items array");
  expect(receipt2["items"].length).toBe(1);
  const second = receipt2["items"][0] as Record<string, unknown>;
  expect(second["status"]).toBe("returned_for_review");
  expect(second["reason"]).toBe("conflict");
}, 600000);

test("failed served-page proof exits non-zero with ok:false receipt rejected by verifier", async () => {
  const entryId: string = "stub-entry-1";
  const blockKey: string = "key1";
  const stub = Bun.serve({
    port: 0,
    async fetch(req: Request): Promise<Response> {
      const url: URL = new URL(req.url);
      const pathname: string = url.pathname;
      const entryPath: string = "/_emdash/api/content/pages/" + entryId;
      if (pathname === entryPath && req.method === "GET") {
        return Response.json({ data: { item: { data: { blocks: [{ _key: blockKey, heading: STUB_OLD }] } }, _rev: "rev-1" } });
      }
      if (pathname === entryPath + "/compare" && req.method === "GET") {
        return Response.json({ data: { hasChanges: false } });
      }
      if (pathname === entryPath && req.method === "PUT") {
        return Response.json({ data: { _rev: "rev-2" } });
      }
      if (pathname === entryPath + "/publish" && req.method === "POST") {
        return Response.json({ data: { item: { updatedAt: "2026-01-01T00:00:00.000Z", liveRevisionId: "rev-live-1" }, _rev: "rev-3" } });
      }
      if (pathname === "/" && req.method === "GET") {
        return new Response("<html><body>" + STUB_OLD + "</body></html>", { headers: { "Content-Type": "text/html" } });
      }
      return new Response("not found", { status: 404 });
    },
  });
  try {
    const origin: string = "http://127.0.0.1:" + String(stub.port);
    const planPath: string = path.join(scratchDir, "stub-plan.json");
    const receiptPath: string = path.join(scratchDir, "stub-receipt.json");
    await Bun.write(
      planPath,
      JSON.stringify({
        items: [
          {
            owner: "emdash",
            collection: "pages",
            entryId,
            rev: "rev-1",
            fieldPath: "blocks." + blockKey + ".heading",
            oldValue: STUB_OLD,
            newValue: STUB_NEW,
            dataPath: "src/data/pages/home.json",
            field: "heading",
            sectionId: "intro",
            blockKey,
            kind: "data",
            route: "/",
            hasPendingDraft: false,
          },
        ],
      }),
    );
    const applyRun: RunResult = await runAsync(RUN_APPLY, ["--site", origin, "--plan", planPath, "--out", receiptPath], {
      EMDASH_TOKEN: "stub-token",
    });
    expect(applyRun.exitCode).not.toBe(0);
    expect(applyRun.out).toContain("FIX_APPLY_FAILED");
    expect(applyRun.out).toContain("src/data/pages/home.json|heading");
    const receipt: unknown = JSON.parse(readFileSync(receiptPath, "utf8")) as unknown;
    if (!isRecord(receipt) || !Array.isArray(receipt["items"])) throw new Error("stub receipt has no items array");
    expect(receipt["items"].length).toBe(1);
    const item = receipt["items"][0] as Record<string, unknown>;
    expect(item["status"]).toBe("applied");
    expect(item["fieldPath"]).toBe("blocks.key1.heading");
    if (!isRecord(item["servedPageCheck"])) throw new Error("stub receipt missing servedPageCheck");
    const check = item["servedPageCheck"] as Record<string, unknown>;
    expect(check["ok"]).toBe(false);
    expect(check["present"]).toEqual([STUB_NEW]);
    expect(check["absent"]).toEqual([STUB_OLD]);
    const verifyRun: RunResult = run(VERIFY, ["--plan", planPath, "--receipt", receiptPath]);
    expect(verifyRun.exitCode).not.toBe(0);
    expect(verifyRun.out).toContain("RECEIPT_PROOF_FAILED");
  } finally {
    stub.stop();
  }
}, 120000);

test("two-section same-field plan keeps distinct fieldPath identity", async () => {
  const fixesPath: string = path.join(scratchDir, "fixes-2section.json");
  const planPath: string = path.join(scratchDir, "content-fix-plan-2section.json");
  const receiptPath: string = path.join(scratchDir, "content-fix-receipt-2section.json");
  await Bun.write(
    fixesPath,
    JSON.stringify({
      fixes: [
        { dataPath: "src/data/pages/home.json", sectionId: "intro", field: "heading", newValue: TWO_INTRO_NEW },
        { dataPath: "src/data/pages/home.json", sectionId: "story", field: "heading", newValue: TWO_STORY_NEW },
      ],
    }),
  );
  const planRun: RunResult = run(
    RUN_PLAN,
    ["--site", fixture.origin, "--entry-map", fixture.entryMapPath, "--fixes", fixesPath, "--out", planPath],
    { EMDASH_TOKEN: fixture.token },
  );
  expect(planRun.exitCode).toBe(0);
  const plan: unknown = JSON.parse(readFileSync(planPath, "utf8")) as unknown;
  if (!isRecord(plan) || !Array.isArray(plan["items"])) throw new Error("2section plan has no items array");
  expect(plan["items"].length).toBe(2);
  const p0 = plan["items"][0] as Record<string, unknown>;
  const p1 = plan["items"][1] as Record<string, unknown>;
  expect(p0["owner"]).toBe("emdash");
  expect(p1["owner"]).toBe("emdash");
  expect(typeof p0["fieldPath"]).toBe("string");
  expect(typeof p1["fieldPath"]).toBe("string");
  expect(p0["fieldPath"]).not.toBe(p1["fieldPath"]);
  expect(p0["dataPath"]).toBe("src/data/pages/home.json");
  expect(p1["dataPath"]).toBe("src/data/pages/home.json");
  expect(p0["field"]).toBe("heading");
  expect(p1["field"]).toBe("heading");
  const applyRun: RunResult = run(RUN_APPLY, ["--site", fixture.origin, "--plan", planPath, "--out", receiptPath], {
    EMDASH_TOKEN: fixture.token,
  });
  expect(applyRun.exitCode).toBe(0);
  const receipt: unknown = JSON.parse(readFileSync(receiptPath, "utf8")) as unknown;
  if (!isRecord(receipt) || !Array.isArray(receipt["items"])) throw new Error("2section receipt has no items array");
  expect(receipt["items"].length).toBe(2);
  const r0 = receipt["items"][0] as Record<string, unknown>;
  const r1 = receipt["items"][1] as Record<string, unknown>;
  expect(typeof r0["fieldPath"]).toBe("string");
  expect(typeof r1["fieldPath"]).toBe("string");
  expect(r0["fieldPath"]).not.toBe(r1["fieldPath"]);
  expect(r0["fieldPath"]).toBe(p0["fieldPath"]);
  expect(r1["fieldPath"]).toBe(p1["fieldPath"]);
  expect(r0["status"]).toBe("applied");
  expect(r1["status"]).toBe("returned_for_review");
  expect(r1["reason"]).toBe("conflict");
  if (!isRecord(r0["servedPageCheck"])) throw new Error("2section applied item missing servedPageCheck");
  expect((r0["servedPageCheck"] as Record<string, unknown>)["ok"]).toBe(true);
  const verifyRun: RunResult = run(VERIFY, ["--plan", planPath, "--receipt", receiptPath]);
  expect(verifyRun.exitCode).toBe(0);
  expect(verifyRun.out).toContain("receipt: ok");
}, 600000);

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

function expectReceiptFailure(code: string, plan: unknown, receipt: unknown): void {
  try {
    verifyContentFixReceipt(plan, receipt);
  } catch (error: unknown) {
    if (!(error instanceof Error)) throw error;
    expect(error.constructor.name).toBe("CodedError");
    expect(error).toHaveProperty("code", code);
    return;
  }
  throw new Error("verifyContentFixReceipt should throw " + code + " but passed");
}

describe("verify-content-fix-receipt self-test", () => {
  test("pass-applied-plus-returned", () => {
    const plan: unknown = { items: [approvedPlanItem("src/data/pages/home.json", "heading", "entry-1"), approvedPlanItem("src/data/pages/about.json", "heading", "entry-2")] };
    const receipt: unknown = {
      items: [appliedReceiptItem("src/data/pages/home.json", "heading", "entry-1"), returnedReceiptItem("src/data/pages/about.json", "heading", "conflict")],
    };
    verifyContentFixReceipt(plan, receipt);
  });

  test("pass-plan-time-carry", () => {
    const plan: unknown = {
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
    const receipt: unknown = {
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
    verifyContentFixReceipt(plan, receipt);
  });

  test("fail-published-at", () => {
    const plan: unknown = { items: [approvedPlanItem("src/data/pages/home.json", "heading", "entry-1")] };
    const published: Record<string, unknown> = appliedReceiptItem("src/data/pages/home.json", "heading", "entry-1");
    delete published["updatedAtOrRevisionId"];
    published["published_at"] = "2026-01-01T00:00:00.000Z";
    expectReceiptFailure("RECEIPT_PUBLISHED_AT", plan, { items: [published] });
  });

  test("fail-missing-proof", () => {
    const plan: unknown = { items: [approvedPlanItem("src/data/pages/home.json", "heading", "entry-1")] };
    const noProof: Record<string, unknown> = appliedReceiptItem("src/data/pages/home.json", "heading", "entry-1");
    delete noProof["servedPageCheck"];
    expectReceiptFailure("RECEIPT_MISSING_PROOF", plan, { items: [noProof] });
  });

  test("fail-omitted-item", () => {
    const plan: unknown = { items: [approvedPlanItem("src/data/pages/home.json", "heading", "entry-1")] };
    expectReceiptFailure("RECEIPT_OMITTED_ITEM", plan, { items: [] });
  });

  test("fail-mislisted-return", () => {
    const plan: unknown = { items: [approvedPlanItem("src/data/pages/home.json", "heading", "entry-1")] };
    expectReceiptFailure(
      "RECEIPT_MISLISTED_RETURN",
      plan,
      { items: [returnedReceiptItem("src/data/pages/home.json", "heading", "oops")] },
    );
  });

  test("fail-proof-failed", () => {
    const plan: unknown = { items: [approvedPlanItem("src/data/pages/home.json", "heading", "entry-1")] };
    const proofFailed: Record<string, unknown> = appliedReceiptItem("src/data/pages/home.json", "heading", "entry-1");
    (proofFailed["servedPageCheck"] as Record<string, unknown>)["ok"] = false;
    expectReceiptFailure("RECEIPT_PROOF_FAILED", plan, { items: [proofFailed] });
  });

  test("pass-two-section-distinct-fieldpath", () => {
    const plan: unknown = {
      items: [
        approvedPlanItem("src/data/pages/home.json", "heading", "entry-1", "blocks.key-intro.heading"),
        approvedPlanItem("src/data/pages/home.json", "heading", "entry-1", "blocks.key-story.heading"),
      ],
    };
    const receipt: unknown = {
      items: [
        appliedReceiptItem("src/data/pages/home.json", "heading", "entry-1", "blocks.key-intro.heading"),
        returnedReceiptItem("src/data/pages/home.json", "heading", "conflict", "blocks.key-story.heading"),
      ],
    };
    verifyContentFixReceipt(plan, receipt);
  });
});
