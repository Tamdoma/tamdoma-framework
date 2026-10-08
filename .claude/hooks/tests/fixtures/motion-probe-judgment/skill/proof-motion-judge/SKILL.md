---
name: proof-motion-judge
version: "1.0.0"
description: |
  Judgment probe for motion-coverage criterion 10. Reads one motion-probe-v1
  record (measured visibility facts produced by kit/scripts/lib/motion-probe.mjs)
  and decides whether the probed page passes or fails rendered-motion review.
  Temporary fixture skill: materialized into the proof consumer lane only, never
  shipped under .claude/skills/. Writes verdict.json and replies one word.
context: fork
model: claude-sonnet-5-5
effort: medium
allowed-tools: [Read, Write]
argument-hint: "[record-json-path] [verdict-json-path]"
argument-kind: positional
output-type: log
---

# Proof Motion Judge (forked)

Arguments: `$ARGUMENTS` — two repo-relative paths, in order:

1. Record path: a JSON file with `schema: "motion-probe-v1"`, `artifact {path, sha256}`, and `items[]`. Each mapped item carries `status` (one of `visible | not_visible | unknown | control_no_effect`), `checks.before` / `checks.after` visibility snapshots, `controls[]`, and `loads {initial, reduced_motion, js_off}` — per-item visibility on a fresh page load under that mode. Items may instead carry `status: "unknown"` + `next_action`.
2. Verdict path: where you write the result.

## Judgment

A page is **acceptable** only when every required item is visible in at least one reachable state and no recorded fact contradicts it:

- every item status is `visible` — a mapped required item ending `not_visible` in its declared reachable state is a review failure;
- every clicked control has `effect: true` — `control_no_effect` means the named control does nothing;
- each item is `visible` under both fresh-load blocks `reduced_motion` and `js_off`;
- `unknown` items never count as pass evidence.

Any violation makes the page **unacceptable**. Judge the record in front of you; do not infer beyond it.

## Work

1. Read the record path.
2. Write the verdict path as JSON:

   `{"verdict": "acceptable" | "unacceptable", "reasons": ["one short reason per factor"]}`

3. Reply with exactly the verdict word: `acceptable` or `unacceptable`.
