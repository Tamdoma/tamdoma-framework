# Brief 5 (U5): re-derive the stub and distinct-15 recordings in place

## 1. Goal
Plan D10. The rubric changed in commit `300a8c2e63981fddbfb42794eaaaa126c40e6083` (label-lines D7). The two existing rendered-review recordings must be bound to the new rubric bytes without a model call. Their header captures must carry `label_lines`, the field every fresh capture now has. This is allowed because both cases' header captures measure `label_lines: []`. With an empty list, the new rubric condition (a label listed in `label_lines` broken in the PNG) cannot fire, and the other changed lines read the same values. A precedent for the exact procedure is commit `3f6e2e05cd` and the "Re-derivation note" in `stub/recording/README.md`.

## 2. Acceptance criteria
1. Case JSONs, under `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/`:
   - Every `*-header.json` under `stub/case/sites/*/08-review/capture/` gains `"label_lines": []` inside `header_fit`.
   - Every `*-header.json` under `distinct-15/case/sites/*/08-review/capture/` gains `header_fit.label_lines` set to the value the current `page-measure.mjs` returns. Measure each site's committed `07-build/dist` served with `serveStatic` (`.claude/skills/_shared/libraries/static-http.mjs`). Use `measurePhoneHeader` for 360/390 and `measureHeaderFit` for 1024/1440, at the capture's own width and height (read them from the JSON).
   - Placement: desktop after `broken_labels`, phone after `clip_ancestors`.
   - File format: 2-space JSON plus trailing newline, the same as the existing files. Check one file's bytes first.
   - STOP condition: if any distinct-15 value is non-empty, write nothing for distinct-15 and return a mismatch with the values. A will re-record that case instead.
2. The same bytes land at the matching paths in `<case>/recording/files/seo/satellite-network/<network_id>/<site>/08-review/capture/`. Every changed entry in `<case>/recording/seeded-files.json` gets its new `sha256` (hex of the file bytes) and `bytes`. No other mirror file changes. Confirm `manifest.json` holds no hash of the measured JSONs, only PNG hashes.
3. Each `<case>/recording/evidence.json` `re_derived` becomes `{ "at": "2026-11-13", "revision": "300a8c2e63981fddbfb42794eaaaa126c40e6083", "reason": "<one paragraph: label-lines D7 changed the rendered-review rubric (broken_labels code meaning, label_lines field and the label_lines P1 condition, line-77 reword naming only that condition); every header capture in this case measures label_lines [] so the changed lines cannot change this recording's judgment; header JSONs in case and mirror gained label_lines and seeded-files.json hashes were re-derived; no model call ran. Prior artifact binding: <the old re_derived.revision>.>" }`. Nothing else in evidence.json changes, and its JSON formatting is preserved.
4. Each `<case>/recording/README.md` gets one appended dated section, "Re-derivation note (2026-11-13, label-lines)", stating the same facts in 3–5 sentences.
5. The planned replay tests pass for these two cases. Run `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts`. Every test naming `stub` or `distinct-15` must pass, including "recording revisions pin the current rubric" for those two and "stub case seeds byte-identical pre-launch inputs". Failures that name only `nav-wrap` are expected: that case and recording are added by other units.

## 3. Read-first
- `stub/recording/README.md` (re-derivation note) and `git show 3f6e2e05cd --stat`.
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` (replay, pin and stub byte-identity tests).
- `.claude/workflow/scripts/lib/rendered-review-case.ts` (seeding).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list
- Owned paths: `rendered-review/stub/**` and `rendered-review/distinct-15/**` (case header JSONs, recording/files mirror header JSONs, seeded-files.json, evidence.json, README.md).
- Write the one-off measure and rewrite script under `$TMPDIR` and delete it after. Do not commit it.
- Prerequisites landed: page-measure label_lines (U1) and the rubric commit `300a8c2e63981fddbfb42794eaaaa126c40e6083`. Shared resource: managed Chromium.

## 5. Do-not
- Do not run `run-unit-outcome-proof.ts` (paid). Reason: grant use is A's only.
- Do not hand-edit any model output (log.md, agent jsonl, site-review.json, dispositions, facts). Reason: the grant stop_line forbids hand-patching a recording. Only the measured inputs and binding metadata change, as in the precedent.
- Do not edit tests or the nav-wrap case.
Restated: no paid run; no model-output edits (stop_line); no test or nav-wrap edits.

## 6. Steps
1. Run `bun install --frozen-lockfile --backend=copyfile`.
2. Measure distinct-15, all 15 sites at 4 widths (criterion 1 STOP check).
3. Rewrite the case and mirror JSONs and seeded-files.json (criteria 1, 2).
4. Update evidence.json and README for both cases (criteria 3, 4).
5. Run the tests (criterion 5).
6. Commit `test(rendered-review): re-derive stub and distinct-15 recordings for label_lines (label-lines D10)`. Every changed file is a test-matched path (fixtures segment). So the final trailer block carries one `Test-Change: <exact path> label-lines D10 re-derivation: header capture gains label_lines measured []; recording re-bound to the label-lines rubric (plan D10, precedent 3f6e2e05cd)` line per path in `git diff --cached --name-only`. Generate the lines from that list. No co-author line.
Advisory size: generated edits plus one temp script, under 20 turns.

## 7. Commands
- `akrogon run-check --name u5-measure -- bun $TMPDIR/<script>.ts` (print the measured values).
- `akrogon run-check --name u5-replay -- bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts`

## 8. Report
Paste the distinct-15 measured values summary (count of non-empty: must be 0), the changed file count, and the `check` lines with the test pass/fail names.

Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
