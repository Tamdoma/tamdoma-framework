# Worker brief — U7: re-capture the spine recordings under merged machinery

## Context

Repo worktree: `/home/ivan/.akrogon/worktrees/framework/coverage-page-inventory` on branch `coverage-page-inventory`, HEAD `9f0c5219e`, rebased onto `origin/main` `5d171dbde` (sibling leaf `prior-disavow-lookup` merged upstream).

Your worktree: `/home/ivan/.akrogon/worktrees/framework/coverage-page-inventory-u7` already exists on branch `coverage-page-inventory-u7` at the same HEAD.

## Situation

A rebase onto `5d171dbde` merged upstream's `prior-disavow-lookup` refactor of the spine harness:

- `capture-audit.ts` now uses a `SessionSpec`/`captureSession` structure (cases `analysis-happy`, `analysis-second`, `analysis-prior-ask`); this leaf's contribution threads `techPack` through and binds `technical_pack` + `cluster_taxonomy_source: "analyst"` into every seeded manifest.
- `replay.ts` has parameterized `seedRunAt`/`seedTechPack`/`seedUnclearMarks`/`overlayOutput` (all take `recordingRoot` etc.).
- The committed `recordings/analysis-happy/` is this leaf's old capture (pre-merge), which fails the upstream `prior-list` test (`transcript` lacks `resolve-prior-disavow.ts`). `recordings/analysis-second/` and `recordings/review-promote/` are also this leaf's old captures and must be re-done under merged code for consistency — the merged `seedTechPack` expects `tech-pack/findings.json` inside each session recording dir.

Current spine state: 39 pass / 1 fail — only `prior-list` fails, only because the happy recording predates upstream's resolve-prior-disavow logic.

## Task — serial captures in this order

Run in your worktree (`cd /home/ivan/.akrogon/worktrees/framework/coverage-page-inventory-u7`). Each capture script asserts a clean tree under the recording dir; commit between captures.

1. `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts --case analysis-happy`
   - Then `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — expect only `prior-list` to flip green plus the two coverage tests to stay green; other tests may still fail if they depend on analysis-second/review recordings (check which fail before/after).
   - Commit: `test(backlink): re-capture analysis-happy under merged spine machinery` with a `Test-Change:` trailer line per changed file under `recordings/analysis-happy/` (use `git status --porcelain` inside that dir to enumerate; trailers must each be a single unwrapped line).
2. `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts --case analysis-second`
   - Re-run spine test; commit same pattern, paths under `recordings/analysis-second/`.
3. `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-review.ts`
   - Re-run spine test; commit same pattern, paths under `recordings/review-promote/`.
4. Final: `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` must be 40 pass / 0 fail. Also run `bun run test:backlink-coverage` — must be green (19+6).

## Rules

- Do not edit skill scripts, replay.ts, capture-audit.ts, the test file, or anything outside the three recording directories and their captures. If machinery breaks, report the failure verbatim — do not patch.
- Each capture launches `claude -p` sessions; they take several minutes each. Do not run them in parallel.
- `capture-audit.ts` may need a clean `recordings/<case>` dir — the script itself removes stale untracked files; do not `rm` committed files manually, let the script handle it (it does `fs.rmSync(RECORDING_DIR)`).
- Report back: final spine count, coverage count, commit SHAs, and any deviations.
