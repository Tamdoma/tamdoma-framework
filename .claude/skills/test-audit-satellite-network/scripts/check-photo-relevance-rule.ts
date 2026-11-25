#!/usr/bin/env bun
// photo-relevance-review D6: the placement lane (photo-gate.md) and the
// rendered review (rendered-satellite-review.md) each state the relevance
// rule verbatim from the code definition in satellite-review-records.ts.
// --check-subroutines refuses a drifted copy: one failure line per file
// missing the rule text or its version.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  PHOTO_RELEVANCE_RULE_TEXT,
  PHOTO_RELEVANCE_RULE_VERSION,
} from "../../_shared/libraries/satellite-review-records";

type PhotoRuleDoc = "rendered-satellite-review.md" | "photo-gate.md";

const DEFAULT_PATHS: Record<PhotoRuleDoc, string> = {
  "rendered-satellite-review.md": join(
    import.meta.dir,
    "../../test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md",
  ),
  "photo-gate.md": join(
    import.meta.dir,
    "../../dev-render-satellite/subroutines/phases/photo-gate.md",
  ),
};

function usage(): never {
  process.stderr.write(
    "usage: check-photo-relevance-rule.ts --check-subroutines\n",
  );
  process.exit(2);
}

function fail(name: string, detail: string): string {
  return `FAIL ${name}: ${detail}`;
}

// The copy is one statement: the rule text and its version sit in the same
// paragraph. Every semver token in that paragraph must equal the rule
// version — a drifted copy carrying "0.0.0" beside the text is refused even
// when the correct version string survives elsewhere in the file.
const SEMVER = /\d+\.\d+\.\d+/g;

// The rendered review states an example review JSON; its photo verdicts
// teach the reviewer which rule_version to write, so each must equal the
// rule version. The example is the fenced json block holding "photos".
const JSON_FENCE = /```json\n([\s\S]*?)\n```/g;

interface ExampleReview {
  photos: { rule_version: string }[];
}

function examplePhotoVersionFailures(name: string, file: string, content: string): string[] {
  const block = [...content.matchAll(JSON_FENCE)]
    .map((match) => match[1] as string)
    .find((body) => body.includes('"photos"'));
  if (block === undefined) {
    return [fail(name, `${file}: no example review JSON block holding "photos"`)];
  }
  const versions = (JSON.parse(block) as ExampleReview).photos.map(
    (verdict) => verdict.rule_version,
  );
  if (
    versions.length === 0 ||
    versions.some((version) => version !== PHOTO_RELEVANCE_RULE_VERSION)
  ) {
    return [
      fail(
        name,
        `${file}: example photo verdicts must carry rule_version ${PHOTO_RELEVANCE_RULE_VERSION}, found ${versions.join(", ") || "none"}`,
      ),
    ];
  }
  return [];
}

export function checkPhotoRuleSubroutines(
  paths: Record<PhotoRuleDoc, string> = DEFAULT_PATHS,
): string[] {
  const failures: string[] = [];
  for (const doc of Object.keys(DEFAULT_PATHS) as PhotoRuleDoc[]) {
    const name = doc.replace(/\.md$/, "");
    const content = readFileSync(paths[doc], "utf8");
    const ruleIndex = content.indexOf(PHOTO_RELEVANCE_RULE_TEXT);
    if (ruleIndex === -1) {
      failures.push(
        fail(name, `${paths[doc]}: missing PHOTO_RELEVANCE_RULE_TEXT verbatim`),
      );
      continue;
    }
    const paragraphStart = content.lastIndexOf("\n\n", ruleIndex);
    const paragraphEnd = content.indexOf(
      "\n\n",
      ruleIndex + PHOTO_RELEVANCE_RULE_TEXT.length,
    );
    const paragraph = content.slice(
      paragraphStart === -1 ? 0 : paragraphStart + 2,
      paragraphEnd === -1 ? content.length : paragraphEnd,
    );
    const versions = paragraph.match(SEMVER) ?? [];
    if (
      versions.length === 0 ||
      versions.some((version) => version !== PHOTO_RELEVANCE_RULE_VERSION)
    ) {
      failures.push(
        fail(
          name,
          `${paths[doc]}: rule paragraph must state PHOTO_RELEVANCE_RULE_VERSION ${PHOTO_RELEVANCE_RULE_VERSION} and no other version, found ${versions.join(", ") || "none"}`,
        ),
      );
    }
    if (doc === "rendered-satellite-review.md") {
      failures.push(...examplePhotoVersionFailures(name, paths[doc], content));
    }
  }
  return failures;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--check-subroutines") {
    const failures = checkPhotoRuleSubroutines();
    if (failures.length > 0) {
      for (const line of failures) process.stderr.write(line + "\n");
      process.exit(1);
    }
    for (const doc of Object.keys(DEFAULT_PATHS)) {
      process.stdout.write(`OK ${doc.replace(/\.md$/, "")}\n`);
    }
    process.exit(0);
  }
  usage();
}
