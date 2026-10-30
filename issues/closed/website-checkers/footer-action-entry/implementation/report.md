# Implementation report: footer-action-entry

Slot A, `implement` phase, delegated run (plan waves: U1+U2 in wave 1, U3 in wave 2).

## Base and head

- Base (`AKROGON_BASE`): `5b8293dcfc` (origin/main at implement end)
- Committed head: `0564cbb9ed`
- Refreshes: fetch+rebase before wave 1 onto `bacdbf1eb5` (head replayed to `b0507b361f`); final fetch+rebase onto `5b8293dcfc` after all units landed. No conflicts.

## Changed files and reasons

### Planning commits (red-first tests)

- `9852cb0efb` — six nav-closure fixtures (`consent-open` accept; `footer-action-{unknown,blank,both,neither}`, `desktop-action` refuse), `verify-nav-closure.js` selfTest cases + `expectedFindingContains` tuple element, `verify-canonical-data-source-fixtures.js` `pass-related-page-routes-footer` record + fixture.
- `e27650d4bb` — `build-seed.test.ts` happy-path footer-action injection + absence assertion.

### Wave 1 (two workers, parallel)

- `65333e87fc` (worker sa-1, U1) — `lib/navigation/index.js`: `NAVIGATION_ACTIONS` export, `invalidLink` refuses `action`, new `invalidFooterLink` for the footer union, `invalidNavigationSpec` footer loop switched, `projectRelatedPageRoutes` skips non-string `href` at container collect and emit. `verify-canonical-data-source-fixtures.js`: county-grouped footer fallback filters to string `href` (D6).
- `27f978fa25` (worker sa-2, U2) — `build-seed.ts`: footer menu loop `continue`s on non-string `href`; action entries emit no item.

### Wave 2 (one worker)

- `0564cbb9ed` (worker sa-3, U3) — contract text in `contracts.md`, `composition-validator.md` Gate 5, `typed-nav-rendering.md`, `shared-data-prepass.md`, `canonical-data-sources.md`, `consent-lifecycle.md`; `footer-action-contract-docs` record asserting the doc text.

Worker returns: sa-1 and sa-2 complete with cited green logs and commit IDs; sa-3 complete after one self-caught assertion-region fix (`\n## Validation Rules` anchor). Worktrees `footer-action-entry-u{1,2,3}` removed after each pick.

## Criterion proofs (rerun on final head `0564cbb9ed`)

- C1/C3: `akrogon run-check --name nav-closure-selftest -- node .claude/skills/dev-build-astro/scripts/verify-nav-closure.js --self-test` — exit 0, all 16 cases (`check nav-closure-selftest: 0 implementation/check-nav-closure-selftest-1793270961015-1970345.log`). `consent-open` passes closure; the other 10 pre-existing cases unchanged. Base-commit refusal of the action spec is proven by the planning red run (`NAV_CLOSURE_SPEC_INVALID:...href must be a string`) and by the permanent `footer-action-neither` case.
- C1/C3: `akrogon run-check --name canonical-fixtures -- node .claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` — exit 0, 19 records (`check canonical-fixtures: 0 implementation/check-canonical-fixtures-1793270961860-1970417.log`). `pass-related-page-routes-footer` resolves the footer container and emits `[terms, contact]` with no action entry; planning red was `[FAIL] Cannot read properties of null (reading 'split')`, reproducing #484.
- C1: `akrogon run-check --name build-seed -- bun test --isolate --timeout 240000 -t 'happy path' ./.claude/skills/dev-build-emdash/test/build-seed.test.ts` — exit 0, 1 pass / 84 expects in 8.01s (`check build-seed: 0 implementation/check-build-seed-1793270971658-1970730.log`). Footer menu carries no `Cookie settings` item; planning red was the item seeded as `#`.
- C2: refusal cases inside `nav-closure-selftest` — each names the entry path (`footer.columns[0].links[0]` / `desktop.items[0].groups[0].items[0]`): `href must be null when action is set`, `action must be a non-empty string`, `action must be one of: consent-open`, `href must be a string`, `action is not allowed`.
- C4: `[PASS] footer-action-contract-docs` inside `canonical-fixtures` asserts the union, closed list, projection skip and `data-consent-open` text in the five docs.

## Checks

- `akrogon verify` on `0564cbb9ed` — `verify leaf 0564cbb9ed5c55a3cefe0efd928b258f44b8321c: green` (single run, completed inside the 1200s command window; receipt kept by akrogon). `cheap` check log: `implementation/check-cheap-1793270992205-1971575.log`.

## Commands run

- `bun install --frozen-lockfile --backend=copyfile` (setup; workers ran it in their worktrees).
- `git fetch` / `git rebase origin/main` twice, clean.
- Three `akrogon run-check` commands above (seconds each; build-seed 8.01s).
- `akrogon verify` (minutes-scale suite run; green).

## check.fix round (review-B F2)

B repaired F1 itself (`5d725fc7` reproduction, `a7971655` product fix; replayed as `01ffff3d86`, `c9374857f5` after rebase onto `0d3236aebd`). F2 was handed to A as a test-expectation correction:

- `7381536015` — `footer-action-contract-docs` prose-sensitive regexes (`are carried unchanged`, `are skipped by the slice`, phrasing-bound canonical rows, footer/data-consent-open co-occurrence) replaced with literal-identifier checks: closed list spelling, `{label, href: null, action}` shape, `action` key in the two footer-reading slices, fixture name, `data-consent-open`. `Test-Change` trailer cites review-B F2. Documentation text unchanged.
- Proofs rerun on `7381536015`: `nav-closure-selftest` exit 0, 18 cases incl. B's parent-action reproductions (`implementation/check-nav-closure-selftest-1793271697605-2583234.log`); `canonical-fixtures` exit 0, `[PASS] footer-action-contract-docs` (`implementation/check-canonical-fixtures-1793271691582-2577163.log`); `build-seed` exit 0, 84 expects in 11.68s (`implementation/check-build-seed-1793271711208-2586381.log`); `akrogon verify` green on `7381536015`.
- Refresh: rebased onto `0d3236aebd` before repair; prior base `5b8293dcfc`, prior head `5b733b4364`, handed-off head `c9374857f5`.

## Known limitations and unverified criteria

- No browser test that the rendered button reopens the banner: the design locks this out (a fixture page proves nothing about generated output). The `data-consent-open` contract is text-only by design; `verify-consent-lifecycle.js` unchanged per the design's exclusions.
- No unverified done-criteria; all four are green on the final head.
- No credentials, grants, or paid actions were needed. `Missing:` env lines: none required.
