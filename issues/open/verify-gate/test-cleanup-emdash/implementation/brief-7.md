# Sub-brief 7: unit `routes-content` — verdict pass on dev-build-emdash content/route tests

## 1. Goal

Judge every assertion/scenario in your owned test files under `.claude/skills/dev-build-emdash/test/` against the locked verdict question (design fork 1a), record the verdict table, repair brittleness at the cheapest level, and prove replaced/removed checks fail on a seeded break first. Implements plan.md D3, D4, D8–D10.

## 2. Acceptance criteria

1. Every `test(...)`/`it(...)` and every assertion in your owned files carries one verdict: `keep | merge | replace | advisory | delete | open`, decided by: "if a real guarantee broke (required behavior, security, money/spend, data), would this check catch it?"
2. `open` rows keep running unchanged and name the missing evidence.
3. `merge`/`replace` rows name the surviving or replacement proof; it lands and passes in the same commit before the old check is removed (mapping table).
4. Exact-output checks stay blocking only for a named contract or consumer; otherwise assert parsed fields/real output or go advisory with a named user.
5. `delete` rows removed; `advisory` rows name the consumer and become non-blocking.
6. Every changed file still passes `bun test ./<file>`; `bun run test:emdash-content-fixes` exits 0 (it runs your `content-update`, `content-update-lock`, `served-page-proof`, `content-fix-flow` files plus `verify-content-fix-receipt.ts --self-test`).
7. Mixed files split at the smallest natural grouping; fixture moves recorded in mapping table.
8. For every removed/replaced/advisory check: a kept or added test fails on a seeded source mutation and passes without it. Paste seeded break + red/green output.
9. No expected answer derived from the code under test.

## 3. Read-first

- `.claude/skills/dev-build-emdash/test/{content-update,content-update-lock,content-fix-flow,served-page-proof,route-cli,route-fidelity,verify-emdash-compare,overlap-deploy-core}.test.ts` — your files.
- `.claude/skills/dev-build-emdash/scripts/{content-update,run-content-fix-plan,run-content-fix-apply,verify-content-fix-receipt,verify-emdash-compare,admin-session}.ts`, `scripts/lib/{pending-draft,markdown-roundtrip}.ts` — code under test.
- `.claude/skills/dev-build-emdash/test/helpers/{index.ts,content-fixture.ts}` — fixture helpers (read-only).
- One existing pattern to copy: `content-update.test.ts` (receipt + lock semantics).
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: the eight test files. `helpers/` read-only. No production-code edits unless a seeded break reveals a real bug. `verify-emdash-compare.test.ts` and `overlap-deploy-core.test.ts` are small boundary tests — judge whether they guard a real contract or duplicate the e2e/launch proofs.

Report: verdict table `| file | check | verdict | evidence | proof |` covering every check, plus mapping table `| old check | new proof | proof lands | old removed |` for every non-keep row.

## 5. Do-not, reasons and exceptions

- Do not edit files outside your owned list — parallel units own `gates/`, `unit/`, `spine.test.ts`, `e2e.spec.ts`, `upgrade.test.ts`, all fixtures.
- Do not touch `package.json` or `helpers/`.
- Do not delete a check without replacement proven green first — locked design 3a.
- Do not weaken assertions to pass a seeded break.
- Do not write verdicts into code comments.
- `test:emdash-content-fixes` is a chain (`bun test <files> && bun verify-content-fix-receipt.ts --self-test`): if your splits rename files, DO NOT edit package.json — record the needed change for the assembly unit instead.
- Return a mismatch with evidence instead of changing scope; exception: a revised brief from A.

Restated: stay inside owned paths, no package.json edits (record needed changes), replace-before-remove, no test-derived expectations, mismatch over scope drift.

## 6. Ordered steps

1. Read the eight test files and the scripts/libs they cover.
2. Verdict each test with concrete evidence (content-fix receipt protects a paid update path; route-cli guards operator-visible routing; `overlap-deploy-core` may guard a boundary with dev-cf-workers-deploy — check for a real consumer).
3. Two live failures observed on the lane at HEAD `455f7f042` (full log `.temp/lane-dev-build-emdash-test2.log` in the main worktree):
   - `overlap-deploy-core.test.ts` fails on BASE too: pinned hash `dc80b3b…` never matched the current `deploy-core.ts` (stripped hash `a2c58240…` on both base and HEAD). Judge it against D3/D4 — a hash-pin with no named consumer that is permanently red is the #115 change-detector pattern; the expected `delete` verdict removes file and (record for assembly) any script-list reference.
   - `route-fidelity.test.ts` fails transiently on `daemon_start_failed`: its `runWithBrowserRetry` retries only `browser_launch_failed`, and its `BROWSER_CORE_RUNTIME_DIR` name `bc-runtime` under the long akrogon TMPDIR pushes daemon sockets past the 107-char limit (same defect conversion-a already repaired in `simple-banner.test.ts` — copy its shape: short runtime dir name like `bc`, retry both `browser_launch_failed` and `daemon_start_failed`). This is the "repair brittle wiring at the cheapest level" clause of keep.
4. Apply verdicts; replacements land green before removals.
5. Seeded breaks for every non-keep row; paste red, revert, paste green.
6. Split mixed files; record moves and any package.json script list that needs updating.
7. `bun test` per file, then `bun run test:emdash-content-fixes`; commit only your chunk; return report.

Advisory size: ~8 test files + scripts, under 50 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

Run once at the end. Per-file: `bun test ./.claude/skills/dev-build-emdash/test/<file>`; suite: `bun run test:emdash-content-fixes`.

## 8. Done-when, evidence and report

All 9 criteria met; verdict + mapping tables pasted; seeded-break red/green pairs pasted; package.json changes needed (if any) listed; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
