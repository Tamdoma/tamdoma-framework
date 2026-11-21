# Implementation report: provider-exclusion-list

Slot A, implement, 2026-11-19. Delegated: one wave, two workers (U1 code, U2 docs).

## Base and head

- Base `AKROGON_BASE` f491e9678f308cae631c51e3f430026684ea8f06.
- Refresh before units: branch up to date (head 85292e20f, base f491e9678). Refresh after the last unit: up to date (head 1a714c342, base unchanged). No refresh moved the branch.
- Committed head: 1a714c342e7d2da1b361d5fd797c8fbc04b424a5.

## Commits

- 85292e20f test: criterion tests (plan.synthesis).
- 458dbb52d feat: U1, cherry-picked from worker commit 41046c1a4.
- d6a03ecd8 docs: U2, cherry-picked from worker commit 0cb940086.
- 1a714c342 docs: A's one-line fix. After U2 inserted the new step 4 in search-providers.md, step 5's "Otherwise, launch" pointed at the list step. It now reads "When the set is not empty, launch".

No test file changed after planning. No `Test-Change` trailer needed. No grants and no paid or live operations.

## Changed files and reasons

- `.claude/skills/arch-discover-providers/schemas/excluded-providers.schema.json` (new). Closed list schema (D2).
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts`. New exports: `ExcludedProvider`, `ExclusionDrop`, `exclusionListPath` (D1), `excludedObservations` (D4-D6). Private helpers: `readExclusionList` (D2), `shortCity` (D7), `dropLine` (D9). `BuildOptions.excluded`. `buildProviders` runs `excludedObservations` before the no-review early return and groups only kept observations. The fresh-build halt adds ` (<n> excluded by excluded-providers.json)` only when n > 0. `runCheck` prints `MISSING providers <city>` with exit 3 for an exclusion-caused shortfall (D8). `main` prints the drop lines before `wrote` (D9).
- `subroutines/discovery/search-providers.md`. New step 4: list path, both layout conditions, the matching rule, never record a listed business. New Top-up section. New halt named in Output (D11).
- `subroutines/finalize/build-providers-file.md`. The script reads the list itself. Drop lines. `EXCLUDED_PROVIDER_IS_CLIENT` is in the exit-1 list and the stop clause (D11).
- `SKILL.md`. Step 2 exit 3 routes `MISSING providers <city>` to a top-up. Checklist line and Input Rules sentence updated (D11).
- `kit/quickref.md`. Flow exit 3 and a Halts row added (D11).

## Proofs on 1a714c342

| Criterion | Command | Result |
|---|---|---|
| C1-C5 (tests) | `akrogon run-check --name pel-tests -- bun test ./.claude/skills/arch-discover-providers/test/provider-exclusion.test.ts` | `check pel-tests: 0 .../implementation/check-pel-tests-1795118008961-3434832.log` (11 pass, 0 fail) |
| C4 deliberate break (client halt disabled) | `akrogon run-check --name pel-break-client -- bun test ./.claude/skills/arch-discover-providers/test/provider-exclusion.test.ts -t "criterion 4"` | `check pel-break-client: 1 .../implementation/check-pel-break-client-1795118009779-3435236.log` (both client cases fail, URL case passes). Break reverted, `git status` clean. |
| C5 main behavior (existing suite) | `akrogon run-check --name pel-build-providers -- bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts` | `check pel-build-providers: 0 .../check-pel-build-providers-1795118009322-3434962.log` (73 pass) |
| C5 fixture network, plus typecheck and scan | `akrogon verify` (configured `cheap`) | `verify cheap: 0 .../implementation/check-cheap-1795118039343-3436567.log`, `verify leaf 1a714c342...: green`. Wall time 26s. |
| C6 docs function check | `akrogon run-check --name pel-repair-text -- bun test ./.claude/hooks/tests/repair-rule-text.test.ts` | `check pel-repair-text: 0 .../check-pel-repair-text-1795118009509-3435109.log` (18 pass) |
| C6 docs content | Reviewing seat's reading | Pending B |

Worker evidence: U1 `u1-exclusion` 0, `u1-build-providers` 0, `u1-typecheck` 0, `u1-break-client` 1. U2 `u2-repair-text` 0, `u2-skills-scan` 0. Logs are under `implementation/`. After each cherry-pick: `pick-u1` 0, `pick-u2` 0.

## Implementation notes

- U1 finds kept observations by matching each one against the list again, not by object identity with the drop list. The result is the same, since both use `firstMatch`.
- `main` (build path) now runs `validateConfig` before reading the list, because it needs `network_id` for the path. When both the config and the observations are invalid, the config error is reported first. The halt code (`PROVIDERS_SCHEMA_INVALID`) is unchanged, and valid inputs are unaffected.
- `main` calls `excludedObservations` a second time after `buildProviders` to get the drops to print. It is pure and cheap.

## Known limitations

- Whether the search session follows the skip and top-up rules is unproven. No search recorder exists, so the build filter is the guarantee (C6).
- `MISSING providers <city>` names one city per check (D10).

## Unverified criteria

- C6 content waits for the reviewing seat's reading.

## check.fix 2026-11-19 (review-B Handed to A: F3)

- Prior reviewed base f491e9678, prior reviewed head 1a714c342. Before the repair: head 8ed067d62 (B's F1/F2 doc repairs on top), base f491e9678. Refresh: up to date, no move. Handed-off base f491e9678, head 2c6006d8aa9342b84b9417c14c30d34f5f2c3941.
- F3 repair, commit 2c6006d8a (`Test-Change` trailers for the test file and the new fixture):
  - The C5 cases no longer derive their expected bytes from the current `buildProviders`. They read `test/fixtures/providers-exclusion-main-baseline.json`.
  - That file is the `providers.json` written by `build-providers.ts` at main f491e9678, from a detached base worktree (since removed). Inputs: the C5 synthetic observations, `config-two-review-cities.json`, `--min-providers 12`.
  - Generated with `/var/tmp/akr-1000/6855/a6467484/claude-1000/-home-ivan--akrogon-worktrees-framework-provider-exclusion-list/b50a8926-4493-4138-98d3-22037a9fdb18/scratchpad/synth.py`, which applies the same three edits as `syntheticObservations()`.
- Evidence:
  - Green with the new expectation: `check f3-c5-green: 0 .../implementation/check-f3-c5-green-1795118602184-3813922.log`.
  - Deliberate break (provider order reversed in `buildProviders`): `check f3-c5-break-reorder: 1 .../implementation/check-f3-c5-break-reorder-1795118606838-3814473.log`. All 3 C5 cases fail. Break reverted, tree clean.
- Proofs on 2c6006d8a:
  - `check pel-tests: 0 .../check-pel-tests-1795118616371-3815365.log` (11/11).
  - `check pel-repair-text: 0 .../check-pel-repair-text-1795118616529-3815521.log`.
  - `verify leaf 2c6006d8a...: green` (`check-cheap-1795118639558-3815646.log`).
  - `pel-build-providers` was not rerun: `build-providers.ts`, its test and its fixtures are unchanged since its green run on 1a714c342.
