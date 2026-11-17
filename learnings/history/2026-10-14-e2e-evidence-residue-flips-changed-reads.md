# 2026-10-14 — .e2e-evidence residue flips test:changed-reads

## Case
During clean-test-browser's check runs, a `test_changed` run was killed mid-flight (temp-dir cleanup removed the run root). A later `akrogon run-check --name cheap` failed on `test:changed-reads` with `map entry .claude/skills/dev-build-astro/test/emdash-kit/.e2e-evidence/: listed [] but covering leaves are [...]` plus a matching violation on `emdash-kit/` — while the same command on a clean base worktree reported `ok` and the leaf diff touched nothing in dev-build-astro.

## Evidence
- Leaf check log: implementation/check-cheap-1791962514234 (two map-entry violations).
- `computeReadSets` diffed between the leaf worktree and a `8e93f3da2` worktree: `test:e2e:emdash-kit`'s dirs changed only `emdash-kit/` → `emdash-kit/.e2e-evidence/`; `.e2e-evidence/` existed on disk in the leaf only (playwright evidence dirs from the killed run; gitignored).
- After `rm -rf .claude/skills/dev-build-astro/test/emdash-kit/.e2e-evidence`, `bun run test:changed-reads` → `ok`, and the next cheap run passed end-to-end.

## Learning
test:changed-reads resolves const-bound path expressions against live disk (existsSync), so runtime residue under a test dir changes the computed read set. A red changed-reads failure with a missing or moved map entry and no related diff is environmental: check for leftover test artifact dirs (`.e2e-evidence/`, `.temp/`, fixture outputs) before filing it against the leaf.

Applied 2026-11-17 by 37aae4944a: deleted test-changed-reads.ts, run-test-changed.ts and the test:changed-reads cheap entry
