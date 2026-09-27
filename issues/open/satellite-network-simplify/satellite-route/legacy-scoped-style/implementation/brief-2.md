# Brief 2: anonymizer residual check fails on data-astro

## 1. Goal

Plan D2/D3: `verify-post-anonymization.ts` reports `astro_references_absent: false` when any HTML, CSS, JS or SVG file in dist contains `data-astro`, the pipeline halts on it as it does for `_astro/`, and the halt context names the marker. Covers C2 and the unit half of C6 (the full negative path is proven by brief 4's runner).

## 2. Numbered acceptance criteria

1. Given a dist dir containing `data-astro-cid-x` in any one of an HTML, CSS, JS or SVG file, `verifyPostAnonymization` throws with `errorCode VERIFY_FAILED` and an error context naming `data-astro` and the relative file path. Fail-first: demonstrate the current code passing such a dist (red), then failing after the fix (green).
2. A dist containing `_astro/` still fails exactly as before (no behavior change for the old marker).
3. A clean dist still verifies (existing checks unaffected).
4. No new check key: the key stays `astro_references_absent`; no schema file changes.

## 3. Read-first list

- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` (the `residualAstroReferences` function and the `checks`/`contexts` maps in `verifyPostAnonymization`)
- `.claude/skills/dev-anonymize-dom/libraries/halt.ts` (`haltPipelineFailed(reason, context)` throws `AnonymizerHaltError` with `errorCode VERIFY_FAILED`, `failedPass "validation"`, context `{ reason, ...context }`)
- `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts` (temp-dir pattern under `.temp/dev-anonymize-dom-tests/`, gitignored scratch)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the existing `stylesheetsResolvable`/`svgRootPreserved` shape that returns `{ passed, context }` and feeds the `contexts` map.

## 4. Change list and needed interfaces

- Edit exactly one file: `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts`.
- Change `residualAstroReferences(distPath, pages)` to check each scanned file's content for both `_astro/` and `data-astro`, and return the first match as `{ found: boolean; marker: string; path: string }` (empty strings when not found) instead of a boolean. Same file set as today: HTML page sources plus `listFiles(distPath, [])` filtered by `/\.(svg|css|js)$/`.
- In `verifyPostAnonymization`, keep `astro_references_absent: !match.found` and add an `astro_references_absent` entry to the halt `contexts` map with `{ detail: "<marker> in <relative path>" }` so criterion 1's context names the marker.
- Callers: `runPipelineFromParts` in `run-pipeline.ts` calls `verifyPostAnonymization` and lets the halt propagate (it emits `anonymizer-failure.json` and renames dist to `dist.failed.*`). No caller change needed.

## 5. Do-not, reasons and exceptions

- Do not add a new check key or touch any `schemas/*.json`: the plan fixes the key name and a new key would break report consumers. Exception: none.
- Do not touch `strip-generator-fingerprints.ts` or any other pass: this unit is the verifier only. Exception: none.
- Do not change behavior for `_astro/` or any other check: the fix is additive. Exception: none.
- Do not leave scratch files behind: red/green demo dirs live under `.temp/` (gitignored) and are removed after the run. Exception: none.
- Do not change scope or interfaces: return a mismatch with evidence to the plan author instead. Exception: a revised brief from B authorizing that change.
- Restated: same key and schemas because consumers; verifier only because scope; additive because no regressions; scratch removed because clean tree; mismatches go back to B unless B revises the brief.

## 6. Ordered steps

1. If `node_modules` is absent in the worktree root, run `bun install` once.
2. Red: build a scratch dist under `.temp/<unique>/` (one HTML file containing `data-astro-cid-x`, one CSS file, minimal valid head/body, one stylesheet link) and run `verifyPostAnonymization` on it via a scratch script; record that `astro_references_absent` passes today (criterion 1 red).
3. Implement the section 4 change (criteria 1, 2, 4).
4. Green: rerun the scratch script for each marker placement (HTML, CSS, JS, SVG) and record the `VERIFY_FAILED` halt naming `data-astro` plus path; rerun with `_astro/` (criterion 2) and with a clean dist (criterion 3). Remove scratch files.
5. Run the section 7 command.

Advisory size: 1 file, under 8 turns.

## 7. Commands

```bash
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold and the section 7 command passes. Paste the red output (before), the green outputs (after, all four placements plus `_astro/` plus clean), and the command result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
