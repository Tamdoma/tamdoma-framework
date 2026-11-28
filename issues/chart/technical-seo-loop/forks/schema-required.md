# Required schema properties at verify (#928)

## Question

The fix walk's verify step passed a new `Physician` JSON-LD block that Google rejects for a missing `address`. Where should a check for Google's required properties run, and on what?

Research: better-than-training · `skills/test-verify/subroutines/verify/remediation-coverage.md` INTEGRITY CHECK (string checks only); `skills/test-audit-technical-seo/data/schema-value-rules.yaml` (`business_types.local_business` lists Physician; `incomplete_entity.LocalBusiness.required: [address, name]`); `skills/dev-build-astro/scripts/verify-schema-conformance.js` (`jsonLdNodes`, `parseJsonLd`, `collectObjects`; no exports; runs at load; needs a plan file); charting proof P5 (Google page, 2026-11-28: required `address`, `name`) · a JSON-LD walker and the rule data both exist; six bound-mode build fixtures carry LocalBusiness types without `address` (C rebuttal 3) · it made "reuse the walker, read the yaml, affected routes only, build mode untouched" the recommendation.

- 3a (recommended) Move the walker functions out of `verify-schema-conformance.js` into a shared library it already imports and import them back; add one single-purpose script in `test-verify/scripts/` that reads named routes' built HTML and the yaml (read-only) and fails naming route, type and property for each node whose type is in `business_types` and lacks a `required` property, after merging same-page nodes that share an `@id`; `remediation-coverage.md` runs it over the affected routes. One walker, one rule file, no mode flag.
- 3b Add a no-plan mode and a routes filter to `verify-schema-conformance.js` itself. Same check, but a 586-line CLI gains two switches that change which checks run.
- 3c Plan text only: planned nodes list required properties as expected strings. No code; the plan's omission is what failed.

Pitfalls avoided: build gates turning red on existing fixtures (build mode untouched, affected routes only); a reference stub such as `worksFor: {"@type":"MedicalClinic","@id":...}` failing while its full node sits elsewhere in `@graph` (same-page `@id` merge, C); old defects on pages the fix did not touch failing the fix (affected routes only); the yaml's sha256 pin (`test/schema-values.test.ts`) tripping (read-only).

Reply `3a`.

Challenge check: C held 3b to avoid a new file; B R2 shows 3b needs two mode switches and the project rule prefers single-purpose functions over logic-switching flags. Recommended properties (telephone) stay warnings, not failures (B).

### Carries

Signposts 1a (one home per fact), 5a (proofs over local fixtures).

## Findings

Merged notes F3; map-rebuttal-B.md R1, R2; map-rebuttal-C.md 3; charting-proofs.md P5.

## Taken

A's pick under full autopilot, not operator words: 3a, with C's same-page `@id` merge. Reason: signpost 1 (one walker, one rule file) and the observed Google required list. Rejected: 3b (mode flags), 3c (no gate), a guide prose note (the gate already catches it, B), widening the extractor (post-deploy only). Standing dissent: C (3b).

Correction 2026-11-28 (A's, leaf review B V5 V6 V8; the pick stands): the type-to-group rule (`propertyListKey`) and the yaml loader in `extract-schema-values.ts` gain `export` only, so the rule keeps one home. Routes map to built files through `_shared/libraries/file-route`. A JSON-LD block that does not parse on a named route fails.
