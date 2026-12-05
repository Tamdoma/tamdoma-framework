# Unit brief T2-U3: audit — discover-providers light files

Read first: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/implementation/audit-common.md` — it is part of this brief and holds the verdict rules, exact table format, plant procedure, lessons, do-not list, working environment and report shape. Then `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/plan.md` for the wave context.

## 1. Goal

Produce the verdict table `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/implementation/verdicts/t2-u3.md` for the files below — one verdict per test case, exact format per audit-common.md, evidence-backed. Plan decisions D4, D5, D6, D13, D17, D19.

## 2. Acceptance criteria

1. The table exists at the path above, parser-clean per audit-common.md's format section, covering every test case of every file.
2. Every verdict row: valid code, one-line reason; DUP/CAUGHT rows carry `| catcher:` + `| plant:`; risk-area deletes carry `| risk:` + `| plant:`; file headers carry `resources:` and `scriptline:`.
3. Baseline: each file run once green (or its current failure recorded and diagnosed) before your verdicts, cited by run-check log. A file that cannot run standalone gets a source-derived inventory with the reason recorded in the table header line as a comment row below it.
4. No test written or edited, nothing committed, only the table written.

## 3. Read-first list

- audit-common.md and plan.md (above)
- `.claude/skills/arch-discover-providers/scripts/` — probe, paths, ownership source.
- `test/about-titles-helpers.ts`, `test/about-titles-stage.ts`, `test/fit-helpers.ts`, `test/ownership-helpers.ts` — in-directory helpers.

## 4. Files, ownership, ordering

Owned files (repo-relative):

1. `.claude/skills/arch-discover-providers/test/about-titles.test.ts`
2. `.claude/skills/arch-discover-providers/test/path-scope.test.ts`
3. `.claude/skills/arch-discover-providers/test/probe-source.test.ts`
4. `.claude/skills/arch-discover-providers/test/provider-exclusion.test.ts`
5. `.claude/skills/arch-discover-providers/test/provider-paths-cwd.test.ts`
6. `.claude/skills/arch-discover-providers/test/provider-paths.test.ts`
7. `.claude/skills/arch-discover-providers/test/topic-ownership-absent.test.ts`
8. `.claude/skills/arch-discover-providers/test/topic-ownership-check.test.ts`
9. `.claude/skills/arch-discover-providers/test/topic-ownership.test.ts`

You own no other path. Units running beside you own the other files — never read verdicts into their files and never cite their files as catchers. Nothing must land before you; you are in wave 3. The commit A created your worktree at: e6e6ec18ec0797941731736245c6675730b4d8dc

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

Advisory size: 9 files, 1,891 lines, ~58 cases.. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

- `cd <worktree> && akrogon run-check --name {unit}-base-about-titles -- bun test --isolate ./.claude/skills/arch-discover-providers/test/about-titles.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-path-scope -- bun test --isolate ./.claude/skills/arch-discover-providers/test/path-scope.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-probe-source -- bun test --isolate ./.claude/skills/arch-discover-providers/test/probe-source.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-provider-exclusion -- bun test --isolate ./.claude/skills/arch-discover-providers/test/provider-exclusion.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-provider-paths-cwd -- bun test --isolate ./.claude/skills/arch-discover-providers/test/provider-paths-cwd.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-provider-paths -- bun test --isolate ./.claude/skills/arch-discover-providers/test/provider-paths.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-topic-ownership-absent -- bun test --isolate ./.claude/skills/arch-discover-providers/test/topic-ownership-absent.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-topic-ownership-check -- bun test --isolate ./.claude/skills/arch-discover-providers/test/topic-ownership-check.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-topic-ownership -- bun test --isolate ./.claude/skills/arch-discover-providers/test/topic-ownership.test.ts`

Plants: exactly per audit-common.md, scratch root `/home/ivan/.akrogon/scratch-satplan-t2u3`.

## 8. Done-when, evidence and report

Per audit-common.md's report section, plus: verdict counts per code per file, and files verdicted whole-file-delete vs partial vs all-keep.

## 9. Unit-specific notes

- `probe-source.test.ts` runs a loopback fixture server (`resources: server`).
- provider-paths/topic-ownership families spawn processes — check what they spawn and annotate resources honestly.
- Several files here read `fixtures/pilot-trials`; same snapshot-pinning caution as t1-u2.
