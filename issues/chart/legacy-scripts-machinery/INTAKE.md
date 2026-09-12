# Intake: legacy-scripts-machinery

## Scope
Retire the pre-akrogon issue lifecycle machinery under `issues/.scripts` and everything that still points at it, so the only issue lifecycle in the repo is the installed `akrogon` command. Territory only, not drained.

## Provenance
- Operator: 2026-09-12, chart door on legacy-lifecycle-residue, Q2 answer

## Source: operator 2026-09-12
1a - everyhing moves to akrogon, I don't want anything old

## Agent findings
Inspected 2026-09-12 during the legacy-lifecycle-residue map (see ../legacy-lifecycle-residue/slots/map-merged.md, forks F2 to F4).
- `issues/.scripts` holds 42 files with its own `package.json`, `bun.lock` and `node_modules`: lifecycle.ts, merge-branch.ts, merge-finalize.ts, quality.ts, verification.ts, audit-reference-index-drift.ts, reference-index-*.ts, worktree and merged-issue-root scripts, and their self-tests.
- Root `package.json` still wires it: `docs:audit-drift` (`bun issues/.scripts/audit-reference-index-drift.ts --self-test`), `quality:maintainer` and `quality:maintainer:diff` (`cd issues/.scripts && bun --no-install run ...`), and `framework:verify:core` runs `bun issues/.scripts/lifecycle.ts --self-test` plus `docs:audit-drift` and `docs:classify-merge`.
- `.claude/hooks/tests/test-merge-docs-scripts.ts` references `issues/.scripts`.
- `docs/reference-index.md` line 12 names `issues/.scripts/lifecycle.ts` as the issues-lifecycle entry point.
- `issues/config.legacy.yaml` still points `grounding.index` at `.claude/docs/reference-index.md`, which no longer exists.
- `audit-reference-index-drift.ts` self-test is green and reads the current `grounding.index`; it may be the one script with a surviving job (index drift) that needs a home outside `.scripts` or an akrogon equivalent.
- Open leaves at inspection time: hook-test-consolidation (hooks tests) and skill-lane-rebuild. Neither owns root `package.json` scripts or `issues/.scripts`; the hooks test reference above overlaps hook-test-consolidation's file set and must be checked at drain.
