# Brief-6 fix: revert biome formatting churn, keep functional changes

## 1. Goal

Repair the red full suite. B ran `biome check --write` on tracked `.ts` files, but repo `lint` is `biome lint` only (no formatter) and repo style is 2-space plus single quotes in older files. The write converted everything to tabs plus double quotes: 19k insertions of churn that broke `hooks-selftest-hermeticity` (`fixture lane has no direct control-root spec construction`, sanctioned-proof whitespace mismatch in `validate-handoff-schema.test.ts`). Restore HEAD style and port only functional changes back.

## 2. Numbered acceptance criteria

1. `bun run hooks:selftest` passes 1880/0 including `fixture lane has no direct control-root spec construction`.
2. `git diff HEAD --stat` shows no whole-file reformats: every tracked `.ts` diff holds only functional lines (new code, edited lines, removed lines) in the file's HEAD style (2-space indent, file's own quote style). `validate-handoff-schema.test.ts` diff is 8 lines or fewer; `audit-core.ts` diff holds only payload 3.1.0 plus advisory code; both `run-fixtures.ts` diffs hold only added cases plus helpers.
3. All previously green suites still pass: `hooks:typecheck`, `hooks:parity`, `contracts:verify`, `test:audit-satellite-network`, `test:cast-satellite-status-report`, `test:satellite-fixture-network`, `test:audit-design-impeccable`, `test:render-satellite`, `skills:scan`, `test:satellite-network-blueprint`, `satellite-review-records.test.ts`.
4. New untracked `.ts` files use 2-space indent (convert leading tabs) and keep double quotes. No `bun.lock` or `package.json` change beyond the existing one-line verify-chain wiring.
5. `bunx biome lint` (not check) on the touched files reports zero errors (warnings allowed, they exist at base).

## 3. Read-first list

- Saved pre-fix copies: `.temp/satellite-review-format-save/` (tracked files with functional changes, biome style) and `.temp/satellite-review-format-save-new/` (new files) — port FROM these.
- `git show HEAD:<file>` — restore TO this style, then port functional hunks only.
- Failing test: `.claude/hooks/tests/hooks-selftest-hermeticity.test.ts` lines 60-95 plus the log in `/tmp/satellite-review-verify.log`.
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- For each of the 19 tracked `.ts` files under `.temp/satellite-review-format-save/`: `git checkout HEAD -- <file>`, then port functional changes from the saved copy by hand (do not copy the file back). Functional changes per file:
  - `hooks/tests/resolve-gate.test.ts`: brief-5 approval tests only.
  - `hooks/tests/skill-effort-pins.test.ts`: 86 total, medium 70 (2 lines).
  - `hooks/tests/validate-handoff-schema.test.ts`: remove `ds_root_override` plus `operator_ds_root` vocabulary lines and the two `optional` entries (4 spots).
  - `_shared/libraries/build-record.ts`: drop `with { type: "json" }` (1 line).
  - `_shared/libraries/tree-hash.ts`: add `treeHashSync` plus `hashChunks` (keep 2-space, double quotes).
  - `admin-satellite-approve/scripts/resolve-gate.ts`: renderer branch plus halts (brief-5).
  - `cast-satellite-status-report/scripts/{assemble-html,gather-network-state,preflight,render-per-site-card}.ts` plus `lib/{halt-codes,paths,state-types}.ts`: status review block, shipped CSS, DS removal (brief-5).
  - `cast-satellite-status-report/test/run-fixtures.ts`: new review-block cases (brief-5).
  - `test-audit-satellite-network/scripts/audit-core.ts`: payload 3.1.0, `tag_shingles`, advisory list (brief-4).
  - `test-audit-satellite-network/test/run-fixtures.ts`: prep, gate, metric, calibration, cycle, negative cases (briefs 2-5).
  - `fixture-network/phases/{phase-lib,phases}.ts`, `run-fixture-network.ts`: rendered-pairs plus review phase (briefs 4-5).
- New files (10 under the `-new` save dir plus the live untracked copies): convert leading tabs to 2 spaces in place with `sed -i 's/^\t/  /'` repeatedly or equivalent; do not touch quotes or logic. Covers `satellite-review-records*.ts`, `satellite-site-capture.ts`, `page-measure.test.ts`, `prepare/verify-rendered-review.ts`, `network-near-similarity.ts`, `calibrate-similarity.ts`, `apply-review-repair.ts`, `rendered-pairs-test.ts`, `resolve-gate.test.ts` is tracked (see above).
- Do NOT run `biome check --write` or `biome format` on any file. Use `biome lint` for verification only.
- `tokens.ts` stays deleted. `.mjs`, `.md`, `.json`, `package.json` untouched (no churn there).

## 5. Do-not, reasons and exceptions

- Do not copy saved files back wholesale: that restores the churn. Exception: none.
- Do not run any formatter or `--write` fixer: repo style is hand-kept. Exception: the tab-to-spaces sed on new files only.
- Do not change functional behavior while porting: tests must pass identically. Exception: none.
- Do not touch `bun.lock`: no dependency change. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: port by hand, no formatters, behavior identical, no lockfile; mismatch over silent change.

## 6. Ordered steps

1. Small files (criteria 2, 5): restore plus port pins, handoff-schema, build-record, tree-hash, paths, halt-codes; verify with `git diff --stat` per file.
2. Status plus approval (criteria 2, 3): restore plus port resolve-gate, assemble, gather, preflight, render-per-site-card, state-types, both run-fixtures; run `test:cast-satellite-status-report` green.
3. Audit plus fixtures (criteria 1, 2, 3): restore plus port audit-core, audit run-fixtures, phase-lib, phases, run-fixture-network, hooks resolve-gate test; run `test:audit-satellite-network`, `test:satellite-fixture-network`, `hooks:selftest` green.
4. New files (criterion 4): tabs-to-spaces, rerun records tests plus typecheck green.
5. Run section 7 command; repair within this brief only.

Advisory size: about 29 files and under 40 turns; beyond it return a mismatch with evidence, not a hard cutoff.

## 7. Commands

`export AKROGON_BASE=17cfef2aa18dbb8679251114e6fe6f0c501dfb92 && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted test output, per-file `git diff --stat`, and the section 7 command green. Report limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
