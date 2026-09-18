# Review A: us-jurisdiction-default

Base: `bb020aacf48ecc6b84f452ce777a9d4b6efe067d` (AKROGON_BASE)
Reviewed head: `115d4b7ac` — "us-jurisdiction-default: us region default,
Step 2 jurisdiction check, fixture suite"
Phase: check.review (initial, slot A). Debate off (`debate: "no"`), so no
positions-A/rebuttal-A exist — expected, not a gap.

## Verification evidence

- `bun run test:consent-jurisdiction` (rerun by reviewer): 7 cases + doc-marker
  guard all PASS, exit 0.
- `bun run hooks:parity` (rerun, AKROGON_BASE set): 17 pass, 0 fail.
- `bun run contracts:verify` (rerun): `contracts: ok`; only pre-existing
  `outputs_written` warnings in test-audit-backlink-portfolio, unrelated to
  this diff.
- `grep 'regions: \[\]'` over arch-create-analytics-config + dev-build-astro
  analytics: every hit describes `[]` as consent-required/fail-closed.
  Criterion 4 satisfied.
- `grep 'enum: \[eu, us_ca, uk, br, us\]'` config-schema.yaml:121: one hit,
  `default: [us]` on the regions block. Criterion 3 satisfied.
- `verify-consent-lifecycle.js` OPT_IN_REGIONS = {eu, uk, br}: `us` correctly
  not opt-in; region-pure gate unaffected (plan L1 stands as recorded).
- No AREA.md files in the diff; the path-existence check is vacuous.
- Walkthrough (criterion 5): supplied `analytics_requirements` with `consent:
  {}` skips Step 0c (Step 0 :76-80 SKIP to Step 1), reaches the new Step 2
  check; `consent?.regions` absent triggers signal read. Confirmed against
  the edited pseudocode and mirrored by the supplied-absent-regions fixtures.

## Decision-by-decision check

- D1: enum `[eu, us_ca, uk, br, us]`, `default: [us]`, description keeps `[]`
  consent-required; example :231 `[us_ca]` -> `[us]`. Done.
- D2: Step 2 rewritten; absent `regions` reads the Step 0c signal set,
  US-only -> `[us]`/required false, else Step 0c question verbatim /
  `MISSING_INPUT` unattended; explicit `[]` bypasses the check. Done.
- D3: `consent_required` gains `clarity_risk` (`providers.clarity == true`)
  and `ad_tag_risk` (truthy `ad_tags` or truthy providers key outside
  {ga4, gtm, clarity}). Matches plan; best-effort ad-tag detection is the
  recorded L2.
- D4: Step 0c question text and response map verbatim; only surrounding
  prose updated (`[]` fail-closed, `[us]` default). Verified — option
  labels, descriptions, and map lines unchanged.
- D5: all six doc surfaces carry the absent-vs-`[]` distinction and name
  `[us]` the default no-opt-in value; consent-patterns rule of thumb
  conditioned on opt-in region/Clarity/ad tags; US-only example `[us]`;
  consent-lifecycle enumeration includes `us`; apply-config table + example
  updated. Done.
- D6: runner mirrors Step 2 + 0c/0d; 7 fixture dirs match the plan's case
  list; package.json script registered; doc-marker assertions present.
  Runner semantics checked against the markdown: mode/default derivation,
  INVALID_CONFIG halt, fail-closed map default all match.
- D7: analyze-requirements 1.0.0 -> 1.1.0, SKILL 3.1.0 -> 3.2.0. Done.

## Findings

### Nits

- **N1** — `analyze-requirements.md` Step 2 prompt branch: `consent =
  <mapped answer, same map as Step 0c>` never binds `consent_regions`, which
  the next lines consume (`has_opt_in_region`, `regions_apply_to_all`, the
  Log line). `consent_required_from_jurisdiction` is likewise set and never
  read. Every reasonable reading binds `consent_regions = consent.regions`
  and the map's `required` flag is redundant with the region flags (all
  three map outputs resolve identically either way), so no wrong behavior is
  reachable — but the pseudocode leaves a variable unbound on a designed
  path. One-line fix: assign `consent_regions = consent.regions` (and drop
  or use the dead variable). Nit, not Fix: intent is unambiguous in context
  and the runner/fixtures confirm the intended semantics.

### Fixes

None.

## Verdict

`nits` — all five criteria verified, blocking checks green, no defects.

---

## Re-check after check.fix (repair diff 115d4b7ac -> f745b00d1)

Scope: repair diff only, per re-check rules.

### Repair contents

- `analyze-requirements.md` Step 2: `consent_regions = consent.regions` and
  `prompt_required = consent.required` bound on the prompt branch;
  `prompt_required`/`jurisdiction_source` assigned on all three branches;
  dead `consent_required_from_jurisdiction` removed; `consent_required` now
  ORs `prompt_required`.
- `run-fixtures.ts`: `baseRequired` honors supplied `consent.required` on
  the check path; unknown-provider `ad_tag_risk` switched to `Boolean(value)`
  matching the doc's "truthy".
- New fixture `supplied-absent-regions-us-only-required-true` (consent
  `{required: true}`, no `regions`, US-only signals -> `[us]`/banner/denied).
- `test:consent-jurisdiction` added to `framework:verify:core`.

### Earlier findings confirmed

- My N1 (unbound `consent_regions`, dead variable): repaired.
- B F1 (spec/executable divergence, unbound variable): repaired — spec and
  runner now agree that supplied `consent.required` survives the check.
- B F2 (suite unwired): repaired — script is in `framework:verify:core`.
- B N1 (`jurisdiction_source` unassigned): repaired — bound in all branches.
- B N2 (`=== true` vs truthy): repaired — `Boolean(value)`.

### Verification

- `bun run test:consent-jurisdiction` rerun: 8 cases + doc-marker guard PASS.
- New fixture semantics verified by hand: US-only signals -> `[us]`,
  supplied `required: true` -> banner/denied. Correct.
- No defect introduced by the repair: `prompt_required` naming is slightly
  off for the signals branch (no prompt ran) but value is correct; explicit
  branch sets it false so supplied `required` still flows through the
  unchanged `analytics_requirements.consent?.required` term. Doc markers
  retained (guard passes).

### Re-check verdict

`ready` — all prior findings repaired, no repair-introduced defects.

---

## Merge evidence (slot A)

- Rebase: `origin/main` @ `edfe9af0d` (ajax-mode-retirement). No conflicts;
  prior reviewed head `f745b00d1` rebased to `25cb88fe3`.
- AKROGON_BASE refreshed post-rebase: `edfe9af0dc484df9d7d6b2eb3365ffc84e91f554`.
- `bun run hooks:parity`: 17 pass, 0 fail.
- `bun run contracts:verify`: `contracts: ok` (pre-existing
  test-audit-backlink-portfolio `outputs_written` warnings only).
- `test_changed` (parity + contracts with AKROGON_BASE): green.
- `bun run hooks:selftest`: 1498 pass, 0 fail, 101 files.
