# Report: satellite-pinned-favicons

Serial-solo implement (plan U1, single wave). Base `bce7309df1aff2ff5d0820e3bb148f1d16939a59`; head `a6ac8dc2caece92d633ffd71a361eb83fd6b7489e`. Refresh at pass start: no-op, branch already at `origin/main` tip.

## Changed files and why

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — added private `versionTuple` and exported `versionLt` (moved from photo-gate.ts, D2); dropped `currentVersion:` from the `planFavicons` call (D3).
- `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts` — added `FAVICON_MIN_VERSION = "1.7.0"` (D1); eligibility is now `!versionLt(version, FAVICON_MIN_VERSION)`; removed the `currentVersion` input and renamed the eligibility set `faviconTargets`; reassign-halt message names the real rule.
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` — deleted local `versionTuple`/`versionLt`, imports `versionLt` and `FAVICON_MIN_VERSION`; favicon loop skips only `versionLt(plan.rendererVersion, FAVICON_MIN_VERSION)` (D4); dropped `currentVersion:` arg; corrected the false comment.
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` — corrected the favicon sentence to the 1.7.0 floor (D7).
- Test commits `1189f53a5` (before product code): `favicon-e2e.test.ts` rewrote `fav-pin-recordless` into the criterion-1 positive and added `fav-pin-reassign`; `photo-gate.test.ts` added the `photo gate favicon pins` describe (gate + `planFavicons` unit legs). All four were shown red on the base before implementation.

## Commands run

- `akrogon run-check --name install -- bun install --frozen-lockfile --backend=copyfile` → `check install: 0` (worktree had no node_modules).
- `akrogon run-check --name typecheck -- bunx tsc … render-sites.ts favicon-assign.ts photo-gate.ts favicon-e2e.test.ts photo-gate.test.ts` → `check typecheck: 2`; errors are pre-existing fixtures/test typing in `photo-gate.test.ts` and `.mjs` declaration gaps, none in the three edited files (confirmed by grepping the log for edited paths).
- `akrogon run-check --name photo-gate -- bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` → `check photo-gate: 0`, 19/19 pass, including both new tests.
- `akrogon run-check --name favicon-e2e -- bun test ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts` → `check favicon-e2e: 0`, 15/15 pass, 687 expects, wall ~13.5s test time.
- `akrogon verify` → `verify leaf a6ac8dc2c…: green` (`cheap` checks fresh checkout).

## Proof results (per criterion)

- **Criterion 1** — recordless pin ≥1.7.0 & <current gains record, PNG, completed audit. `bun test ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts -t '1.9.1'` (T1) red on base `bce7309df` (`first.ok` false, `check favicon-e2e-red: 1`), green on `a6ac8dc2c`. Gate leg `photo gate favicon pins` (T3) red on base (`ENOENT` on site-1's missing record, `check photo-gate-pin-red: 1`), green on head.
- **Criterion 2** — sub-1.7.0: no fresh allocation, recorded rebuild unchanged, photo floor kept. Existing `fav-oldpin` (1.6.3 recordless → `FAVICON_RECORD_MISSING`, no record/PNG), `fav-pin-record` (1.8.4 recorded rebuild) and `PHOTO_RENDERER_UNSUPPORTED` tests all green on head inside the file runs above; T3's site-2 leg asserts no gate-side record/PNG below the floor.
- **Criterion 3** — `--favicon-reassign` accepts ≥1.7.0 recorded pin, halts below. `fav-pin-reassign` (T2) red on base (`second.ok` false, `check favicon-e2e-ra-red: 1`), green on head; `planFavicons` unit (T4) red on base (`FAVICON_REASSIGN_NOT_TARGET` on the 1.7.0 positive, `check photo-gate-reassign-red: 1`), green on head — same test covers the sub-1.7.0 halt.

## check.fix 2026-10-23 — meta-content-coverage unnamed hook failure

B's merge attempt (`09fa3a6c`) ran `framework:verify` red on `a6ac8dc2c`: `test:remote-image` (known-red, real name, fails on base — accepted) and `test:meta-content-coverage` `(fail) (unnamed)` hook timeout, rejected for missing runner completeness. Rejected run: base `bce7309df`, head `a6ac8dc2c`, command `akrogon run-check --name 'verify' -- sh -c '… bun run framework:verify'` (failing output quoted in review-B.md).

Reproduction, narrowest failing unit: `bun test ./.claude/skills/test-verify/test/` → red on `a6ac8dc2c`, `(fail) (unnamed) [8522.71ms]` positioned under `spaced-checkout.test.ts` — `check mcc: 1 implementation/check-mcc-1792742308380-2304750.log`. Cause: its `afterAll` rmSyncs two local repo clones with copyfile `node_modules`, exceeding bun's 5s default hook timeout under parallel verify load; each hook-bearing file passes solo (`check mcc-spaced: 0`, `check mcc-evidence: 0`, `check mcc-lint: 0`).

Repair `bc80206ef`: `afterAll` in `spaced-checkout.test.ts` gains `{ timeout: 120000 }` — cleanup is real work, now budgeted; no test expectation changed.

Rerun evidence after repair: `check mcc-rerun: 0 implementation/check-mcc-rerun-1792742644024-2601999.log` — 69 pass, 0 fail on `bc80206ef`. `akrogon verify` → `verify leaf bc80206ef…: green` (`cheap` receipt `check-cheap-1792742682555`). Favicon criterion proofs unaffected (test file outside favicon inputs; earlier greens stand).

## Known limitations / unverified

- `ICON_LINK_TARGET_MISSING` no longer has a flag-reachable e2e path after this change (plan D6/R3): recordless ≥1.7.0 sites now gain records, so the audit check is only exercised through `fav-oldpin`'s comparison-side `FAVICON_RECORD_MISSING` and its own unit surfaces.
- The sub-1.7.0 reassign halt is proven by the `planFavicons` unit leg (T4), not e2e: a recordless sub-1.7.0 site cannot hold a real record to reassign in a clean fixture.
- `merge_checks` (`verify`) not run — reserved for merge per plan; `checks` (`cheap`) ran green inside `akrogon verify`.
