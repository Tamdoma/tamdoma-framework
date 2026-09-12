# Plan: satellite-tests

## Decisions

- **D1 — Input set is 4 files, not 7.** The brief's "7 satellite test files" counted the 3 `test-satellite-token-*.ts` orphans, which `test-runner-and-prune` already folded into `satellite-network-orchestrator-wrapper.test.ts` and `verification-gates.test.ts` (commit 67477c800). The live inputs under `.claude/hooks/tests/` are: `satellite-approve-trust-boundary.test.ts` (4 cases), `satellite-network-paths.test.ts` (1), `satellite-resume-force-reset.test.ts` (4), `satellite-network-orchestrator-wrapper.test.ts` (13). Total 22 cases.

- **D2 — Owner map.** One owner file per exercised source module, named `<module>.test.ts`:
  - `satellite-network-paths.test.ts` → `network-paths.test.ts` (rename; sole target `workspaces/seo/satellite-network/lib/network-paths.ts`).
  - `satellite-resume-force-reset.test.ts` → `force-reset.test.ts` (rename; sole target `skills/admin-satellite-resume/scripts/force-reset.ts`).
  - `satellite-network-orchestrator-wrapper.test.ts` → `orchestrator-wrapper.test.ts` (rename; target `workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`), minus the two `resolveEffectiveOwnership` cases, which move to `shared-promotion.test.ts` (D4). The 7 contract/doc assertions (blueprint Phase Contracts row, input-map, README ownership section, subroutine ownership declaration, producer SKILL.md path_class and Deliverable Location, blueprint route selection) stay in `orchestrator-wrapper.test.ts` — they pin the contract surface the wrapper consumes, and the prune leaf already placed them here.
  - `satellite-approve-trust-boundary.test.ts` → `resolve-gate.test.ts` (new). All 4 cases move: the two `approveSatelliteGate`/`rejectSatelliteGate` cases target `skills/admin-satellite-{approve,reject}/scripts/resolve-gate.ts`; the two `checkpointGateRule.run` cases test the trust boundary between the gate and `infrastructure/enforcement/rules/checkpoint-gate.ts` and stay with the fixture that creates the gate.

- **D3 — `resolve-gate.test.ts` covers two modules.** `admin-satellite-approve/scripts/resolve-gate.ts` and `admin-satellite-reject/scripts/resolve-gate.ts` share a basename; one `resolve-gate.test.ts` satisfies `<module>.test.ts` for both and keeps the single copied-workspace fixture. Splitting into `admin-satellite-approve-resolve-gate.test.ts` / `admin-satellite-reject-resolve-gate.test.ts` was rejected: it breaks the `<module>.test.ts` form and duplicates ~60 lines of fixture for zero findability gain.

- **D4 — `shared-promotion.test.ts` is created by whichever leaf needs it first.** `shared-promotion.ts` is exercised by this leaf's wrapper input (2 `resolveEffectiveOwnership` cases) and by `remaining-module-tests`' input `shared-promotion-automation.test.ts`. Per the design's second-ships-folds rule: if `shared-promotion.test.ts` exists at implementation time, fold the 2 cases into it; if not, create it with the satellite fixture (temp workspace package + fixture blueprint carrying `route: satellite`) and the 2 cases. This leaf never edits `shared-promotion-automation.test.ts` — it is a sibling input.

- **D5 — `checkpoint-gate.test.ts` is not touched.** It is a `remaining-module-tests` input (sole coverage of `hook-state-checkpoint` functions). The 2 rule-level cases live in `resolve-gate.test.ts` (D2), so `rules/checkpoint-gate.ts` coverage rides with the gate's consumer. Recorded as a note for review: if the sibling leaf later renames `checkpoint-gate.test.ts` to `hook-state-checkpoint.test.ts`, `rules/checkpoint-gate.ts` keeps its coverage in `resolve-gate.test.ts` and no `<module>.test.ts` exists for it — accepted, since the alternative edits a sibling-claimed file.

- **D6 — Support modules get no owner file.** `hash-canonical.ts`, `paths.ts`, `hook-state.ts`, `satellite-ledger.ts`, `phase-actor.ts` are imported for fixtures or exercised transitively; criterion 1's "exercised" reads as "module under test", matching how `hash-canonical.test.ts`/`checkpoint-gate.test.ts` already exist for their own modules. `satellite-ledger.ts` has no dedicated assertions — its behavior is asserted through `force-reset` and `orchestrator-wrapper` cases (phase_log appends, event indexes). No `satellite-ledger.test.ts` is created; recorded for review.

- **D7 — `createTempProjectRoot` stays.** Criterion 5 bans `harness/` imports beyond `resetHookState`/preload; the letter conflicts with the kept-helper reality (`temp-project-root.ts` is a sanctioned harness file imported by 23 test files; the prune leaf's D5 keeps it). Read as "no imports of the deleted `test-harness`/`asserts` API". All 4 inputs already comply with the rest of criterion 5: no `process.exit`, no `process.chdir`, no checkout-cwd hook spawn (the force-reset CLI spawn runs `force-reset.ts` directly, not a hook).

- **D8 — Fold is verbatim case movement.** Move `test()` bodies unchanged; merge imports; keep each file's own fixture lifecycle (`createTempProjectRoot` + `writeFixture` + `beforeEach`/`afterAll`). Drop nothing. Case counts per file are recorded in the leaf log as `input → owner` lines (criterion 2; verbatim per the injector-and-routes lesson).

- **D9 — Checksums last.** `generate-checksums.ts` hashes every `.ts` under `.claude/hooks/` including tests; regenerate `checksums.json` after the merge rebase as the final step (checksums-after-rebase lesson).

## Read-first paths

- `issues/open/hook-test-consolidation/satellite-tests/{brief,design}.md`
- `.claude/hooks/AREA.md` (folding rule)
- `.claude/hooks/tests/satellite-{approve-trust-boundary,network-paths,resume-force-reset,network-orchestrator-wrapper}.test.ts`
- `.claude/hooks/tests/harness/{index,temp-project-root,spec-sandbox-preload}.ts`
- `.claude/hooks/infrastructure/{shared-promotion,hook-state,paths,hash-canonical}.ts`, `enforcement/rules/checkpoint-gate.ts`
- `.claude/skills/admin-satellite-{approve,reject}/scripts/resolve-gate.ts`, `admin-satellite-resume/scripts/force-reset.ts`
- `.claude/workspaces/seo/satellite-network/{lib/network-paths,scripts/orchestrator-wrapper,scripts/satellite-ledger}.ts`
- `.claude/hooks/scripts/generate-checksums.ts`, `.claude/hooks/checksums.json`
- `learnings/LESSONS.md`, `learnings/history/2026-09-12-checksums-after-rebase.md`, `learnings/history/2026-09-12-injector-and-routes.md`

## Needed interfaces

- `bun:test` `test`/`expect`/`beforeEach`/`afterAll` — already in use by all 4 inputs.
- `harness/index.ts` `resetHookState()` — available; not needed by these inputs (each builds its own temp root and resets via `resetWorkspaceCache()`).
- `harness/temp-project-root.ts` `createTempProjectRoot()` — kept helper (D7).
- No new harness helpers; no script, bunfig, or hook-source changes (design exclusions).

## Ordered checklist

1. `git mv satellite-network-paths.test.ts network-paths.test.ts`; `git mv satellite-resume-force-reset.test.ts force-reset.test.ts`; `git mv satellite-network-orchestrator-wrapper.test.ts orchestrator-wrapper.test.ts`.
2. In `orchestrator-wrapper.test.ts`: cut the two `resolveEffectiveOwnership` cases and the satellite-fixture block they need (workspace package + fixture blueprint + state.md writes, lines ~95–135); move them to `shared-promotion.test.ts` per D4 (create or fold).
3. Create `resolve-gate.test.ts` from `satellite-approve-trust-boundary.test.ts` content (all 4 cases + fixture); `git rm` the input file.
4. Run each owner file in isolation: `bun test .claude/hooks/tests/{network-paths,force-reset,orchestrator-wrapper,resolve-gate,shared-promotion}.test.ts` from repo root.
5. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` — exit 0.
6. Record the input→owner mapping with per-file case counts in the leaf log (criterion 2).
7. At merge: rebase onto `test-runner-and-prune` tip, apply D4 fold if the sibling owner appeared, regenerate `checksums.json` (D9), run `bun run hooks:verify`.

## Verification

- `bun run hooks:selftest` → `bun test --isolate .claude/hooks/tests`, exit 0.
- `bun run hooks:parity`, `bun run contracts:verify` exit 0.
- `bun run hooks:verify` passes on regenerated `checksums.json` post-rebase.
- Greps under `.claude/hooks/tests/`: none of the 4 input names exist; `network-paths`, `force-reset`, `orchestrator-wrapper`, `resolve-gate`, `shared-promotion` each resolve to exactly one `<module>.test.ts`; no edited file imports `harness/test-harness`/`harness/asserts`, calls `process.exit`, or spawns a hook with checkout cwd.
- Case-count check: 22 input cases all present in owners (4 + 1 + 4 + 13, with 2 of the 13 in `shared-promotion.test.ts`).

## Open limitation

`resolve-gate.test.ts` covers two same-named modules (D3) and `rules/checkpoint-gate.ts` has no dedicated `<module>.test.ts` (D5) — both are deliberate, recorded for the checker rather than silently accepted.

## Dependencies

`test-runner-and-prune` merged (state `blocked-by` satisfied; this worktree sits on its tip 28912c0b). Ordering constraint vs `remaining-module-tests` on `shared-promotion.test.ts` is handled by D4, not a hard block.
