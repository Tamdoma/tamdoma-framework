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
const G2B_RECORDING = join(import.meta.dir, "..", "kit", "fixtures", "recordings", "modernmedicalfl-g2b-full");
const G2B_INPUT = join(import.meta.dir, "..", "kit", "fixtures", "modernmedicalfl-g2b-full");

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

// export-ingest criterion 2/3/5: one real claude -p ingest-stage session on the
// complete 24.3 G2b bundle (run 2026-10-18T11-03-29Z-d91f1b47), committed
// beside the page-inventory recording. Asserts the new handler coverage: the
// five security missing-header filters, image dimensions without alt-text
// conclusions, quoted rel columns, and near-duplicate unavailability notes.
describe("recorded ingest session on the full-tier G2b bundle (replay)", () => {
  const sessionPath = join(G2B_RECORDING, "01-ingest", "session.json");
  const findingsPath = join(G2B_RECORDING, "01-ingest", "output", "findings.json");
  const metaPath = join(G2B_RECORDING, "meta.json");

  test("the G2b recording is committed and names its provenance", () => {
    expect(
      existsSync(metaPath),
      "MISSING_PREREQ(modernmedicalfl-g2b-full recording): run bun .claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts --manifest <fixture manifest> --dest <recordings dir>",
    ).toBe(true);
    const meta = readJson(metaPath) as { capture_command?: string; case?: string; source_revision?: string; recorded_at?: string };
    expect(meta.capture_command).toContain("--manifest");
    expect(meta.capture_command).toContain("--dest");
    expect(meta.case).toBe("modernmedicalfl-g2b-full");
    expect(typeof meta.source_revision).toBe("string");
    expect(typeof meta.recorded_at).toBe("string");
  });

  test("the session dispatched exactly one test-audit-technical-seo call", () => {
    expect(existsSync(sessionPath), "MISSING_PREREQ: G2b session.json absent; run the capture driver").toBe(true);
    const session = readJson(sessionPath);
    const dispatches = session.dispatches as { skill: string }[];
    expect(dispatches.length).toBe(1);
    expect(dispatches[0].skill).toBe("test-audit-technical-seo");
  });

  test("ingest completed: findings.json exists and is a successful pack", () => {
    expect(existsSync(findingsPath), "MISSING_PREREQ: G2b findings.json absent; the preflight stop must not have fired").toBe(true);
    const findings = readJson(findingsPath) as { findings?: unknown[] };
    expect(Array.isArray(findings.findings)).toBe(true);
  });

  test("security-header findings: one per missing-CSP row, none from header-only files", () => {
    const findings = readJson(findingsPath) as {
      findings: { category?: string; source_file?: string; evidence?: unknown }[];
    };
    const security = (findings.findings ?? []).filter((f) => f.category === "security-header");
    const cspRows = 152; // security_missing_contentsecuritypolicy_header.csv data rows in the G2b run
    const csp = security.filter((f) => f.source_file === "security_missing_contentsecuritypolicy_header.csv");
    expect(csp.length, "one security-header finding per missing-CSP address").toBe(cspRows);
    for (const f of csp) {
      expect(JSON.stringify(f.evidence)).toContain("Missing Content-Security-Policy");
    }
    for (const headerOnly of [
      "security_missing_hsts_header.csv",
      "security_missing_xcontenttypeoptions_header.csv",
      "security_missing_xframeoptions_header.csv",
      "security_missing_secure_referrerpolicy_header.csv",
    ]) {
      const hits = security.filter((f) => f.source_file === headerOnly);
      expect(hits.length, `header-only ${headerOnly} is zero matches, not findings`).toBe(0);
    }
    const gaps = (findings.findings ?? []).filter(
      (f) => f.category === "data_not_available" && String(f.source_file ?? "").startsWith("security_missing_"),
    );
    expect(gaps.length).toBe(0);
  });

  test("images_all drives image-asset findings with Dimensions and no alt-text conclusions", () => {
    const findings = readJson(findingsPath) as {
      findings: { category?: string; source_file?: string; evidence?: unknown }[];
    };
    const all = findings.findings ?? [];
    const fromImagesAll = all.filter((f) => f.source_file === "images_all.csv");
    const asset = fromImagesAll.filter((f) => f.category === "image-asset");
    expect(asset.length, "images_all.csv should yield image-asset facts").toBeGreaterThan(0);
    expect(asset.some((f) => JSON.stringify(f.evidence).includes("Dimensions"))).toBe(true);
    const alt = fromImagesAll.filter((f) => f.category === "image-alt");
    expect(alt.length, "alt-text conclusions stay with images_missing_alt_text.csv").toBe(0);
  });

  test("pagination uses the quoted rel columns; near-duplicate cells are unavailable, not defects", () => {
    const findings = readJson(findingsPath) as {
      findings: { category?: string; evidence?: unknown; handler?: string }[];
    };
    const all = findings.findings ?? [];
    const pagination = all.filter((f) => f.category === "pagination");
    const json = JSON.stringify(all);
    expect(json.includes('rel="next" 1') || json.includes("rel=\\\"next\\\" 1"), "pagination evidence should name the quoted rel columns").toBe(true);
    expect(pagination.length).toBeGreaterThanOrEqual(0);
    const nearDupeDefects = all.filter(
      (f) => f.category === "content-quality" && JSON.stringify(f.evidence ?? {}).toLowerCase().includes("near duplicat") && JSON.stringify(f.evidence ?? {}).match(/\b0\b/) !== null && !JSON.stringify(f.evidence ?? {}).toLowerCase().includes("unavailable"),
    );
    expect(
      nearDupeDefects.length,
      "empty No. Near Duplicates cells are unavailable measurements, not zero-defect counts",
    ).toBe(0);
  });

  test("no data_not_available names the full-tier promised handlers", () => {
    const findings = readJson(findingsPath) as {
      findings: { category?: string; handler?: string }[];
    };
    const gaps = (findings.findings ?? []).filter((f) => f.category === "data_not_available");
    const promised = ["images-all", "content", "pagination", "javascript", "security-missing-header"];
    const bad = gaps.filter((g) => promised.includes(String(g.handler)));
    expect(bad).toEqual([]);
  });
});
