# Sub-brief 9: unit `upgrade-misc` — verdict pass on upgrade test, helpers and upgrade fixtures

## 1. Goal

Judge every assertion/scenario in your owned files under `.claude/skills/dev-build-emdash/test/` against the locked verdict question (design fork 1a), record the verdict table, repair brittleness at the cheapest level, and prove replaced/removed checks fail on a seeded break first. Implements plan.md D3, D4, D8–D10. You also own the two shared `helpers/` files — verdict their contract, edit only if a verdict requires it, and keep every consumer green.

## 2. Acceptance criteria

1. Every `test(...)`/`it(...)` and every assertion in `upgrade.test.ts` carries one verdict: `keep | merge | replace | advisory | delete | open` — "if a real guarantee broke, would this check catch it?"
2. `helpers/index.ts` and `helpers/content-fixture.ts` get a function-level verdict (each exported helper: does a break in it hide a real guarantee failure?); edit only where a verdict requires it and every consumer (`*.test.ts` across the whole test dir) still passes.
3. `open` rows keep running unchanged and name the missing evidence.
4. `merge`/`replace` rows name the surviving or replacement proof; it lands green in the same commit before removal (mapping table).
5. Exact-output checks stay blocking only for a named contract or consumer; otherwise parsed fields or advisory.
6. `delete` rows removed; `advisory` rows name the consumer and become non-blocking.
7. `bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts` exits 0; `bun run test:emdash-upgrade` exits 0.
8. For every removed/replaced/advisory check: a kept or added test fails on a seeded source mutation and passes without it. Paste seeded break + red/green output.
9. No expected answer derived from the code under test; `fixtures/upgrade/` inputs may derive from sources of truth.
10. Any test file left unjudged by waves 1–3 (check `git status`/a file listing against your unit list) is judged here — name each such file in your report.

## 3. Read-first

- `.claude/skills/dev-build-emdash/test/upgrade.test.ts` — your file (764 lines).
- `.claude/skills/dev-build-emdash/test/fixtures/upgrade/` — your fixtures.
- `.claude/skills/dev-build-emdash/test/helpers/{index.ts,content-fixture.ts}` — yours to edit if a verdict requires it.
- `.claude/skills/dev-build-emdash/scripts/{run-upgrade,libraries/upgrade-plan,data/upgrade-record.schema.json}` — code under test (`scripts/libraries/upgrade-plan.ts`).
- One existing pattern to copy: `upgrade.test.ts` scenario-table style.
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `upgrade.test.ts`, `fixtures/upgrade/`, `helpers/index.ts`, `helpers/content-fixture.ts`. No production-code edits unless a seeded break reveals a real bug.

Report: verdict table `| file | check | verdict | evidence | proof |` covering every check, mapping table for non-keep rows, and the sweep line naming any unjudged leftovers.

## 5. Do-not, reasons and exceptions

- Do not edit files outside your owned list — parallel units own the rest of `test/`.
- Do not touch `package.json` — if a helper edit changes consumer behavior record it; script-list changes go to assembly.
- Do not delete a check without replacement proven green first — locked design 3a.
- Do not weaken assertions to pass a seeded break.
- `helpers/index.ts` `copyFixture` enforces "no scratch inside a git repo" (lesson 2026-09-30) — that guard is a real guarantee, keep it.
- Do not write verdicts into code comments.
- Return a mismatch with evidence instead of changing scope; exception: a revised brief from A.

Restated: stay inside owned paths, keep the git-scratch guard, replace-before-remove, no test-derived expectations, mismatch over scope drift.

## 6. Ordered steps

1. Read `upgrade.test.ts`, `upgrade-plan.ts`, the schema, and both helper files.
2. Verdict each test and each helper export with concrete evidence (upgrade-plan guards a paid migration path; helper guards protect fixture correctness).
3. Sweep: list every `.test.ts`/`.spec.ts` under both skill test dirs, diff against wave-1..3 unit lists (fleet-core: fleet,fleet-lock,health-checks,health-rules; fleet-ops: alert-test,backup-site,backup-store,export-tool,restore-drill,run-backup,run-health; fleet-install: plan-watch,register,schedule-install,setup,watch-install; conversion-a: write-profile,import,build-seed,fixture-structure,simple-banner; conversion-b: fill-local,contrast,crawl-compare,export,markdown-roundtrip,removal-persistence + unit/*; launch-a: launch-preflight,launch-sequence,first-boot,go-live-checks,client-acceptance; routes-content: content-update,content-update-lock,content-fix-flow,served-page-proof,route-cli,route-fidelity,verify-emdash-compare,overlap-deploy-core; gates-spine: gates/*,spine,e2e). Judge anything left.
4. Apply verdicts; replacements before removals.
5. Seeded breaks for every non-keep row; paste red, revert, paste green.
6. `bun test` per file + `bun run test:emdash-upgrade`; commit only your chunk; return report.

Advisory size: ~3 files + fixtures + sweep, under 40 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

Run once at the end. Per-file: `bun test ./.claude/skills/dev-build-emdash/test/<file>`; suite: `bun run test:emdash-upgrade`.

## 8. Done-when, evidence and report

All 10 criteria met; verdict + mapping tables pasted; helper verdicts listed; sweep line answered; seeded-break red/green pairs pasted; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
