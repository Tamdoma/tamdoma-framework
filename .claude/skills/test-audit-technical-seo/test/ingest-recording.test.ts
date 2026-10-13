import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Pre-spine agent-stage proof (standing design): a leaf that changes
// spider-findings-ingest's instructions runs one real claude -p session of
// that stage through a consumer of this lane's committed tree and commits
// the session record plus stage outputs. The capture script is
// scripts/capture-page-inventory-ingest.ts; the recording lands at
// kit/fixtures/recordings/technical-page-inventory/.

const RECORDING = join(import.meta.dir, "..", "kit", "fixtures", "recordings", "technical-page-inventory");

const readJson = (path: string): Record<string, unknown> =>
  JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;

const sessionPath = join(RECORDING, "01-ingest", "session.json");
const findingsPath = join(RECORDING, "01-ingest", "output", "findings.json");
const metaPath = join(RECORDING, "meta.json");

describe("recorded ingest session (replay)", () => {
  test("the recording is committed and names its provenance", () => {
    expect(
      existsSync(metaPath),
      "MISSING_PREREQ(technical-page-inventory recording): kit/fixtures/recordings/technical-page-inventory/meta.json absent. Capture with: bun .claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts",
    ).toBe(true);
    const meta = readJson(metaPath);
    expect(meta.capture_command).toBe("bun .claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts");
    expect(typeof meta.source_revision).toBe("string");
    expect(typeof meta.recorded_at).toBe("string");
  });

  test("the session dispatched exactly one test-audit-technical-seo call", () => {
    expect(existsSync(sessionPath), "MISSING_PREREQ: recordings/technical-page-inventory/01-ingest/session.json absent; run the capture script").toBe(true);
    const session = readJson(sessionPath);
    const dispatches = session.dispatches as { skill: string }[];
    expect(dispatches.length).toBe(1);
    expect(dispatches[0].skill).toBe("test-audit-technical-seo");
  });

  test("the stage's findings.json carries page_inventory from the recorded scrubbed crawl", () => {
    expect(existsSync(findingsPath), "MISSING_PREREQ: recordings/technical-page-inventory/01-ingest/output/findings.json absent; run the capture script").toBe(true);
    const findings = readJson(findingsPath) as {
      findings: { category?: string; handler?: string }[];
      page_inventory?: { manifest_status: string; source_file: string; pages: { address: string }[] };
    };
    expect(Array.isArray(findings.findings)).toBe(true);
    const inventory = findings.page_inventory;
    expect(inventory, "recorded stage output lacks root page_inventory").toBeDefined();
    expect(inventory?.manifest_status).toBe("complete");
    expect(inventory?.source_file).toBe("internal_all.csv");
    expect(inventory?.pages.length).toBe(425);
    expect(inventory?.pages[0].address.startsWith("https://page-inventory.ref.test/")).toBe(true);
  });
});
