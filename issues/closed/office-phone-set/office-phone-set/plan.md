# Plan: office-phone-set

## Read-first

- `issues/open/office-phone-set/office-phone-set/brief.md` — done-criteria
- `issues/open/office-phone-set/office-phone-set/design.md` — locked scope, pick 1a union, stated limits
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — flag loop (~line 305), `businessContact` construction (~line 415), usage header
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — contact-mismatch rule (~lines 951-992), `normPhone`
- `.claude/skills/admin-add-business-records/scripts/business-facts.ts` — `GBP_FILE`, `factsFileExists`, `readGbpProfiles`, `GbpOffice.phone: string | null`
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveDeclaredArtifact` (~line 138), `TAMDOMA_TEST_SPEC_ROOT` (`specBaseDir`)
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — frontmatter `inputs`, Gate 13 command lines and `--phone` bullet
- `.claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` — flag forwarding loop (changed in the test commit)
- `.claude/skills/design-create-compositions/test/office-phone-set.test.ts` — criterion-3 spec-root cases (test commit)
- `.claude/hooks/infrastructure/handoff-resolver.ts` — `draft` (~line 1096), `resolveReceivingManifest` in `subroutine-registry.ts` (~line 294), `resolveDependencyEntry`/`resolveCanonicalCandidate` (~lines 952-984), `activeRequiredEntries` (~line 149)
- `.claude/workflow/skill-dependencies.yaml` — `business_data_path` entry already carries `shared_business_mode: exact` + `canonical_paths: [/.spec/shared/business/]`
- `.claude/hooks/tests/receiving-contract-draft.test.ts` — draft harness (`stageDeliverables`, `runDraft`)
- `.claude/hooks/tests/landing-composition.test.ts` — `stageLandingInputs` needs the same `.spec/shared/business` staging (existing-case fallout, see D6)
- `.claude/hooks/tests/composition-spine.test.ts` — criterion-5 replay (~line 1993)
- `issues/chart/composition-contracts/slots/leaf-review-B.md` LR1-LR3, `leaf-review-D.md` P1-P4 — corrections this plan carries

## Decisions

- **D1 — flag name `--business`** (design's open question). Repo convention: every consumer script taking `business_data_path` names its flag `--business` (`check-business-facts.ts`, `plan-pages.ts`, `verify-section-traceability.ts`, `assemble-wireframes.ts`). Gate 13 passes `--business <business_data_path>` on both website and landing commands.
- **D2 — CLI boundary.** `check-candidate-bindings.js`: `--business` joins the value flag list. When present, resolve it through `resolveDeclaredArtifact` (lazy `require('../../_shared/libraries/repo-paths/index.ts')`, same lazy pattern as `landing-census`). When `factsFileExists(resolved, GBP_FILE)` is true, `readGbpProfiles(resolved)` supplies `offices[].phone`; a reader error propagates through `halt('INVALID_INPUT', error.message)` — the halt body names `facts/gbp-profiles.yaml` via the reader's own message, and the `expectHalt` fixture path pins it. `expectedPhones` = nonblank `offices[].phone` values plus `--phone` when given.
- **D3 — `businessContact` carries a phone set.** `businessContact` gains `phones: string[]` (normalized record phones); scalar `phone` stays for `--phone`. `businessContact` is constructed when any of `phones`, `phone`, `email` is present — a record with zero nonblank phones and no `--phone` produces an empty expected set, which skips the phone rule exactly like an absent record while `email` keeps working independently (LR2's "no phone finding", not "no contact finding").
- **D4 — set membership in `candidate-binding.js`.** `expectedPhones` (normPhone of each record phone + `--phone`) replaces `expectedPhone`: `found` fails `contact-mismatch` when it is not a member. A one-member set prints today's exact finding text (`expected=<single>`). A multi-member set prints `expected=` + comma-joined normalized members in record order then `--phone`; deduped. `normPhone` stays the single copy; email path untouched. `check-extracted-entries.js` passes no `businessContact` and is unchanged.
- **D5 — subroutine declaration is `required` at top level.** `resolveReceivingManifest` picks `finalize/composition-validator.md` frontmatter; `activeRequiredEntries` only iterates `required` + active `variants[].required`. `optional` keys never reach `resolveDependencyEntry`, so `business_data_path` must be `required` on the subroutine for the draft to bind it (registry `shared_business_mode: exact` then resolves `/.spec/shared/business/` as source `shared_business`, no registry diff — `input_producers.business_data_path` already exists; `generate-skill-deps` produces only `produces[]` rows, so `skill-dependencies.yaml` is unchanged — this answers the design's second open question). Gate 13 text updates: both command lines gain `--business <business_data_path>`; the `--phone` bullet says it carries the main number (website: `business/info.md` main phone; landing: the landing copy's phone when it has one) and that office phones come from the business record; the input table gains `business_data_path`.
- **D6 — no blueprint rows.** The criterion-4 case drafts `business_data_path` with only the subroutine declaration; the four blueprints' `composition-maps-finalize` rows are added only if the draft still lacks it (leaf-review-D P3). Existing-test fallout the declaration causes, repaired in the product commit: `landing-composition.test.ts` `stageLandingInputs` gains `.spec/shared/business` staging (its criterion-1 finalize draft goes MISSING otherwise); `receiving-contract-draft.test.ts` staging already covers the recorded-redraft case (`check.plan-c4-draft` run showed criterion-1 website drafts stay RESOLVED with the stage; the recorded-redraft test needs the same root staged — `stageDeliverables` is not called there, so the plan's product commit adds `fs.mkdirSync` for `.spec/shared/business` beside it or inside the test). `client-voice-spine.test.ts` chain proof already stages `.spec/shared/business` (`stageChain`, line ~2606).
- **D7 — stale recordings stay stale.** The Gate 13 text change stales composition-spine `stage-2`, `finalize` and `landing/*` recordings by content; the held `composition-spine-rerecord` leaf re-records them after this leaf lands (contracts pick 6). Nothing here touches `recordings/`; criterion 5's replay is static-artifact only (the CLI is live, the composition is recorded, no `--business` flag — today's path) and must stay green.

## Interfaces

- CLI: `--business <dir>` — business data root holding `facts/gbp-profiles.yaml`; repo-rooted `/...` spellings resolve through `resolveDeclaredArtifact`.
- `businessContact = { phones?: string[], phone?: string, email?: string }` — `phones` are nonblank `offices[].phone` verbatim; `phone`/`email` keep today's scalar contract.
- Finding text: single expected → `expected=<digits>` (unchanged); set → `expected=<digits>,<digits>,...`.
- Reader contract: `readGbpProfiles` throws `BusinessFactsError` with `code: MISSING_BUSINESS_DATA|YAML_INVALID|FIELD_INVALID|UNKNOWN_KEY` and detail naming `facts/gbp-profiles.yaml`; `factsFileExists` guards the absent-record case, so `MISSING_BUSINESS_DATA` never surfaces.

## Units and waves

| Unit | Owned paths | Shared test resource | Depends on |
|------|-------------|----------------------|------------|
| U1 | `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`, `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` (D2, D3, D4) | none | — |
| U2 | `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` frontmatter + Gate 13 (D5); `.claude/hooks/tests/landing-composition.test.ts` stage fix + `.claude/hooks/tests/receiving-contract-draft.test.ts` recorded-redraft stage (D6) | none | — |

One wave of 2 units. U2's frontmatter change is what makes the criterion-4 draft bind `business_data_path`; the two test-file staging repairs ride with it because they only exist to satisfy that declaration.

Docs checklist: `composition-validator.md` is the only doc carrying Gate 13 command text. `design-create-compositions/SKILL.md` input table names handoff inputs at skill level (input spec section ~line 168) — check whether it lists finalize inputs; the subroutine owns the receiving manifest, so SKILL.md gets `business_data_path` only where its own finalize-input list is complete (reviewer judges). `kit/quickref.md`/`kit/contracts.md` name no Gate 13 flags — one line each verified by grep at implement, no doc change expected. `_shared/business-data-discovery.md` is a reader guide, unchanged. No human docs name the `--phone` contract.

## Criterion 1 — record phones plus --phone union passes, outsiders fail

Fixture cases (committed `84494705e9`): `office-phone-union` (record A/B + `--phone` C; page shows A,B,C → exit 0), `office-phone-mismatch` (same + D → exit 1, one contact-mismatch line on D), `office-phone-no-flag` (record A/B, no `--phone`, page shows literal C → exit 1).

- Proof command: `bun .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` via `akrogon run-check`. Size: seconds. Rerun: any leaf head change.
- Red evidence (intended, missing behavior): `check plan-c12-fixtures: 1` — all five new cases halt `INVALID_INPUT: unknown flag --business` (log `implementation/check-plan-c12-fixtures-1795247004005-1523007.log`); existing cases all PASS.
- Condition trace (D2/D3/D4 vs "A,B,C pass; D fails; no-flag C fails"):
  - union-not-replace (LR1: an impl ignoring `--phone` once a record exists) — `office-phone-union` fails: the literal C misses the set. Reachable break is caught by construction; shown red on the flag-absent head above (the maximal violation: no record is read at all). No temporary-edit red needed — main itself holds the violated state (path-like-copy plan precedent).
  - record-only mode (an impl reading only offices, printing the union but never checking `phone` props against it) — `office-phone-no-flag` fails: `found=15550103` is not in {A,B}.
  - membership direction inverted (a value passes only when outside the set) — `office-phone-union` exit 0 fails.
  - dedup collapse (set printed unsorted/non-joined) — `office-phone-mismatch`/`office-phone-no-flag` pin the exact `expected=` line.

## Criterion 2 — absent record keeps today's verdicts; null record and malformed record behave

Fixture cases: existing `phone-mismatch`, `phone-format-match`, `contact-match`, `writer-phone-match`, `writer-phone-mismatch` (all unchanged, no `--business`) keep their expected text; `office-phone-null-skip` (all offices `phone: null`, no `--phone`, literal phone bound → exit 0, no phone finding); `office-phone-malformed` (`phone: [not, a, phone]` → exit 1 halt naming `facts/gbp-profiles.yaml`, expected `FIELD_INVALID` detail via `expectHalt` substring `facts/gbp-profiles.yaml`).

- Proof command: same fixture runner. Size: seconds. Rerun: same.
- Red evidence: same `check plan-c12-fixtures: 1` run — the two criterion-2 cases halt on the unknown flag.
- Condition trace:
  - absent record → no `--business` flag → `businessContact` has only `--phone`; the five existing cases pin identical text (regression coverage, not new cases).
  - null-armed set (an impl treating `phone: null` as a phone value or arming on the record's presence alone) — `office-phone-null-skip` fails.
  - silent skip on malformed record (an impl catching the reader error and continuing) — `office-phone-malformed` expects exit 1 with the reader's file name; a skip would exit 0 with no finding.
  - `factsFileExists` ordering: a missing file must not reach `readGbpProfiles` (which throws `MISSING_BUSINESS_DATA`); absent `facts/gbp-profiles.yaml` under a real `--business` dir is indistinguishable from absent record — the skip path. `office-phone-union` proves the file is found, not skipped.

## Criterion 3 — repo-rooted spelling resolves under TAMDOMA_TEST_SPEC_ROOT

Test file (committed): `.claude/skills/design-create-compositions/test/office-phone-set.test.ts` — spawns the real CLI with `--business /.spec/shared/business/` and `TAMDOMA_TEST_SPEC_ROOT` pointing at a tmp spec root staging `spec-root/business/facts/gbp-profiles.yaml`. Test 1: composition shows A,B,C → exit 0, empty stdout. Test 2 (discriminator): mutated composition shows D → exit 1 with `contact-mismatch`/`found=15550104`; without spec-root resolution `/.spec/shared/business/` does not exist under the checkout root, the record is skipped, the rule disarms and exit would be 0.

- Proof command: `bun test --isolate ./.claude/skills/design-create-compositions/test/` (the suite command the brief names). Size: seconds. Rerun: any CLI or repo-paths change.
- Red evidence: `check plan-c3-specroot: 1` — both tests fail (`unknown flag --business`, log `implementation/check-plan-c3-specroot-1795247006918-1528551.log`).
- Condition trace:
  - resolve-before-read (an impl passing the raw spelling to `factsFileExists`) — test 1 fails exit 0→1; test 2 fails because the record silently skips.
  - spec-root override ignored (an impl resolving `/.spec/` under repoRoot) — same failure mode; the repo checkout has no `.spec/shared/business`.
  - `detectRepoRoot` env guard: the child inherits `CLAUDE_PROJECT_DIR`? The test env copies `process.env` — check at implement that a leaked `CLAUDE_PROJECT_DIR` into the child would throw (git-toplevel guard) and unset it in `env` for determinism. Plan note: strip `CLAUDE_PROJECT_DIR` from the spawned env to keep the child on cwd detection.

## Criterion 4 — drafted finalize handoffs carry business_data_path from shared_business

Test case (committed): `finalize drafts bind business_data_path from the shared-business contract` in `receiving-contract-draft.test.ts` — for each of the three website blueprints and the landing blueprint, seeds `composition-maps-finalize`, stages `.spec/shared/business` (new `stageDeliverables` line, committed), drafts, asserts `inputs.business_data_path === '/.spec/shared/business/'` and a `resolved_fields` entry `source === 'shared_business'`.

- Proof command: `bun test --isolate ./.claude/hooks/tests/receiving-contract-draft.test.ts`. Size: seconds. Rerun: subroutine frontmatter, registry or resolver change.
- Red evidence: `check plan-c4-draft: 1` — `Received: undefined` for `inputs.business_data_path` (log `implementation/check-plan-c4-draft-1795247009883-1530115.log`); the other 262 tests stay green because the staged dir is inert without the declaration.
- Condition trace:
  - optional-not-required (an impl declaring `business_data_path` under `optional`) — the draft never reaches `resolveDependencyEntry`; `inputs.business_data_path` stays undefined → test fails.
  - variant-scoped declaration — same; it must be top-level `required`.
  - registry drift — `shared_business_mode: exact` + `canonical_paths` already exist; no `skill-dependencies.yaml` edit (D5).
  - fallout: `landing-composition.test.ts` criterion-1 drafts go MISSING without `.spec/shared/business` staging (D6); the recorded-redraft test in this file likewise needs the staged dir — product commit repairs both; verified green by rerunning this suite + `landing-composition` at implement end.

## Criterion 5 — composition-spine replay with --phone stays clean

- Proof command: `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts`. Size: ~2.5s + astro build segments. Rerun: any leaf head change to the CLI or binding lib.
- Green at planning: `check plan-c5-spine: 0` (log `implementation/check-plan-spine-baseline-1795246816066-1461326.log`).
- Condition trace: the replay passes `--phone +1-555-0100` and no `--business`; the code path must be identical to today when the flag is absent (D3's construction condition). `phones` absent + scalar phone present → single-member expected → today's text and verdicts.

## Baselines

- `check plan-fixtures-baseline: 0`, `plan-skilltests-baseline: 0`, `plan-drafttest-baseline: 0`, `plan-spine-baseline: 0`, `plan-landing-baseline: 0` — all green on the leaf base (logs under `implementation/`).

## Notes for review

- B's standing dissent (pick 1a vs 1b) is recorded in the design; the operator's locked pick is the union — the plan builds it and keeps the "right office on right page" stated limit untouched.
- `--business` absent + malformed or missing record: today's behavior (no record read) — the flag is the only path to the reader.
- `emitOnce` dedup keeps one contact-mismatch line per offending value; multi-office pages with several wrong numbers print one line each, matching today's shape.
- Recorded finalize/landing handoffs and Gate 13 text in `composition-spine` recordings are intentionally not touched (D7); the held re-record leaf re-records them.
