---
name: proof-motion-judge
version: "2.0.0"
description: |
  Judgment probe for motion-coverage criterion 10. Runs the product motion
  probe over a real fixture page, then judges the generated motion-probe-v1
  record under the shipped rendered-variant-review instructions. Temporary
  fixture skill: materialized into the proof consumer lane only, never
  shipped under .claude/skills/. Writes verdict.json and replies one word.
context: fork
model: claude-sonnet-5-5
effort: medium
allowed-tools: [Read, Bash, Write]
argument-hint: "[page-path] [map-path] [record-path] [verdict-path]"
argument-kind: positional
output-type: log
---

# Proof Motion Judge (forked)

Arguments: `$ARGUMENTS` — four consumer-relative paths, in order:

1. Page path: the real HTML page under judgment.
2. Map path: its committed `motion-probe-map-v1` probe map.
3. Record path: where you write the generated `motion-probe-v1` record.
4. Verdict path: where you write the result.

## Law

The shipped production instructions are the only judgment rules. Read `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` first: Step 1.5 defines what the probe record means, and the Step 2 P1 bullets decide the verdict:

- a mapped item that must be visible in its reachable state but records `not_visible` fails;
- `control_no_effect` on a required control fails;
- `unknown` items are judged, never silently passed.

Judge the record in front of you; do not infer beyond it.

## Work

1. Read the shipped review instructions above.
2. Run the product probe (from the consumer root, serving the page's own directory):
   `bun .claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs --serve <page-dir> --map <map-path> --url-path <page-file> --out <record-path>`
   A non-zero exit is a failed probe, not a verdict: stop and report the stderr.
3. Read the generated record. Verify binding: `sha256sum <page-path>` must equal `record.artifact.sha256`, and `record.artifact.path` must equal the page file name. On any mismatch, write `{"verdict": "unacceptable", "reasons": ["probe binding mismatch: <what differs>"]}` and reply `unacceptable`.
4. Judge every mapped item under the P1 bullets and write the verdict path as JSON:
   `{"verdict": "acceptable" | "unacceptable", "reasons": ["<item>: <P1 bullet outcome>"]}`
5. Reply with exactly the verdict word: `acceptable` or `unacceptable`.
