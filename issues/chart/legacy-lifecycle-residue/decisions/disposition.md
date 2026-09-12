# Are the three legacy lifecycle reports dropped, and does the surviving issues/.scripts residue become its own intake?

## Question
Q1: Drop all three reports (watchdog flake, reference-index rows, plan self-description drift) with no handoff?
Q2: Record the live `issues/.scripts` machinery (42 files, wired into `framework:verify:core`, `docs:audit-drift`, `docs:classify-merge`, `quality:maintainer`, plus the stale `docs/reference-index.md` lifecycle bullet and `issues/config.legacy.yaml`) as a new chart intake now, or leave it uncharted?

### Carries
- No locks. Open leaves: hook-test-consolidation (hooks tests), skill-lane-rebuild (skills, blueprint, orchestrator docs). Neither owns `package.json` scripts or `issues/.scripts`.
- Operator 2026-09-12: "take a look at the rest of the issues and consolidate them".

## Findings
See ../slots/map-merged.md and ../slots/map-rebuttal-B.md.
- (both) `issues/.scripts/issue-master-watchdog.ts` deleted in 9cc65bf3a.
- (both) `.claude/docs/reference-index.md` gone; `docs/reference-index.md` has no per-file rows; the three satellite token test files are on main; drift audit self-test green. (B) The `design-tokens-path` worktree directory is gone, so the report's reproduction cannot run.
- (both) The anonymizer plan path was deleted in f08f60726; the drift was real before deletion.
- (both) `issues/.scripts` is live machinery, not dead residue, and needs its own grill.
- Disagreements: none. B's rebuttal added the worktree-directory detail only.

## Resolution
Operator 2026-09-12: Q1 "1a". Q2 "1a - everyhing moves to akrogon, I don't want anything old".
- Q1: drop all three reports. Reason: every named surface is deleted or reshaped, no repair target exists. Foreclosed: keeping the reference-index report as a doc task.
- Q2: record `issues/.scripts` as a new chart now. Operator direction carried into that chart: everything moves to akrogon, nothing old is kept. Foreclosed: leaving it uncharted, and a keep-in-place outcome.
