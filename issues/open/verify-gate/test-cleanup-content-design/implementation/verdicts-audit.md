# W2-U6 verdicts: audit cluster

Unit: W2-U6. Owned scripts: `test:audit-design-impeccable`, `test:variant-review`, `test:ahrefs-env-runner`.
Shared-owned lines judged but never edited: `test:ahrefs-client` (names `_shared` + journey-strategy),
`test:redirect-continuity` (names technical-seo + test-verify + dev-build-redirects).
Unwired owned verifiers judged: backlink `verify-*.py`, `kit-smoke-check.py`, `smoke-promotion.ts`,
impeccable `check-review-summary.ts` (now wired onto `test:variant-review`).

## Baseline (step 1, D12)

- `bun run test:audit-design-impeccable` -> exit 0, 31 PASS lines (`PASS 01-pass-clean` ... `PASS allocate-absolute-path-unchanged`).
- `bun run test:variant-review` -> exit 0, `self-test ok: 13 cases`.
- `bun run test:ahrefs-env-runner` -> exit 0, 30 tests pass (ahrefs-runner only; aggregation test added later).
- `bun test ./.claude/skills/test-audit-journey-strategy/scripts/test/ ./.claude/skills/test-audit-backlink-portfolio/scripts/test/` -> exit 0, 55 pass / 0 fail across 3 files.
- `bun .claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts --self-test` -> exit 0, 8 PASS lines.
- `bun .claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts` -> exit 0, `promotion smoke passed`.
- `python3 kit-smoke-check.py` -> exit 0. `python3 verify-canonical-pull-fixture.py` -> exit 0.
- `python3 verify-diff-fixture.py` -> exit 0. `python3 verify-disavow-tail-build-fixtures.py` -> exit 0.
- `python3 verify-toxicity-and-spam-signals-kits.py` -> exit 0. `python3 verify-validation-fixtures.py` -> exit 0.
- **Baseline red**: `python3 verify-single-cohort-benchmark-fixture.py` -> exit 1, output:
  `single-cohort legacy bytes changed: kit/fixtures/canonical-pull/manifest.json`. Root cause: commit 570e12344
  added `discovery.query_location` to the canonical manifest without syncing the legacy-golden mirror. Fixture
  repair (golden input re-derived from the canonical source of truth, D5-permitted input change): added the same
  block to `kit/fixtures/single-cohort-benchmark/legacy-golden/manifest.json`. Post-repair: exit 0.

## Runner aggregation (D7)

- `test/run-fixtures.ts` (test:audit-design-impeccable): brief's "6 throws and 1 loop" is accurate about fail-fast
  shape, not the report loop. Per-case results were collected, but any exception inside a case (missing expected.json,
  unparseable contract YAML, missing rule file, missing blueprint frontmatter) threw out of `run()` and masked every
  later case; a contract-load error zeroed the whole run. Converted to I2: cases are named thunks collected through
  `collectResults` (per-case try/catch), `report` prints `PASS name` / `FAIL name <reason>`, exit = failures?1:0.
  Criterion-3 test: `test/run-fixtures-aggregation.test.ts` (two seeded throwers both named + non-zero exit; a second
  test proves collection continues past a failure).
- `scripts/verify-diff-fixture.py`: looped 9 fixture cases, `fail()` exited on the first. Converted to collect-all
  (`FAIL <case>: <error>` per case, exit 1 if any). Proof: `scripts/test/fixture-runner-aggregation.test.ts`.
- `scripts/verify-disavow-tail-build-fixtures.py`: sequential checks over 7 named cases, first failure masked later
  cases. Split into per-case functions + collect-all main. Proof: same test file.
- `scripts/kit-smoke-check.py`: iterated kit index rows, exited on first. Converted to per-row error collection.
  Proof: same test file.
- `scripts/verify-single-cohort-benchmark-fixture.py`: PAIRS loop of two byte-compare cases, exited on first.
  Converted to collect both `FAIL <path>` lines before exit 1. Proof: same test file.
- `scripts/verify-validation-fixtures.py`: already collect-all (accumulates errors across all groups). No change.
- `scripts/verify-canonical-pull-fixture.py`, `scripts/verify-toxicity-and-spam-signals-kits.py`: single-scenario
  assertion suites (no case iteration), kept as-is; fail-fast masks nothing.
- `scripts/smoke-promotion.ts`: one sequential E2E scenario with dependent stages (poison pass asserts state left by
  clean pass); not a case runner. Unchanged.
- `kit/scripts/review-variants.mjs --self-test`: already collect-all (`selfTest` collects errs per case, prints each
  PASS/FAIL). `kit/scripts/check-review-summary.ts --self-test`: already collect-all. No change.

## Verdict table (D4)

### test-audit-design-impeccable: test/run-fixtures.ts (test:audit-design-impeccable)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| RF1 01-pass-clean | test/run-fixtures.ts | keep | required-behavior | clean input yields no findings |  | n/a | contract: _shared/impeccable-design-contract |
| RF2 02-hard-fail-gradient-text | test/run-fixtures.ts | keep | required-behavior | gradient-text detected, blocking |  | n/a | |
| RF3 03-requires-calibration-nested-cards | test/run-fixtures.ts | keep | required-behavior | nested-cards rule_id surfaces |  | n/a | |
| RF4 04-non-renderable-svg | test/run-fixtures.ts | keep | required-behavior | svg input accepted |  | n/a | |
| RF5 05-waived-finding | test/run-fixtures.ts | keep | required-behavior | waived ids honored, non-blocking |  | n/a | |
| RF6 07-hard-fail-side-tab | test/run-fixtures.ts | keep | required-behavior | side accent border detected |  | n/a | |
| RF7 08-hard-fail-ai-color-palette | test/run-fixtures.ts | keep | required-behavior | AI palette detected |  | n/a | |
| RF8 09-hard-fail-overused-font | test/run-fixtures.ts | keep | required-behavior | overused font detected |  | n/a | |
| RF9 11-hard-fail-gray-on-color | test/run-fixtures.ts | keep | required-behavior | gray-on-color detected |  | n/a | |
| RF10 12-requires-calibration-monotonous-spacing | test/run-fixtures.ts | keep | required-behavior | repeated spacing token detected |  | n/a | |
| RF11 14-requires-calibration-icon-tile-stack | test/run-fixtures.ts | keep | required-behavior | icon tile above heading detected |  | n/a | |
| RF12 15-client-font-exempted | test/run-fixtures.ts | keep | required-behavior | client-fonts.json exemption works |  | n/a | |
| RF13 16-client-font-unlisted | test/run-fixtures.ts | keep | required-behavior | unlisted font still flagged |  | n/a | |
| RF14 rule-shape validation | test/run-fixtures.ts | keep | required-behavior | RULE_SCHEMA_MISMATCH on rule file drift; consumer: _shared contract files |  | n/a | guards the contract the skill docs consume |
| RF15 smoke-website-audit | test/run-fixtures.ts | keep | required-behavior | website blueprint audit adjacency |  | n/a | |
| RF16 smoke-landing-pages-audit | test/run-fixtures.ts | keep | required-behavior | landing blueprint audit adjacency |  | n/a | |
| RF17 smoke-single-phase-audit | test/run-fixtures.ts | keep | required-behavior | single-phase adjacency rule |  | n/a | |
| RF18 smoke-phase-triple-audit | test/run-fixtures.ts | keep | required-behavior | design triple shares one audit |  | n/a | |
| RF19 misnamed-content-verify | test/run-fixtures.ts | keep | required-behavior | content-verify must name unit stem |  | n/a | |
| RF20 pitch-design-audit-non-applicable | test/run-fixtures.ts | keep | required-behavior | no design phases => no audit |  | n/a | |
| RF21 allocate-empty-parent-attempt-1 | test/run-fixtures.ts | keep | required-behavior | first run dir is -1 |  | n/a | |
| RF22 allocate-gap-fills-2 | test/run-fixtures.ts | keep | required-behavior | lowest free slot wins |  | n/a | |
| RF23 allocate-precreated-advances | test/run-fixtures.ts | keep | required-behavior | advances past existing -1 |  | n/a | |
| RF24 allocate-failed-run-counts-used | test/run-fixtures.ts | keep | data | failed run dir counts as used, never reused |  | n/a | |
| RF25 allocate-ignores-other-phase | test/run-fixtures.ts | keep | required-behavior | other phase dirs ignored |  | n/a | |
| RF26 allocate-concurrent-distinct | test/run-fixtures.ts | keep | data | two concurrent allocations get distinct dirs |  | n/a | |
| RF27 allocate-spec-leading-slash-repo-root | test/run-fixtures.ts | keep | required-behavior | /.spec resolves under repo root, not fs root |  | n/a | |
| RF28 allocate-spec-slashless-equivalent | test/run-fixtures.ts | keep | required-behavior | .spec and /.spec equivalent |  | n/a | |
| RF29 allocate-absolute-path-unchanged | test/run-fixtures.ts | keep | required-behavior | absolute deliverable dir honored |  | n/a | |
| RF30 resolve-missing-with-complete-sibling | test/run-fixtures.ts | keep | required-behavior | exit 2 MISSING_INPUT with complete sibling |  | n/a | |
| RF31 resolve-other-phase-complete-does-not-satisfy | test/run-fixtures.ts | keep | required-behavior | other phase pair does not satisfy |  | n/a | |
| RF32 resolve-other-run-does-not-satisfy | test/run-fixtures.ts | keep | required-behavior | other run pair does not satisfy |  | n/a | |
| RF33 resolve-complete-pair-ok | test/run-fixtures.ts | keep | required-behavior | complete pair resolves |  | n/a | |
| RF34 runner collect-all | test/run-fixtures.ts | keep | required-behavior | converted to I2; criterion-3 test names two seeded failures |  | n/a | D7 conversion |

### test-audit-design-impeccable: kit/scripts/review-variants.mjs --self-test (test:variant-review)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| RV1 pass | kit/scripts/review-variants.mjs | keep | required-behavior | clean variant: pngs written, zero overflow, files[] hashes, plan fields copied |  | n/a | asserts parsed JSON fields (D6: meaning, not bytes) |
| RV2 overflow-360 | kit/scripts/review-variants.mjs | keep | required-behavior | 360 overflow measured, 1440 clean |  | n/a | |
| RV3 js-off-hidden | kit/scripts/review-variants.mjs | keep | required-behavior | js-off visibility delta measured |  | n/a | |
| RV4 reduced-motion-hidden | kit/scripts/review-variants.mjs | keep | required-behavior | reduced-motion newly_hidden named |  | n/a | |
| RV5 console-error | kit/scripts/review-variants.mjs | keep | required-behavior | injected probe records console errors |  | n/a | |
| RV6 root-absolute | kit/scripts/review-variants.mjs | keep | required-behavior | root-absolute ref recorded |  | n/a | |
| RV7 otf-asset | kit/scripts/review-variants.mjs | keep | required-behavior | disallowed font ext listed |  | n/a | |
| RV8 low-contrast | kit/scripts/review-variants.mjs | keep | required-behavior | low-ratio contrast pair detected |  | n/a | |
| RV9 no-motion | kit/scripts/review-variants.mjs | keep | required-behavior | empty motion_observed accepted |  | n/a | |
| RV10 approved-nav | kit/scripts/review-variants.mjs | keep | required-behavior | landing plan: one conversion action, first_screen per viewport |  | n/a | |
| RV11 two-actions | kit/scripts/review-variants.mjs | keep | required-behavior | two conversion actions measured |  | n/a | |
| RV12 two-variants | kit/scripts/review-variants.mjs | keep | required-behavior | per-variant failed_requests isolated |  | n/a | |
| RV13 missing-browser | kit/scripts/review-variants.mjs | keep | required-behavior | BROWSER_UNAVAILABLE, non-zero, no artifacts |  | n/a | |
| RV14 self-test aggregation | kit/scripts/review-variants.mjs | keep | required-behavior | collects errs per case, prints all FAIL lines |  | n/a | already I2 |

### test-audit-design-impeccable: kit/scripts/check-review-summary.ts (unwired -> appended to test:variant-review)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| CS1 all-3-present-accepted | kit/scripts/check-review-summary.ts | keep | required-behavior | valid summary accepted |  | n/a | consumer: rendered-variant-review subroutine summary.json contract |
| CS2 shared-hard-requirement-section-accepted | kit/scripts/check-review-summary.ts | keep | required-behavior | shared required structure never a repair target |  | n/a | |
| CS3 isolated-repair-recheck | kit/scripts/check-review-summary.ts | keep | required-behavior | repaired variant recorded |  | n/a | |
| CS4 repaired-then-converged-halted | kit/scripts/check-review-summary.ts | keep | required-behavior | halted-after-repair valid |  | n/a | |
| CS5 missing-variant | kit/scripts/check-review-summary.ts | keep | required-behavior | fewer than 3 variants rejected |  | n/a | |
| CS6 accepted-mismatch | kit/scripts/check-review-summary.ts | keep | required-behavior | accepted must equal verdict implication |  | n/a | |
| CS7 second-repair-per-variant | kit/scripts/check-review-summary.ts | keep | required-behavior | at most one repair per variant |  | n/a | |
| CS8 repaired-then-converged-not-halted | kit/scripts/check-review-summary.ts | keep | required-behavior | converged-after-repair must be halted |  | n/a | |
| CS9 self-test aggregation | kit/scripts/check-review-summary.ts | keep | required-behavior | loops all cases, reports each FAIL |  | n/a | already collect-all |

### test-audit-journey-strategy: scripts/test/ahrefs-pull-runner.test.ts (wired via shared-owned test:ahrefs-client; judged, line not edited)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| JP1 source-choice absent | scripts/test/ahrefs-pull-runner.test.ts | keep | required-behavior | SOURCE_CHOICE_MISSING halt |  | n/a | |
| JP2 source-choice web-search | scripts/test/ahrefs-pull-runner.test.ts | keep | required-behavior | SOURCE_CHOICE_NOT_AHREFS halt |  | n/a | |
| JP3 quota below projection | scripts/test/ahrefs-pull-runner.test.ts | keep | spend | AHREFS_QUOTA_BELOW_PROJECTED_NEED |  | n/a | blocks unbudgeted API spend |
| JP4 unlimited quota | scripts/test/ahrefs-pull-runner.test.ts | keep | spend | unlimited quota accepted, surfaces written |  | n/a | |
| JP5 api-key cap | scripts/test/ahrefs-pull-runner.test.ts | keep | spend | remaining=3000 < projected=3200 halts |  | n/a | |
| JP6 null workspace limit | scripts/test/ahrefs-pull-runner.test.ts | keep | spend | finite api-key cap used when workspace limit null |  | n/a | |
| JP7 null workspace usage | scripts/test/ahrefs-pull-runner.test.ts | keep | spend | finite limit + null usage halts |  | n/a | |
| JP8 missing API key | scripts/test/ahrefs-pull-runner.test.ts | keep | required-behavior | shared MISSING_ENV halt |  | n/a | |
| JP9 authority-snapshot | scripts/test/ahrefs-pull-runner.test.ts | keep | data | provenance-stamped rows + pull log append |  | n/a | fetch fully mocked |
| JP10 keyword-surfaces | scripts/test/ahrefs-pull-runner.test.ts | keep | data | kd normalized, log appended |  | n/a | |
| JP11 cost warnings | scripts/test/ahrefs-pull-runner.test.ts | keep | spend | absent cost header recorded as warning |  | n/a | |

### test-audit-journey-strategy: scripts/test/diffusion-scorer.test.ts (wired via bun test only; judged)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| DS1 deterministic band+hash | scripts/test/diffusion-scorer.test.ts | keep | data | same input => same band and 64-hex hash |  | n/a | |
| DS2 hash changes on input change | scripts/test/diffusion-scorer.test.ts | keep | data | codebook_version bump changes hash |  | n/a | |
| DS3 promoted snapshot calibration | scripts/test/diffusion-scorer.test.ts | keep | required-behavior | rank-order pass in us+hr |  | n/a | |
| DS4 version equality | scripts/test/diffusion-scorer.test.ts | keep | required-behavior | fixture/snapshot/codebook versions lockstep; consumer: tracked calibration snapshot + codebook |  | n/a | |
| DS5 authored v2 ladder | scripts/test/diffusion-scorer.test.ts | keep | required-behavior | shared-market slices + authoring margins |  | n/a | |
| DS6 seed snapshot demotes | scripts/test/diffusion-scorer.test.ts | keep | required-behavior | seed => demoted, analyst/directional |  | n/a | |
| DS7 duplicate/missing subjects | scripts/test/diffusion-scorer.test.ts | keep | required-behavior | CURVE_SUBJECT_CONTRACT |  | n/a | |
| DS8 mis-ordered reference | scripts/test/diffusion-scorer.test.ts | keep | required-behavior | calibrated-fail stamped |  | n/a | |
| DS9 signal disagreement widens | scripts/test/diffusion-scorer.test.ts | keep | required-behavior | band beyond tribe-mix spread |  | n/a | |
| DS10 missing advertiser density | scripts/test/diffusion-scorer.test.ts | keep | required-behavior | band widens, no demotion |  | n/a | |
| DS11 budget ceiling | scripts/test/diffusion-scorer.test.ts | keep | spend | BUDGET_CEILING_EXCEEDED at >50k units |  | n/a | |
| DS12 absent snapshot | scripts/test/diffusion-scorer.test.ts | keep | required-behavior | demoted with scorer-stamped reason |  | n/a | |
| DS13 market without slice | scripts/test/diffusion-scorer.test.ts | keep | required-behavior | demoted, no guessing |  | n/a | |
| DS14 stale slice warns | scripts/test/diffusion-scorer.test.ts | keep | required-behavior | staleness warnings, still pass |  | n/a | |
| DS15 umbrella brand exclusion | scripts/test/diffusion-scorer.test.ts | keep | required-behavior | ambiguous brand excluded, specific kept |  | n/a | |
| DS16 runScorer round-trip | scripts/test/diffusion-scorer.test.ts | keep | data | written bundle hash matches |  | n/a | |

### test-audit-backlink-portfolio: scripts/test/ahrefs-runner.test.ts (test:ahrefs-env-runner) + scripts/test/_helpers/ahrefs-rest-mock.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| AR1 key resolution + redaction | scripts/test/ahrefs-runner.test.ts | keep | security | Bearer once; error bodies redact the secret |  | n/a | |
| AR2 malformed JSON | scripts/test/ahrefs-runner.test.ts | keep | required-behavior | API_ERROR on unparseable success |  | n/a | |
| AR3 missing API key | scripts/test/ahrefs-runner.test.ts | keep | required-behavior | MISSING_ENV |  | n/a | |
| AR4 doctor quota halt | scripts/test/ahrefs-runner.test.ts | keep | spend | QUOTA_BELOW_THRESHOLD |  | n/a | |
| AR5 doctor unlimited | scripts/test/ahrefs-runner.test.ts | keep | spend | unlimited accepted, notes recorded |  | n/a | |
| AR6 legacy limits envelope | scripts/test/ahrefs-runner.test.ts | keep | required-behavior | old rows envelope rejected |  | n/a | |
| AR7 target CSV + quota line items | scripts/test/ahrefs-runner.test.ts | keep | data | CSV + manifest line items written |  | n/a | |
| AR8 bounded profile params | scripts/test/ahrefs-runner.test.ts | keep | spend | target/competitor params bounded (parsed URL params, D6 meaning) |  | n/a | |
| AR9 SERP v3 contract | scripts/test/ahrefs-runner.test.ts | keep | required-behavior | v3 path + organic filter |  | n/a | |
| AR10 profile bound hits | scripts/test/ahrefs-runner.test.ts | keep | data | bound hits recorded |  | n/a | |
| AR11 cost projection | scripts/test/ahrefs-runner.test.ts | keep | spend | projection without credentials |  | n/a | |
| AR12 cost reconciliation | scripts/test/ahrefs-runner.test.ts | keep | spend | actual vs projection reconciled |  | n/a | |
| AR13 absent cost headers | scripts/test/ahrefs-runner.test.ts | keep | spend | manifest warnings |  | n/a | |
| AR14 competitor failures | scripts/test/ahrefs-runner.test.ts | keep | required-behavior | per-competitor failure, no top-level halt |  | n/a | |
| AR15 pull cap by rank | scripts/test/ahrefs-runner.test.ts | keep | spend | cap + exclusions recorded |  | n/a | |
| AR16 cap option drives projection | scripts/test/ahrefs-runner.test.ts | keep | spend | option -> projection + exclusions |  | n/a | |
| AR17 segmented cost multiply | scripts/test/ahrefs-runner.test.ts | keep | spend | x active cohorts |  | n/a | |
| AR18 declared-only excluded | scripts/test/ahrefs-runner.test.ts | keep | spend | no SERP projection for declared lines |  | n/a | |
| AR19 max discovery units halt | scripts/test/ahrefs-runner.test.ts | keep | spend | halt above cap |  | n/a | |
| AR20 segmented cap per cohort | scripts/test/ahrefs-runner.test.ts | keep | spend | cap within cohort |  | n/a | |
| AR21 malformed SERP halt | scripts/test/ahrefs-runner.test.ts | keep | required-behavior | API_ERROR |  | n/a | |
| AR22 competitor discovery | scripts/test/ahrefs-runner.test.ts | keep | data | self-filter + slug dedupe |  | n/a | |
| AR23 location token fallback | scripts/test/ahrefs-runner.test.ts | keep | required-behavior | location token when query absent |  | n/a | |
| AR24 declared cohorts persist | scripts/test/ahrefs-runner.test.ts | keep | data | skip SERP for declared lines |  | n/a | |
| AR25 empty SERP cohort | scripts/test/ahrefs-runner.test.ts | keep | data | targeted line outside clusters recorded |  | n/a | |
| AR26 national-brand filter | scripts/test/ahrefs-runner.test.ts | keep | required-behavior | default filter exclusions |  | n/a | |
| AR27 override provenance | scripts/test/ahrefs-runner.test.ts | keep | required-behavior | override filter provenance recorded |  | n/a | |
| AR28 notes + TLD discovery | scripts/test/ahrefs-runner.test.ts | keep | data | notes preserved, multi-segment TLD recorded |  | n/a | |

### test-audit-backlink-portfolio: unwired python verifiers (verdict + I3 wiring proposals)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| BP1 canonical-pull (23 asserts) | scripts/verify-canonical-pull-fixture.py | keep | required-behavior | normalisation/alias/schema/quota/doc checks pass; expected-normalised.json is the named normalisation contract |  | n/a | unwired; I3 proposal; single-scenario suite |
| BP2 diff-vs-prior-run (9 cases) | scripts/verify-diff-fixture.py | keep | data | per-case diff/expected-error verified incl. determinism; expected-diff.json is the named diff contract |  | n/a | D7 converted to collect-all; I3 proposal |
| BP3 disavow-tail-build (7 cases) | scripts/verify-disavow-tail-build-fixtures.py | keep | required-behavior | per-case fixture asserts pass |  | n/a | D7 converted to collect-all; I3 proposal |
| BP4 single-cohort golden (2 pairs) | scripts/verify-single-cohort-benchmark-fixture.py | keep | required-behavior | legacy golden bytes mirror canonical inputs; consumer: 0ddfa95e8 legacy benchmark pipeline |  | n/a | baseline red repaired (golden sync); D7 pair loop converted; I3 proposal |
| BP5 toxicity+spam kits (8 asserts) | scripts/verify-toxicity-and-spam-signals-kits.py | keep | required-behavior | kit index/patent bindings/subroutine/fixture/citation/SKILL registration checks pass |  | n/a | unwired; I3 proposal; single-scenario |
| BP6 validation fixtures (42 cases + proof) | scripts/verify-validation-fixtures.py | keep | required-behavior | source-citation/anti-ai/cross-cutting verdicts + records match expected.json |  | n/a | already collect-all; I3 proposal |
| BP7 kit-smoke (index integrity) | scripts/kit-smoke-check.py | keep | required-behavior | citation_key/citation_string/source_url/caveats/hooks verified per indexed file |  | n/a | documented in kit/INDEX.md; D7 converted to per-row collect; I3 proposal |
| BP8 promotion smoke (4 stages) | scripts/smoke-promotion.ts | keep | data | clean promote, poison blocked, unjustified caveat, cumulative dedupe all pass |  | n/a | sequential E2E, unchanged; I3 proposal |
| BP9 runner aggregation | scripts/test/fixture-runner-aggregation.test.ts | keep | required-behavior | 4 seeded-break proofs: diff, disavow, kit-smoke, single-cohort all name two failures |  | n/a | new file (this unit) |

### test-audit-technical-seo

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| TS1 | test-audit-technical-seo/** | no-test-files | none | no tracked test/verify/fixture files |  | n/a | D10 |
| TS2 build-redirect-inventory.ts | scripts/build-redirect-inventory.ts | keep | required-behavior | producer script exercised by shared test:redirect-continuity typecheck + test-verify fixtures (U4-owned runner covers it) |  | n/a | file-level judgment per brief; code under test, not a check |

### zero-test folders (D10)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| NT1 | test-audit-deliverable/** | no-test-files | none | no tracked test/verify/fixture files |  | n/a | D10 |
| NT2 | test-check-batch/** | no-test-files | none | only SKILL.md |  | n/a | D10 |
| NT3 | test-meta-tag-batch/** | no-test-files | none | only SKILL.md |  | n/a | D10 |
| NT4 | test-schema-batch/** | no-test-files | none | only SKILL.md |  | n/a | D10 |

### test-audit-design-impeccable: dead fixture dir

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| DX1 | test/repair-fixtures/** | delete | none | only referenced by its own repairs.json; no code path consumes it |  | I4-SB1 | repairs.json points at paths inside the same dir; only external mention is a closed issue's docs |

## Seeded-break records (I4)

### I4-SB1 (row DX1, delete repair-fixtures/)

- check: no consumer of test/repair-fixtures/**
- guard: removing a dead fixture dir breaks nothing
- break: `git rm -rq .claude/skills/test-audit-design-impeccable/test/repair-fixtures`
- red-cmd: `grep -rn 'repair-fixtures' .claude --include='*.ts' --include='*.mjs' --include='*.js' --include='*.py'` (zero hits outside the dir itself)
- green-cmd: `bun run test:audit-design-impeccable && bun run test:variant-review`
- green-output: run-fixtures 31 PASS + aggregation tests 2 pass; variant-review `self-test ok: 13 cases`; check-review-summary 8 PASS.

### I4-SB2 (D7 conversion proofs — tests live in owned folders)

- check: run-fixtures.ts collect-all; verify-diff-fixture.py collect-all; verify-disavow-tail-build-fixtures.py collect-all; kit-smoke-check.py collect-all; verify-single-cohort-benchmark-fixture.py collect-all
- guard: a seeded second failure is still named, never masked by the first
- break: two throwers injected via collectResults (TS); two corrupted fixture dirs on tmp mirrors (py)
- red-cmd: `bun test ./.claude/skills/test-audit-design-impeccable/test/run-fixtures-aggregation.test.ts ./.claude/skills/test-audit-backlink-portfolio/scripts/test/fixture-runner-aggregation.test.ts`
- red-output: pre-conversion, second seeded failure absent (e.g. disavow main() exits on first CaseFailure)
- green-output: 6 pass — `names two seeded failing cases and exits non-zero`, `keeps collecting past a failing case`, verify-diff/disavow/kit-smoke/single-cohort each `names two failing cases and exits non-zero`.

## Old->new proof mapping

- test/run-fixtures.ts fail-fast throws -> `collectResults` + `report` (I2); proof: run-fixtures-aggregation.test.ts.
- verify-diff-fixture.py `fail()` per-case exits -> per-case collect; proof: fixture-runner-aggregation.test.ts.
- verify-disavow-tail-build-fixtures.py sequential main -> per-case functions + collect-all main; same proof.
- kit-smoke-check.py per-row exits -> per-row error collection; same proof.
- verify-single-cohort-benchmark-fixture.py first-pair exit -> both pairs reported; same proof.
- verify-single-cohort-benchmark-fixture.py baseline red -> golden manifest synced with canonical discovery block; verifier exit 0.
- No checks removed except dead fixture dir DX1. Nothing relied on it.

## Docs touched

None. No wired command or SKILL.md-documented check was removed; AREA.md's "Key file" list unaffected (run-fixtures.ts still exists, same entry point).
