# Implementation report: office-phone-set

Base `008cc39638` (origin/main at pass start; refresh ran, branch already current). Committed head `289ff07cc43d3c54be444823b35c6ccdeece7db4`. Delegated run: one wave of 2 units, workers in `-u1`/`-u2` worktrees at `128d37b395`, commits cherry-picked onto the lane, worktrees removed.

## Changed files and reasons

**Worker 1 (commit `91ae864780`, picked from `578cfc2599e`):**
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — `--business` flag; resolves through `resolveDeclaredArtifact`; `factsFileExists`/`readGbpProfiles` supply nonblank `offices[].phone` into `businessContact.phones`; reader errors halt `INVALID_INPUT` with the reader's message; absent file = no record.
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — phone side of `contact-mismatch` is set membership over record phones + `--phone` (deduped, record order then `--phone`); `expected=` joins the set so one-member text is byte-identical; empty set skips; email unchanged.

**Worker 2 (commit `0e7f954d3a`, picked from `fb1edc3d`):**
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — `business_data_path` top-level `required` in frontmatter + Input-table row; `--business <business_data_path>` on both Gate 13 command lines; `--business` bullet and `--phone` split main-vs-office wording.

**A's commits:**
- `84494705e9`, `1492d0e79c`, `128d37b395` — the leaf's planned tests (committed during plan.synthesis: 5 fixture cases + spec-root fixture + `office-phone-set.test.ts` + criterion-4 draft case + `--business` flag forwarding in the fixture verifier).
- `289ff07cc4` — test corrections + staging repairs:
  - `office-phone-set.test.ts`: `TAMDOMA_TEST_SPEC_ROOT` now points at `<tmp>/.spec` (convention confirmed in `admission-skill-catalog.test.ts:144`; worker mismatch M1 — the bare root resolved to `<tmp>/shared/business` and silently skipped the record).
  - `spec-root/component-map.json`: `astroComponent` `../../components/…` → `../components/…` (worker mismatch M2 — valid one level deeper under `cases/` only).
  - `receiving-contract-draft.test.ts`: criterion-4 landing leg binds `offer_slug: PROJECT` — `project_binding: offer_slug` threw `PROJECT_BINDING_CONFLICT` "spine-plumbing" vs "offer-a" (worker-2 L1; unreachable until the website legs went green).
  - `landing-composition.test.ts`: `stageLandingInputs` stages `.spec/shared/business` (plan D6 staging repair — the new required input must exist on disk for the draft to bind).
  - `receiving-contract-draft.test.ts` recorded-redraft needed no repair: the recorded handoff already carries `business_data_path` in `inputs`, so `resolveImmediateEntry` binds it as `existing_handoff`.

## Commands run and results

Worker 1 grant count: 1 brief, 1 worker turn (model: session-scoped `devin/swe-2-max`); worker 2 same. No paid-session commands run by either worker.

| Proof | Command | Commit | Result |
|-------|---------|--------|--------|
| C1+C2 fixture cases | `akrogon run-check --name c12-fixtures -- bun .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` | head at run `0e7f954d3a` + working-tree test fixes (content now `289ff07cc`) | `check c12-fixtures: 0` — all cases PASS incl. the 5 new, exact expected strings |
| C3 spec-root | `akrogon run-check --name c3-specroot -- bun test --isolate ./.claude/skills/design-create-compositions/test/` | same | `check c3-specroot: 0` — 20 pass |
| C4 draft | `akrogon run-check --name c4-draft -- bun test --isolate ./.claude/hooks/tests/receiving-contract-draft.test.ts` | same | `check c4-draft: 0` — 263 pass incl. `business_data_path === '/.spec/shared/business/'` source `shared_business` on all 4 blueprints |
| C5 spine replay | `akrogon run-check --name c5-spine -- bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts` | same | `check c5-spine: 0` — 110 pass |
| Landing fallout | `akrogon run-check --name landing -- bun test --isolate ./.claude/hooks/tests/landing-composition.test.ts` | same | `check landing: 0` — 11 pass |
| Resolver suite | worker-2 `check resolver-after` | `fb1edc3d` worktree | `check resolver-after: 0` — 138 pass |
| Typecheck | worker-2 `check typecheck` + inside `akrogon verify` | `fb1edc3d` / `289ff07cc` | `check typecheck: 0` |
| Full verify | `akrogon verify` (fresh checkout, every configured check) | `289ff07cc` | `verify leaf 289ff07cc43d3c54be444823b35c6ccdeece7db4: green` |

Log paths under `implementation/check-*.log`.

## Worker returns folded

- Worker 1 report: `implementation/report-1.md` — green fixtures/tests on its head; returned mismatches M1/M2 (fixture-side corrections, applied by A in `289ff07cc4`).
- Worker 2 report: `implementation/report-2.md` — manifest edit green; reported L1 (PROJECT_BINDING_CONFLICT staging bug, applied by A in `289ff07cc4`) and the expected `landing-composition` staging fallout (applied by A in `289ff07cc4`). Worker 2 noted one accidental `git stash` immediately popped — stash list clean, worktree intact.

## Known limitations and unverified criteria

- No blueprint `business_data_path` binding rows were needed: the draft resolves the input through `shared_business_mode: exact` once the subroutine declares it (plan P3 conditional satisfied — `skill-dependencies.yaml` untouched, confirmed by the deterministic-regeneration test in `receiving-contract-draft`).
- `composition-spine` recorded finalize/landing handoffs are intentionally stale re: Gate 13 text; the held `composition-spine-rerecord` leaf re-records them (plan D7). The criterion-5 replay uses recorded composition content + live CLI only.
- `emitOnce` dedups per offending value; multi-office pages with several wrong numbers print one `contact-mismatch` line each.
- All five done-criteria verified green. No unverified criteria.

## check.fix round 1 (2026-11-21)

B's repair commit `4e68b04671` fixed F1 (Gate 13 contact-check wording) on the lane. Handed to A: **F2** — two criterion-2 fixture cases on the existing runner.

- Added `cases/office-phone-empty-record/` (business dir present, no `facts/gbp-profiles.yaml`, scalar `--phone` mismatch → exit 1, one `contact-mismatch`) and `cases/office-phone-email-only/` (all-null offices record, no `--phone`, mismatched `--email` → exit 1, one email `contact-mismatch` only). Commit `2cf27c5e72` with `Test-Change:` trailers citing review-B F2 and criterion 2.
- Deliberate-break red evidence: made `businessContact` require `flags['--business'] === undefined`; both new cases went `FAIL exit=0 want 1` (break silently disables contact checks whenever a business dir is passed); reverted, `check f2-fixtures: 0` (`implementation/check-f2-fixtures-1795247870999-2050920.log`).
- `akrogon verify` on `2cf27c5e72e1e7edcfe68813cee295c96886dd1e`: green.
- Refresh: fetched origin/main; branch already current (B's `4e68b04671` sits on top; no rebase needed).
