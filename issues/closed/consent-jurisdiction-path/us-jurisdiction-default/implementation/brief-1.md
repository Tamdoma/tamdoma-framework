# Brief 1: consent schema + analyze-requirements Step 2 rewrite

## 1. Goal

Land the semantic core of leaf `us-jurisdiction-default` (plan D1, D2, D3, D4, D7):
`us` joins the `privacy.consent.regions` enum as the documented default, and
`analyze-requirements` Step 2 gains the jurisdiction check plus the
Clarity/ad-tag deny conditions. Worktree:
`/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/us-jurisdiction-default`.

## 2. Numbered acceptance criteria

1. `kit/config-schema.yaml` regions block reads `enum: [eu, us_ca, uk, br, us]`,
   `default: [us]`, and its description states `[]` remains consent-required.
   The schema example at ~:231 uses `regions: [us]`.
2. `analyze-requirements.md` Step 2: absent `regions` (key missing, not `[]`)
   reads the Step 0c business signals (info.md, goals/audience.md,
   customers/segments.md, service-area files); US-only evidence yields
   `regions: [us]`, `required: false`; non-US or absent evidence asks the
   blocking jurisdiction question verbatim from Step 0c and halts
   `MISSING_INPUT` unattended per `_shared/subroutines/validation/blocking-input.md`.
   Explicit `regions: []` never reaches the check and stays consent-required.
   The check is documented as running on both entry paths.
3. Step 2 `consent_required` gains `providers.clarity == true` and
   `ad_tags_configured` (truthy `analytics_requirements.ad_tags` or a truthy
   `providers` key outside `{ga4, gtm, clarity}`) as risk conditions, so a
   GA4-only `[us]` config resolves `mode: none`, `default: granted` and `[us]`
   with Clarity resolves `default: denied`.
4. Step 0c question text and response map are verbatim unchanged (including
   "California only" -> `[us_ca]`); only prose at ~:155 and ~:158 is updated
   to state `[]` fail-closed and `[us]` as the documented default.
5. Validation checklist ~:380-381 states absent `regions` resolves via the
   Step 2 jurisdiction check and `[]` stays consent-required.
6. `analyze-requirements.md` frontmatter `version: "1.0.0"` -> `"1.1.0"`.
7. `bun run hooks:parity && bun run contracts:verify` green with
   `AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d`.

## 3. Read-first list

- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` — Step 0c :128-160 (question text to reuse verbatim), Step 2 :209-238 (rewrite target), validation :378-387
- `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml` — :100-125 (regions block), :225-240 (example)
- `.claude/skills/_shared/subroutines/validation/blocking-input.md` — halt contract
- `.claude/skills/_shared/business-data-discovery.md` — signal file locations
- `issues/open/consent-jurisdiction-path/us-jurisdiction-default/plan.md` — D1-D4, D7 (registered checkout, read-only)
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `kit/config-schema.yaml`: regions enum `[eu, us_ca, uk, br]` -> `[eu, us_ca, uk, br, us]`;
  `default: []` -> `default: [us]`; description keeps "empty = apply to all;
  treated as consent-required" and adds that `us` is the default for a
  US-only audience. Example `regions: [us_ca]` -> `regions: [us]` at ~:231.
- `analyze-requirements.md` Step 2 pseudocode, replacing the
  `consent_regions = ... OR []` extraction:

```yaml
# Resolve regions: absent key triggers the jurisdiction check (both entry paths)
IF analytics_requirements.consent?.regions is absent:
  READ business signals (same set as Step 0c):
    - /.spec/shared/business/business/info.md
    - /.spec/shared/business/goals/audience.md
    - /.spec/shared/business/customers/segments.md
    - service-area or address files via _shared/business-data-discovery.md
  IF signals show a US-only audience:
    consent_regions = [us]
    consent_required_from_jurisdiction = false
  ELSE:
    Ask the Step 0c jurisdiction question verbatim; unattended ->
      HALT: MISSING_INPUT per _shared/subroutines/validation/blocking-input.md
    consent = <mapped answer, same map as Step 0c>
ELSE:
  consent_regions = analytics_requirements.consent.regions  # explicit [] stays fail-closed

opt_in_regions = ["eu", "uk", "br"]
has_opt_in_region = consent_regions contains any opt_in_regions
regions_apply_to_all = consent_regions.length == 0
clarity_risk = analytics_requirements.providers?.clarity == true
ad_tag_risk = analytics_requirements.ad_tags is truthy
            OR any providers key outside {ga4, gtm, clarity} is truthy
consent_required = analytics_requirements.consent?.required OR false
consent_required = consent_required OR regions_apply_to_all OR has_opt_in_region
                 OR clarity_risk OR ad_tag_risk
```

Keep the existing mode/default derivation below it unchanged (`none`+required
halts INVALID_CONFIG; required -> simple_banner default denied; else
granted). Update the `Log` line to include the jurisdiction source when the
check ran. Update validation checklist lines ~:380-381 per criterion 5.
Update the two Step 0c prose lines per criterion 4. Bump frontmatter version.

## 5. Do-not, reasons and exceptions

- Do not change Step 0c's question text, options, or response map — the
  design reuses it verbatim; changing it forks the locked decision.
- Do not touch `clarity-decision.md`, `verify-consent-lifecycle.js`, or any
  dev-build-astro file — outside this brief's scope (plan L1 records the
  known hole).
- Do not flip `[]` to granted or add a `countries_served` field — foreclosed
  in the design.
- Do not edit `contracts.md`, `quickref.md`, `consent-patterns.md`,
  `SKILL.md`, or create test files — later briefs own them.
- Return a mismatch with evidence to the plan author instead of changing
  scope or an interface; the exception is a revised brief from B authorizing
  that change. These exclusions exist because the design is locked and
  sibling briefs own the other surfaces.

## 6. Ordered steps

1. Read the read-first files; confirm current text at the cited regions.
2. Edit `config-schema.yaml` (criteria 1).
3. Edit `analyze-requirements.md` Step 2 (criteria 2, 3), Step 0c prose
   (criterion 4), validation checklist (criterion 5), version (criterion 6).
4. Run the changed-test command (criterion 7).

Advisory size: 2 files, under 12 turns.

## 7. Commands

```bash
export AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d && bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. No other suite; B runs the full suite separately.

## 8. Done-when, evidence and report

Both files edited per criteria, changed-test command output pasted green.
Limitations and unverified criteria remain explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
