import { afterAll, expect, test } from "bun:test";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  LandingCensusError,
  readLandingCensus,
} from "./landing-census";

const REAL_DELIVERABLE = join(
  import.meta.dir,
  "../../../hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review",
);

const scratch: string[] = [];

const copyDeliverableMinus = (remove: string): string => {
  const dir = mkdtempSync(join(tmpdir(), "landing-census-"));
  scratch.push(dir);
  cpSync(REAL_DELIVERABLE, dir, { recursive: true });
  rmSync(join(dir, remove), { recursive: true, force: true });
  return dir;
};

afterAll(() => {
  for (const dir of scratch) {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("happy deliverable returns base page, legal pages and ordered sections", () => {
  const census = readLandingCensus(REAL_DELIVERABLE);
  expect(census.basePage).toBe("landing-page.md");
  expect(census.legalPages).toEqual([
    { file: "disclaimer.md", membership: "SECONDARY" },
    { file: "privacy-policy.md", membership: "SECONDARY" },
  ]);
  expect(census.variantPages).toEqual([]);
  expect(census.sections).toEqual([
    "Hero (page title",
    "Problem",
    "Solution",
    "Benefits",
    "Mechanism",
    "Proof",
    "Form (CTA)",
    "FAQ (objections)",
    "Final CTA",
  ]);
});

// Synthetic: real recorded deliverable minus one required file per case.
test.each([
  "landing-page.md",
  "disclaimer.md",
  "privacy-policy.md",
  join("prep", "section-sequence.md"),
])("missing %s fails naming the file", (missing) => {
  const dir = copyDeliverableMinus(missing);
  let error: unknown;
  try {
    readLandingCensus(dir);
  } catch (caught) {
    error = caught;
  }
  expect(error).toBeInstanceOf(LandingCensusError);
  expect((error as LandingCensusError).code).toBe("MISSING_LANDING_FILE");
  expect((error as LandingCensusError).file).toBe(missing.replace(/\\/g, "/"));
  expect((error as Error).message).toContain(missing.replace(/\\/g, "/"));
});

test("empty section sequence fails naming prep/section-sequence.md", () => {
  const dir = mkdtempSync(join(tmpdir(), "landing-census-"));
  scratch.push(dir);
  cpSync(REAL_DELIVERABLE, dir, { recursive: true });
  writeFileSync(join(dir, "prep", "section-sequence.md"), "# Section Sequence\n\nNo entries.\n");
  let error: unknown;
  try {
    readLandingCensus(dir);
  } catch (caught) {
    error = caught;
  }
  expect(error).toBeInstanceOf(LandingCensusError);
  expect((error as LandingCensusError).code).toBe("EMPTY_SECTION_SEQUENCE");
  expect((error as Error).message).toContain("prep/section-sequence.md");
});
