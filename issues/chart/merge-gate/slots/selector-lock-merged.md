# Selector lock: merged notes, 2026-10-10

Sources: selector-lock-B.md, selector-lock-C.md.

## Agreed
- M1. The round 3 lock is "no selector or dependency map at merge" (verify-shape.md:98). It does not reach seats. gate-composition 2c already says area selection speeds in-leaf runs and never removes merge proof. Merge keeps full verify (B,C).
- M2. Reuse the existing selector (run-test-changed.ts, test-changed-ownership.json, package.json:11 `test:changed`), built under verify-gate area-selection 1a/2a (2026-10-03) and never wired into issues/config.yaml (#212). No new map, no import-based `bun test --changed` (misses SKILL.md, schemas, blueprints), no cross-skill dependency graph (B,C).
- M3. Candidates come from framework:verify reachability (:44-48), so a selected script is always one merge also runs and merge_covers stays honest. Unowned registered scripts keep failing (:155-160) (B,C).
- M4. Run registered package aliases, never raw test files with a guessed runner (B, C via the alias derivation).
- M5. Records: selection would have caught failures cheap and selftest cannot reach. B: 2 causes (motion-coverage-probes Playwright spec in Bun discovery, review-B.md:520-526; unit-outcome-evaluator stale phase-close test, review-B.md:300-302). C: 4 to 6 of 16 core-first reds (test file or skill folder in diff 4; shared-input 2 via select-all), about 9 to 13 percent of 46 red runs. Neither replayed the pre-rebase seat head (B limit, C low confidence) (B,C).
- M6. Today's selector runs selected scripts with `--sequential` (:178). Select-all is 141 scripts, about 32 min sequential (C). Typical selection is about 15 of 141 (B probe, C replay of 40 commits) (B,C).
- M7. Fog node_modules: not a fork. akrogon wraps every check and merge check with `bun install --frozen-lockfile` setup (akrogon config.ts:256-268, issues/config.yaml:4 since b2a54c474); all 16 missing-install reds predate it (B,C).

## Differ
- X1. Where selection runs. B: inside `test_changed`, so workers catch it while working. C: a separate check `selected` (guard + `bun run test:changed`) named in merge_covers; workers keep cheap (about 8 s) in their loop, A and B run `selected` once per pass, because a touched cf-deploy or render folder costs 445 s or 377 s per worker landing (implement-issue SKILL.md:41,55).
- X2. Paths outside every owned folder. B: drop select-all for the seat run; print unmatched paths as outside automatic selection. C: keep select-all (operator Taken area-selection 2a) but when the selection equals every script, run `framework:verify:core` (parallel, about 445 s) instead of 141 scripts sequentially; one branch in runCli plus its test.
- X3. Fog SIGTERM. C: of 6, one is the closed spawnSync stall, one a deliberate interrupt, three seats killing a run already red after fast (what fail-fast 1a automates), one unexplained; add the terminating signal to fail-fast 1a's stage print. B: material to classify; question is which kills were seat cleanup, outside cancellation or a remaining framework hang on the pinned Bun; do not reopen the closed stall from exit codes.

## Open questions raised
- B: is directly touched-area screening enough, or must shared/root changes run every core script at seats (the X2 choice)?
- C: does B also run `selected` at check, or only A (implement-issue :41 vs check-issue :59)?
- C: should the ownership map learn shared-input edges from records, or is select-all the permanent answer?
