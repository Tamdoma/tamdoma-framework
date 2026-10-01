import { afterAll, beforeAll, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { setupContentFixture, type ContentFixture } from "./helpers/content-fixture";

process.env["TEST_EMDASH_FOOTER_LABEL"] = "U2 Flow Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.u2-flow.invalid";

const HERE: string = import.meta.dir;
const RUN_PLAN: string = path.join(HERE, "..", "scripts", "run-content-fix-plan.ts");
const RUN_APPLY: string = path.join(HERE, "..", "scripts", "run-content-fix-apply.ts");
const VERIFY: string = path.join(HERE, "..", "scripts", "verify-content-fix-receipt.ts");

const NEW_HEADING: string = "U2 Flow Heading Fixed 4d2c";
const OLD_HEADING: string = "Intro heading";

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
  if (scratchDir !== "") await rm(scratchDir, { recursive: true, force: true });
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
