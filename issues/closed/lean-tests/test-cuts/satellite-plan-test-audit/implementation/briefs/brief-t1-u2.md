# Unit brief T1-U2: audit — discover-providers build/pools heavy files

Read first: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/implementation/audit-common.md` — it is part of this brief and holds the verdict rules, exact table format, plant procedure, lessons, do-not list, working environment and report shape. Then `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/plan.md` for the wave context.

## 1. Goal

Produce the verdict table `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/implementation/verdicts/t1-u2.md` for the files below — one verdict per test case, exact format per audit-common.md, evidence-backed. Plan decisions D4, D5, D6, D13, D17, D19.

## 2. Acceptance criteria

1. The table exists at the path above, parser-clean per audit-common.md's format section, covering every test case of every file.
2. Every verdict row: valid code, one-line reason; DUP/CAUGHT rows carry `| catcher:` + `| plant:`; risk-area deletes carry `| risk:` + `| plant:`; file headers carry `resources:` and `scriptline:`.
3. Baseline: each file run once green (or its current failure recorded and diagnosed) before your verdicts, cited by run-check log. A file that cannot run standalone gets a source-derived inventory with the reason recorded in the table header line as a comment row below it.
4. No test written or edited, nothing committed, only the table written.

## 3. Read-first list

- audit-common.md and plan.md (above)
- `.claude/skills/arch-discover-providers/scripts/` — the pool/provider build source.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/` input tree these tests read.
- `.claude/skills/arch-discover-providers/test/fixtures/` — the leaf-owned fixtures dir; note cross-leaf reader `write-satellite-content/test/verify-network.test.ts` when judging fixture-coupled cases.

## 4. Files, ownership, ordering

Owned files (repo-relative):

1. `.claude/skills/arch-discover-providers/test/build-pools.test.ts`
2. `.claude/skills/arch-discover-providers/test/build-providers.test.ts`
3. `.claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts`

You own no other path. Units running beside you own the other files — never read verdicts into their files and never cite their files as catchers. Nothing must land before you; you are in wave 1. The commit A created your worktree at: e6e6ec18ec0797941731736245c6675730b4d8dc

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

Advisory size: 3 files, 2,207 lines, ~100 cases; pool builds spawn child processes.. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

- `cd <worktree> && akrogon run-check --name {unit}-base-build-pools -- bun test --isolate ./.claude/skills/arch-discover-providers/test/build-pools.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-build-providers -- bun test --isolate ./.claude/skills/arch-discover-providers/test/build-providers.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-topic-facts-snapshot -- bun test --isolate ./.claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts`

Plants: exactly per audit-common.md, scratch root `/home/ivan/.akrogon/scratch-satplan-t1u2`.

## 8. Done-when, evidence and report

Per audit-common.md's report section, plus: verdict counts per code per file, and files verdicted whole-file-delete vs partial vs all-keep.

## 9. Unit-specific notes

- These spawn pool/provider builds — heavy. Use `-t` for per-case plants.
- `topic-facts-snapshot.test.ts` reads `fixtures/pilot-trials` — a shared folder other suites read too; a case whose only value is pinning snapshot bytes is a strong TEXT/NOFAIL candidate, but judge by what breaks when the snapshot logic breaks, not by the file it reads.
- build-pools/build-providers are among the most-changed files in the repo (13x/9x in 30 days) — check `git log` for whether the churn is fixes (regression guards) or test-maintenance churn (weak tests).
