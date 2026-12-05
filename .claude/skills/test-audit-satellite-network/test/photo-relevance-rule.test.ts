import { describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  PHOTO_RELEVANCE_RULE_TEXT,
  PHOTO_RELEVANCE_RULE_VERSION,
} from "../../_shared/libraries/satellite-review-records";
import { checkPhotoRuleSubroutines } from "../scripts/check-photo-relevance-rule";

// photo-relevance-review (brief criterion 5): the placement lane and the
// rendered review state the relevance rule and its version verbatim from the
// single code definition, and the check refuses a drifted copy.
// Red at planning: the rule constants, the check script and the subroutine
// text do not exist yet.

const REVIEW_DOC = join(
  import.meta.dir,
  "../../test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md",
);
const GATE_DOC = join(
  import.meta.dir,
  "../../dev-render-satellite/subroutines/phases/photo-gate.md",
);
describe("photo relevance rule copies", () => {
  test("a drifted rule copy is refused", () => {
    const dir = mkdtempSync(join(tmpdir(), "photo-rule-"));
    try {
      for (const [name, source] of [["rendered-satellite-review.md", REVIEW_DOC], ["photo-gate.md", GATE_DOC]] as const) {
        const drifted = readFileSync(source, "utf8").replace(
          PHOTO_RELEVANCE_RULE_TEXT,
          "a photo is fine when it looks nice",
        );
        writeFileSync(join(dir, name), drifted);
      }
      const failures = checkPhotoRuleSubroutines({
        "rendered-satellite-review.md": join(dir, "rendered-satellite-review.md"),
        "photo-gate.md": join(dir, "photo-gate.md"),
      });
      expect(failures.length).toBeGreaterThan(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("a drifted rule version is refused", () => {
    const dir = mkdtempSync(join(tmpdir(), "photo-rule-version-"));
    try {
      for (const [name, source] of [["rendered-satellite-review.md", REVIEW_DOC], ["photo-gate.md", GATE_DOC]] as const) {
        // The paragraph states "version `<rule version>`"; the frontmatter
        // version of either doc can equal the rule version, so drift the
        // paragraph's statement rather than the first match in the file.
        const original = readFileSync(source, "utf8");
        const drifted = original.replace(
          "version `" + PHOTO_RELEVANCE_RULE_VERSION + "`",
          "version `0.0.0`",
        );
        expect(drifted, name + " states the rule version in its paragraph").not.toBe(original);
        writeFileSync(join(dir, name), drifted);
      }
      const failures = checkPhotoRuleSubroutines({
        "rendered-satellite-review.md": join(dir, "rendered-satellite-review.md"),
        "photo-gate.md": join(dir, "photo-gate.md"),
      });
      expect(failures.length).toBeGreaterThan(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("an example rule_version that differs from the constant is refused", () => {
    const dir = mkdtempSync(join(tmpdir(), "photo-rule-example-"));
    try {
      const original = readFileSync(REVIEW_DOC, "utf8");
      const drifted = original.replace(
        '"rule_version": "' + PHOTO_RELEVANCE_RULE_VERSION + '"',
        '"rule_version": "0.0.0"',
      );
      expect(drifted, "the example review JSON carries a rule_version to drift").not.toBe(original);
      writeFileSync(join(dir, "rendered-satellite-review.md"), drifted);
      writeFileSync(join(dir, "photo-gate.md"), readFileSync(GATE_DOC, "utf8"));
      const failures = checkPhotoRuleSubroutines({
        "rendered-satellite-review.md": join(dir, "rendered-satellite-review.md"),
        "photo-gate.md": join(dir, "photo-gate.md"),
      });
      expect(failures.length).toBeGreaterThan(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

});
