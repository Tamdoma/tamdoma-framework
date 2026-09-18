# Brief 4 (check.fix round 1): Step 2 binding repair + suite wiring

## 1. Goal

Repair the check.review findings on leaf `us-jurisdiction-default`:
review-B F1 (unbound `consent_regions` on the attended path + doc/runner
divergence on a supplied `required` flag), F2 (suite not wired into
`framework:verify:core`), N1 (`jurisdiction_source` never assigned),
N2 (`=== true` vs truthy), and review-A N1 (same unbound variable).
Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/us-jurisdiction-default`.

## 2. Numbered acceptance criteria

1. `analyze-requirements.md` Step 2: the attended branch binds
   `consent_regions = consent.regions` and carries the mapped answer's
   `required` into `consent_required`; the dead
   `consent_required_from_jurisdiction` variable is gone; a supplied
   `analytics_requirements.consent?.required` still ORs into
   `consent_required` on every path including the jurisdiction path.
2. `jurisdiction_source` is assigned in all three branches (`signals`,
   `prompt`, `explicit`) or removed from the Log line — pick assignment.
3. `run-fixtures.ts` `step2`: on the jurisdiction path
   `baseRequired = (requirements.consent?.required ?? false) || checked.required`;
   `ad_tag_risk` uses `Boolean(value)` for unknown provider keys (doc says
   truthy).
4. New fixture `supplied-absent-regions-us-only-required-true`:
   `requirements.json` = `{"providers": {"ga4": true, "gtm": true},
   "consent": {"required": true}}`, US-only `signals/info.md`, expected
   `{"consent": {"mode": "simple_banner", "default": "denied",
   "regions": ["us"], "required": true}}`. Added to the CASES table.
5. `package.json` `framework:verify:core` chain gains
   `bun run test:consent-jurisdiction` (place it after
   `test:analytics-apply-gate`).
6. `bun run test:consent-jurisdiction` green with 8 cases;
   `bun run hooks:parity && bun run contracts:verify` green with
   `AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d`.

## 3. Read-first list

- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` — Step 2 :209-260 (repair target)
- `.claude/skills/arch-create-analytics-config/test/run-fixtures.ts` — `step2` :105-140, CASES table
- `.claude/skills/arch-create-analytics-config/test/fixtures/consent-jurisdiction/supplied-absent-regions-us-only/` — fixture to copy for the new case
- `package.json` — `framework:verify:core` line ~:80
- `issues/open/consent-jurisdiction-path/us-jurisdiction-default/review-B.md` and `review-A.md` — the findings (registered checkout, read-only)
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Step 2 pseudocode target shape (bind everything, keep existing semantics):

```yaml
IF analytics_requirements.consent?.regions is absent:
  READ business signals (same set as Step 0c):
    - /.spec/shared/business/business/info.md
    - /.spec/shared/business/goals/audience.md
    - /.spec/shared/business/customers/segments.md
    - service-area or address files via _shared/business-data-discovery.md
  IF signals show a US-only audience:
    consent_regions = [us]
    prompt_required = false
    jurisdiction_source = "signals"
  ELSE:
    Ask the Step 0c jurisdiction question verbatim; unattended ->
      HALT: MISSING_INPUT per _shared/subroutines/validation/blocking-input.md
    consent = <mapped answer, same map as Step 0c>
    consent_regions = consent.regions
    prompt_required = consent.required
    jurisdiction_source = "prompt"
ELSE:
  consent_regions = analytics_requirements.consent.regions  # explicit [] stays fail-closed
  prompt_required = false
  jurisdiction_source = "explicit"

opt_in_regions = ["eu", "uk", "br"]
has_opt_in_region = consent_regions contains any opt_in_regions
regions_apply_to_all = consent_regions.length == 0
clarity_risk = analytics_requirements.providers?.clarity == true
ad_tag_risk = analytics_requirements.ad_tags is truthy
            OR any providers key outside {ga4, gtm, clarity} is truthy
consent_required = (analytics_requirements.consent?.required OR false)
                 OR prompt_required OR regions_apply_to_all OR has_opt_in_region
                 OR clarity_risk OR ad_tag_risk
```

Runner: `baseRequired` on the jurisdiction path becomes
`(requirements.consent?.required ?? false) || checked.required`; explicit
path unchanged (`requirements.consent.required ?? false`). `ad_tag_risk`:
`Boolean(value)` instead of `value === true`. Add the new case to CASES.

## 5. Do-not, reasons and exceptions

- Do not change the mode/default derivation, the Step 0c question text or
  map, or any other doc surface — the findings are scoped to Step 2's
  variable flow, the runner mirror, the new fixture, and the verify:core
  wiring.
- Do not weaken any expected outcome or remove a fixture case.
- Do not touch `verify-consent-lifecycle.js`, `clarity-decision.md`, or
  files outside the four named above — outside the findings' scope.
- Return a mismatch with evidence instead of changing scope; the exception
  is a revised brief from B authorizing that change. These exclusions exist
  because repair work must not widen beyond the recorded findings.

## 6. Ordered steps

1. Read the read-first files and both reviews.
2. Edit `analyze-requirements.md` Step 2 (criteria 1, 2).
3. Edit `run-fixtures.ts` (criterion 3) and add the CASES entry.
4. Create the `supplied-absent-regions-us-only-required-true` fixture
   (criterion 4).
5. Edit `package.json` verify:core chain (criterion 5).
6. Run `bun run test:consent-jurisdiction` then the changed-test command
   (criterion 6).

Advisory size: 4 files + 1 fixture dir, under 16 turns.

## 7. Commands

```bash
export AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d && bun run hooks:parity && bun run contracts:verify
```

Plus `bun run test:consent-jurisdiction`. Run from the worktree root.

## 8. Done-when, evidence and report

All criteria met, both commands pasted green (8 cases + doc-markers).
Limitations and unverified criteria remain explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
