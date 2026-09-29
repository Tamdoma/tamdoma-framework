# Implementation report: inserted-phase-context

Base: `8d50d8af8d27e16240fcf16a88d4fa98674499e4`. Head: `22389accf`. Branch `inserted-phase-context`, worktree clean, no `issues/` files on the branch.

## Changed files and reasons

- `.claude/hooks/infrastructure/handoff-route.ts` (unit 1): new `HandoffPhaseResolution` union plus `resolveHandoffPhaseDetailed(handoff, skill, opts?)` with the D2 status mapping; `resolveHandoffPhase` reduced to the null-mapping wrapper; `resolveHandoffRouteEntries` byte-unchanged. Single name/skill/scope matching site (AC5).
- `.claude/hooks/infrastructure/phase-actor.ts` (unit 1): `EffectivePhaseReadOptions { repoRoot?: string }` plus sync-scoped `withRepoRootOverride` (save/set `CLAUDE_PROJECT_DIR`, reset both caches, restore in `finally`); `readEffectivePhaseSnapshot`/`readEffectivePhases` forward `opts`. No-opts behavior identical.
- `.claude/skills/_shared/scripts/inject-context.ts` (unit 2): `resolveRouteName` keeps argv, `handoff.route`, lookup, `default` order and calls the shared lookup with `{ repoRoot: scriptRoot }`, failing with the reason; deleted `findBlueprintFile`, `blueprintDirs`, `BlueprintPhase`; `HandoffData` gained `mode` and non-nullable blueprint fields to satisfy `HandoffRouteCarrier`. Batch lane untouched.
- `.claude/extensions/fixture-extension-proof/extension.yaml` (unit 2): one line, `route: fixture-final` on `fixture-evidence-capture` (AC1 fixture).
- `.claude/hooks/tests/inject-context.test.ts` (units 2, 4): per-test spec roots; C1 inserted-route test, C2 routed-phase plus override tests, C3 subprocess negatives, C4 decoy-root test; `:90`/`:118` moved to fixtures.
- `.claude/hooks/tests/handoff-route.test.ts` (unit 3, new): duplicate/scope/skill-split, wrapper null-mapping, entries regression pin, explicit-root isolation.
- `.claude/hooks/checksums.json` (B): surgical update of the 4 touched hook-tree entries only (full regen showed walk-order noise on untouched entries).

Docs: none touched per D11 (resolution order unchanged, failure sentence already non-exhaustive, fixture prose stays true).

## Commands run with pasted results

- Base (B): `bun run hooks:typecheck` exit 0; `bun test inject-context.test.ts` 18 pass / 0 fail.
- Unit 1 worker: typecheck 0; `phase-actor` 34 pass, `handoff-resolver` 51 pass, `direct-variant-route` 6 pass (each alone); changed-test command exit 0 (parity 17 pass, `contracts: ok`). Note: all three files in one `bun test` invocation fails once on base too (pre-existing inter-file pollution, reproduced via `git stash` at base).
- Unit 2 worker: `inject-context.test.ts` 25 pass; red capture on base `inject-context.ts`: `inject-context: phase fixture-evidence-capture not found in blueprint global/fixture-extension-proof`; `extension-verify-gates` 19 pass; `direct-variant-route` 6 pass; typecheck clean; changed-test command exit 0; dead-code grep no matches.
- Unit 3 worker: `handoff-route.test.ts` 10 pass plain and `--isolate`; changed-test command exit 0; typecheck clean.
- Lane after each cherry-pick: changed-test command exit 0 plus owned-file suites green (25 pass, 10 pass).
- Full suite run 1 (B): 1 fail, `hooks-selftest-hermeticity > explicit child project-root rebinds` on the C4 line. Log: `/tmp/inserted-hooks-verify.log`.
- Repair worker (brief-4): `inject-context.test.ts` 25 pass; `hooks-selftest-hermeticity` 6 pass; changed-test command exit 0.
- Full suite run 2 (B) after repair: `hooks:typecheck` 0, `hooks:typecheck:state-fixtures` 0, selftest 1882 pass / 0 fail across 123 files, parity 17 pass, context-loading PASS, mojibake PASS, image-prop-wiring PASS. Log: `/tmp/inserted-hooks-verify2.log`.
- Plan greps (B): dead helpers gone; exactly one matching site (`handoff-route.ts:76`); no `harness/` imports in touched tests.

## Base and committed head

- Base: `8d50d8af8`
- Commits: `7e8176d42` (unit 1), `06e59c752` (unit 2), `ab93ccaa7` (unit 3), `ef20f820a` (B checksums), `e2f1cd3c4` (repair), `22389accf` (B helper tidy plus checksum refresh)

## Known limitations and unverified criteria

- Plan mismatch N4 (recorded for review): D7b's literal C2 shape (no-workspace root state plus bare `local-business-website`) cannot resolve (`resolveBlueprint` returns null; proven `unreadable-blueprint`). Kept the locked no-workspace root-state structure with qualified `website/local-business-website` in state and handoff.
- Ad-hoc `tsc --noEmit` over `inject-context.ts` is not literally clean, but the file carries the identical 10 pre-existing errors at base; the diff adds zero. No committed gate covers that file.
- Unit 3 wrapper null assertions for ambiguous/not-found carriers run against the ambient real root (null via `unavailable`, not via the temp-root paths); the statuses themselves are proven in the detailed tests.
- No reusable lesson found; `LESSONS.md` untouched.

Worker returns folded above; transcripts under `/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-inserted-phase-context-u*/`.
