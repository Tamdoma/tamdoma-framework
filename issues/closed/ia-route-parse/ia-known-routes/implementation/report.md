# Implementation report: ia-known-routes slot A phase implement

Base: `5d3503b963cda8352b047d139f2a666674028319` (AKROGON_BASE from `akrogon config`)
Committed head: `da9868f2db135fc8961fa3b7f51e561d81209052` on branch `ia-known-routes`

## Refreshes

- Pre-implementation refresh: fetched `origin`, rebased with `--no-rerere-autoupdate` onto `origin/main`. Branch up to date, no move. Prior base `5d3503b963cda8352b047d139f2a666674028319`, new base same. Prior head `5d3503b963cda8352b047d139f2a666674028319`, new head same.
- Post-commit refresh: fetched `origin`, rebased with `--no-rerere-autoupdate` onto `origin/main`. Branch up to date, no move. Prior base `5d3503b963cda8352b047d139f2a666674028319`, new base same. Prior head `da9868f2db135fc8961fa3b7f51e561d81209052`, new head same.

## Changed files and reasons

- `.claude/skills/arch-create-ia/scripts/ia-routes.ts` (new): exports `readIaRoutes(iaPath)` built on `parseIaRows` and re-exports `IaTreeError`. Returns no routes for omitted, `-`, or missing path; returns raw hierarchy row routes otherwise and lets `IaTreeError` propagate.
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`: deleted the `iaRoutes` regex scan and its scan comment. The remaining `iaRoutes` wrapper keeps the omitted/`-`/missing gate, then lazily requires the reader (so node runs without an IA file never load a `.ts` module), normalises routes once with the local `normalizeRouteValue`, and halts `INVALID_INPUT` with the `IaTreeError` message only for `IaTreeError`.
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`: deleted the local `iaRoutes` regex scan and the local `normalizeRouteValue` copy. Imports `normalizeRouteValue` from `candidate-binding.js` and imports `readIaRoutes`/`IaTreeError` at top level (bun shebang, already requires `.ts` modules). Reads IA routes once in `main` before the unit loop, normalises them into `allRoutes`, and halts `INVALID_INPUT` only for `IaTreeError`. Per-unit frontmatter route stays per unit; secondary checks compare through the shared `normalizeRouteValue`.
- `.claude/hooks/tests/composition-spine.test.ts`: deleted the local `iaRoutes` regex copy and its comment. `KNOWN_ROUTES` now spreads `readIaRoutes(IA_PATH)` raw, as before (`checkBinding` normalises `page.routes` internally). No expectation changed; see the commit `Test-Change:` trailers.
- 48 files `.claude/skills/dev-build-astro/test/check-extracted-entries/*/ia.md`: converted from `| Route | Page |` tables to fenced `## Page Hierarchy` trees, one prefix-less root row per old route in old order, `Name` from the old label (producer-routing names derived from the route slug), `TYPE`/`pageType` `CUSTOM` (`HOME`/`CUSTOM` for `/`), keyword the quoted slug, no `/url/` legend row, and producer-routing with no root row. Runner and fixture expectations unchanged; see the commit `Test-Change:` trailers, one per file.

No other files changed. No new kept test was added: criteria 1-3 are fixed bugs proven by the recorded probe, criterion 4 is a base/head comparison, criterion 5 uses the recorded route-set comparison plus the existing fixture runner, and criterion 6 is proven by the kept spine and page-identity tests plus the reviewing seat reading the diff.

## Criterion proofs

All runs below were on the committed head `da9868f2db135fc8961fa3b7f51e561d81209052` unless marked pre-commit; the pre-commit runs were on the identical uncommitted tree and were rerun on the committed head as `criteria-final`, `spine-identity-final`, and `affected-final`.

1. Recorded probe leg C1a/C1b (candidate CLI, `/privatnost` row with link `/privatnost/`, and `/privatnost/` row with link `/privatnost`): PASS, exit 0, no `unresolved-ref`. On base the slash-free row leg was red (plan red run).
2. Recorded probe legs C2a/C2b (extracted base unit) and C2c/C2d (extracted secondary legal unit): PASS, exit 0, no `unresolved-ref` either spelling or unit kind.
3. Recorded probe legs C3a/C3b (candidate) and C3c (extracted): PASS, exit 1 with `unresolved-ref` for `/kontakt/` when the route appears only as a Notes Markdown link or as a backticked route before an em dash.
4. Recorded probe legs C4: omitted/`-`/missing give the same findings and exit 1 on head as required; an existing IA with no `## Page Hierarchy` halts exit 1 with `IA_TREE_INVALID` and no link findings in both checkers (C4c candidate, C4d extracted).
5. Recorded probe C5a: `0 differing files over 48 fixtures (base 5d3503b963cd)`, normalised route sets equal per file. C5b: existing fixture runner exits 0 with `[PASS]` per case, expectations unchanged.
6. Kept tests: `bun test --timeout=10000 --isolate ./.claude/hooks/tests/composition-spine.test.ts ./.claude/hooks/tests/page-identity.test.ts` PASS, 109 pass 0 fail, wall time 3.50s on the final run. Diff reading for B: the three consumers hold no IA route regex or tree-row parsing; the candidate wrapper and both `.js` checkers delegate to `readIaRoutes`, and the spine imports `readIaRoutes` from `../../skills/arch-create-ia/scripts/ia-routes`.

## Commands run

- `akrogon run-check --name criteria-green -- bun .../criteria-probe.ts <worktree>` pre-commit: `PROBE PASS all legs`, `check criteria-green: 0`, log `implementation/check-criteria-green-1797634595504-40202.log`.
- `akrogon run-check --name criteria-final -- bun .../criteria-probe.ts <worktree>` on head `da9868f2db`: `PROBE PASS all legs`, `check criteria-final: 0`, log `implementation/check-criteria-final-1797634722025-51695.log`. Excerpt:

```text
LEG C5a PASS 0 differing files over 48 fixtures (base 5d3503b963cd)
LEG C5b PASS exit=0 stdout="[PASS] 165-anchor-comment\n..."
PROBE PASS all legs
```

- `akrogon run-check --name spine-identity -- bun test --timeout=10000 --isolate ./.claude/hooks/tests/composition-spine.test.ts ./.claude/hooks/tests/page-identity.test.ts` pre-commit: 109 pass 0 fail, 3.46s, log `implementation/check-spine-identity-1797634603467-42249.log`.
- Same command as `spine-identity-final` on head: 109 pass 0 fail, 3.50s, log `implementation/check-spine-identity-final-1797634727701-53668.log`.
- `akrogon run-check --name affected-tests -- bun test --timeout=10000 --isolate extracted-entries-regressions.test.ts joint-step-order.test.ts landing-label-coverage.test.ts thin-composition-gates.test.ts` pre-commit: 32 pass 0 fail, 5.54s, log `implementation/check-affected-tests-1797634634660-46787.log`.
- Same command as `affected-final` on head: 32 pass 0 fail, 5.60s, log `implementation/check-affected-final-1797634733395-54933.log`.
- `node --check check-candidate-bindings.js` PASS and `node check-candidate-bindings.js --help` printed usage, confirming the candidate CLI still loads under node without loading the `.ts` reader on an IA-less path.
- `bun run hooks:typecheck` PASS (exit 0).
- `akrogon verify` on head `da9868f2db135fc8961fa3b7f51e561d81209052`: `verify setup: 0`, `verify cheap: 0`, `verify leaf da9868f2db...: green`. Setup log `implementation/check-setup-1797634736608-56009.log` (mtime 23:58:56), cheap log `implementation/check-cheap-1797634745410-56009.log` (mtime 23:59:05), so the verify wall time was seconds, under 10s between those log writes plus its own staging.

## Docs check

Before the last verify, one read-only helper on A's own model was given only the leaf worktree, the base-to-head diff, and the docs-check task. It searched tracked guidance text and pictures (excluding fixtures, recordings, and history) for the removed regex reading, the new reader name, both CLIs, the spine, and the fixture trees, and compared old and new fixture route sets. Result: nothing false and nothing missing. The validator and coverage docs only say the IA site tree supplies known routes and that `-`/omitted IA means no IA file, which stays true; no guidance lists the arch-create-ia scripts exhaustively, so the new library file needs no entry. No doc edits were made.

## Known limitations and unverified criteria

- None known. Criteria 1-6 are proven as recorded above. Criterion 6's no-regex-copy part remains the reviewing seat's diff reading, as the brief states.
- No paid or live call was made.
