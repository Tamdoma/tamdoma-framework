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
const BATCH_SKILL = join(
  import.meta.dir,
  "../../test-rendered-satellite-batch/SKILL.md",
);

describe("photo relevance rule copies", () => {
  test("checkPhotoRuleSubroutines accepts the live subroutine copies", () => {
    expect(checkPhotoRuleSubroutines()).toEqual([]);
  });

  test("both subroutines carry the rule text and version verbatim", () => {
    for (const doc of [REVIEW_DOC, GATE_DOC]) {
      const text = readFileSync(doc, "utf8");
      expect(text, doc + " must carry the rule text verbatim").toContain(PHOTO_RELEVANCE_RULE_TEXT);
      expect(text, doc + " must carry the rule version").toContain(PHOTO_RELEVANCE_RULE_VERSION);
    }
  });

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

  // photo-rule-judges-anatomy criterion 1: the rule moves to 1.1.0 with the
  // anatomy and plausibility clause, and the example review JSON's verdict
  // version is held to the constant like the stated copies. photo-anatomy-crop
  // criterion 1: the rule moves to 1.2.0 requiring the crop view of each
  // visible hand, foot and face at its own pixels or larger. photo-wrong-use
  // criterion 1: the rule moves to 1.3.0 with the possibility clause stating
  // the whole class of wrong objects — a real object in a state, orientation,
  // fit or use it cannot have in the scene shown fails.
  test("the rule is version 1.3.0 and fails a real object in a use it cannot have in the scene shown", () => {
    expect(PHOTO_RELEVANCE_RULE_VERSION).toBe("1.3.0");
    expect(PHOTO_RELEVANCE_RULE_TEXT).toContain(
      "Visible anatomy (hands, feet, digits, limbs, faces) and visible objects (stairs, furniture, equipment) are physically possible, and every object is shown as it really works: a malformed, missing, extra or merged body part, an object that could not exist, or a real object in a state, orientation, fit or use it cannot have in the scene shown, fails, while a real, physically possible condition within the site's subject, such as a bunion, wound, deformity or amputation, is not a defect.",
    );
    expect(PHOTO_RELEVANCE_RULE_TEXT).toContain(
      "Before a pass, view each visible hand, foot and face in a crop of the image at its own pixels or larger",
    );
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

  test("the rendered review subroutine binds the verdict fields, judged inputs and fail mapping", () => {
    const doc = readFileSync(REVIEW_DOC, "utf8");
    for (const token of [
      "photos.json",
      "entry_index",
      "url_path",
      "asset_href",
      "rule_version",
      "shows",
      "built page",
      "alt",
      "photo`",
    ]) {
      expect(doc, "rendered-satellite-review.md must name " + token).toContain(token);
    }
  });

  test("the batch reviewer is allowed the assigned site's photo inputs read-only", () => {
    const doc = readFileSync(BATCH_SKILL, "utf8");
    for (const token of ["06-images/photos.json", "sitemap", "built pages", "assets"]) {
      expect(doc, "SKILL.md must name the allowed read " + token).toContain(token);
    }
    for (const forbidden of ["batch assignments", "assignment files"]) {
      expect(doc, "SKILL.md must keep the write restriction naming " + forbidden).toContain(forbidden);
    }
  });
});
