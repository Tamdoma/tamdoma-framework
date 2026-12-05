# Unit brief T2-U4: audit — differentiate anatomy + define entity

Read first: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/implementation/audit-common.md` — it is part of this brief and holds the verdict rules, exact table format, plant procedure, lessons, do-not list, working environment and report shape. Then `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/plan.md` for the wave context.

## 1. Goal

Produce the verdict table `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/implementation/verdicts/t2-u4.md` for the files below — one verdict per test case, exact format per audit-common.md, evidence-backed. Plan decisions D4, D5, D6, D13, D17, D19.

## 2. Acceptance criteria

1. The table exists at the path above, parser-clean per audit-common.md's format section, covering every test case of every file.
2. Every verdict row: valid code, one-line reason; DUP/CAUGHT rows carry `| catcher:` + `| plant:`; risk-area deletes carry `| risk:` + `| plant:`; file headers carry `resources:` and `scriptline:`.
3. Baseline: each file run once green (or its current failure recorded and diagnosed) before your verdicts, cited by run-check log. A file that cannot run standalone gets a source-derived inventory with the reason recorded in the table header line as a comment row below it.
4. No test written or edited, nothing committed, only the table written.

## 3. Read-first list

- audit-common.md and plan.md (above)
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` — the source acceptance.test.ts exercises.
- `.claude/skills/arch-define-entity/scripts/`.

## 4. Files, ownership, ordering

Owned files (repo-relative):

1. `.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts`
2. `.claude/skills/arch-differentiate-satellite-anatomy/test/contact-fallback.test.ts`
3. `.claude/skills/arch-differentiate-satellite-anatomy/test/maps-read.test.ts`
4. `.claude/skills/arch-differentiate-satellite-anatomy/test/provider-contract.test.ts`
5. `.claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts`
6. `.claude/skills/arch-define-entity/test/about-title-catalog.test.ts`
7. `.claude/skills/arch-define-entity/test/business-name-pool-input.test.ts`
8. `.claude/skills/arch-define-entity/test/business-name.test.ts`
9. `.claude/skills/arch-define-entity/test/generate-persona.test.ts`
10. `.claude/skills/arch-define-entity/test/select-identity.test.ts`

You own no other path. Units running beside you own the other files — never read verdicts into their files and never cite their files as catchers. Nothing must land before you; you are in wave 4. The commit A created your worktree at: e6e6ec18ec0797941731736245c6675730b4d8dc

## 5. Do-not, reasons and exceptions

Exactly as audit-common.md's do-not list: audit-only, no edits, no deletes, no commits, no stash, unattended commands only, no process kills by pattern, no subagents. Exceptions: a revised brief from A only.

## 6. Ordered steps

1. Read audit-common.md, plan.md, your files whole, plus the product source they exercise.
2. Verify node_modules in your worktree (per audit-common.md) — install under the flock if missing.
3. Baseline runs (commands in section 7). Record wall time for anything minutes-sized.
4. Inventory exact case titles per file; write the table skeleton.
5. `git log --follow --oneline` per file for regression-guard evidence.
6. Verdict pass, then plants per the plant procedure.
7. Complete and self-check the table; report; delete your scratch root.

Advisory size: 10 files, 2,233 lines, ~40 cases.. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

- `cd <worktree> && akrogon run-check --name {unit}-base-acceptance -- bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-contact-fallback -- bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/contact-fallback.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-maps-read -- bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/maps-read.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-provider-contract -- bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/provider-contract.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-question-records -- bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-about-title-catalog -- bun test --isolate ./.claude/skills/arch-define-entity/test/about-title-catalog.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-business-name-pool-input -- bun test --isolate ./.claude/skills/arch-define-entity/test/business-name-pool-input.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-business-name -- bun test --isolate ./.claude/skills/arch-define-entity/test/business-name.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-generate-persona -- bun test --isolate ./.claude/skills/arch-define-entity/test/generate-persona.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-select-identity -- bun test --isolate ./.claude/skills/arch-define-entity/test/select-identity.test.ts`

Plants: exactly per audit-common.md, scratch root `/home/ivan/.akrogon/scratch-satplan-t2u4`.

## 8. Done-when, evidence and report

Per audit-common.md's report section, plus: verdict counts per code per file, and files verdicted whole-file-delete vs partial vs all-keep.

## 9. Unit-specific notes

- `acceptance.test.ts` has ZERO registered test() cases — its asserts run at module scope when the file loads. Inventory its assertion blocks as named cases (name them from their `assert(...)` message text) and verdict per block. Module-scope asserts CAN fail (they fail the load) so NOFAIL rarely applies, but several of its asserts are source-regex pins on `generate-sitemap.ts` (e.g. lines ~617-618 checking the file keeps/imports shared slugify) — those are classic TEXT/source-shape candidates under the cut rule.
- `maps-read.test.ts` constructs synthetic Google Maps URLs but uses fixtures — judge whether anything it does can fail against live behavior or only against its own fixture echo.
