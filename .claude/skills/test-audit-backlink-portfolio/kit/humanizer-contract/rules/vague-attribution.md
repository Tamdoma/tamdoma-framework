---
rule_id: vague-attribution
category: sourcing-discipline
severity: density-capped
binds_to_pass: 1
threshold:
  state: requires-calibration
  per_thousand_words: TBD
  per_paragraph: TBD
exceptions: []
failure_output:
  blocks_phase: true
  emits_suggested_rewrite: false
  references_caveat: true
---

# Vague Attribution Rule

## Rule statement

Require named sources with dates for claims framed as expert, industry, study, survey, or observer consensus. In this backlink-audit blueprint, the claim must resolve to `kit/patent-reference/` or `kit/data-studies/`.

## Why this rule exists

Vague attribution lets generated prose sound supported without binding the claim to evidence. The local audit skill already has citeable patent and data-study resolvers; this rule keeps the humanizer contract tied to those sources instead of generic authority language.

## Detection list

Authority: parent-seed line 171, `blader/humanizer` section 5, and Wikipedia oldid 1351749990 section on undue attribution and media coverage.

- `experts argue`
- `industry observers`
- `studies show`
- `many sources note`
- `a recent survey found`
- `industry reports`
- `observers have cited`
- `some critics argue`
- `several sources` or `several publications` when only a few specific sources are cited

Resolution requirement:

- Patent-grounded claims resolve through `kit/patent-reference/INDEX.md`.
- Data-study claims resolve through `kit/data-studies/INDEX.md`.

## Threshold derivation

state: requires-calibration

Source block: parent-seed line 171 requires source resolution but does not set a numeric density cap. Issue [13] must calibrate the cap or promote unresolved vague attribution to a different severity in its own implementation plan.

## Failure mode

The report borrows authority from unnamed experts or studies instead of citing the kit source that actually supports the claim.
