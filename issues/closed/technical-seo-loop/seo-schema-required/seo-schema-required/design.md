# Design: seo-schema-required

## Binding decisions, verbatim

### Required schema properties at verify (/home/ivan/Work/infra/tamdoma/framework/issues/chart/technical-seo-loop/forks/schema-required.md, `## Taken` and chosen option)

- 3a (recommended) Move the walker functions out of `verify-schema-conformance.js` into a shared library it already imports and import them back; add one single-purpose script in `test-verify/scripts/` that reads named routes' built HTML and the yaml (read-only) and fails naming route, type and property for each node whose type is in `business_types` and lacks a `required` property, after merging same-page nodes that share an `@id`; `remediation-coverage.md` runs it over the affected routes. One walker, one rule file, no mode flag.

Pitfalls avoided (binding): build gates turning red on existing fixtures (build mode untouched, affected routes only); a reference stub such as `worksFor: {"@type":"MedicalClinic","@id":...}` failing while its full node sits elsewhere in `@graph` (same-page `@id` merge, C); old defects on pages the fix did not touch failing the fix (affected routes only); the yaml's sha256 pin (`test/schema-values.test.ts`) tripping (read-only).

A's pick under full autopilot, not operator words: 3a, with C's same-page `@id` merge. Reason: signpost 1 (one walker, one rule file) and the observed Google required list. Rejected: 3b (mode flags), 3c (no gate), a guide prose note (the gate already catches it, B), widening the extractor (post-deploy only). Standing dissent: C (3b). Recommended properties (telephone) stay warnings, not failures (B).

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/technical-seo-loop/forks/signposts.md, `## Taken`, items that apply)

- 1a: one home per fact; remove the cause and delete what it makes redundant, add only what removal cannot prevent; a deterministic test at the real boundary over fixtures; new walks only.
- 5a: done-criteria run over local fixtures; an outside contract is observed once at charting (Google page, P5).

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: the check has one right answer per node (a listed property is present and not empty per the yaml's `empty_value` rule), so it is a script; the test is the script's own fixture test with one passing and one failing case per shape; the move of the walker is proven by the existing conformance self-test staying green. No recording: neither the remediation route nor this script has a model stage.

## Held disagreements

- not a decision, the decision stands. Against 3a: C holds that adding a no-plan mode and a routes filter to `verify-schema-conformance.js` avoids a new file. Fact: one fewer script. Consequence: two mode switches in a 586-line CLI. Raised by C (map-rebuttal-C.md 3). State: unanswered (A's pick under autopilot).

## Leaf architecture

- Owned: new `.claude/skills/test-verify/scripts/` check script and its test; `.claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts` (exports only, B); `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md` INTEGRITY CHECK; `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` (walker functions `jsonLdNodes`, `parseJsonLd`, `collectObjects` and their helpers move out); the shared library receiving them.
- Read-only: `.claude/skills/test-audit-technical-seo/data/schema-value-rules.yaml` (`business_types`, `incomplete_entity`, `empty_value`, `nested`). The yaml's `nested` note ("only the entity's own predicates are checked") applies per node: a nested node is checked as its own node.
- Consumers: `dev-build-astro/verification-gates.json` and `dev-build-emdash/verification-gates.json` run the conformance script (verdicts unchanged); `hooks/tests/gate-route-binding-replay.test.ts` and `hooks/tests/schema-spine.test.ts` run it too (B); the test-verify remediation route.
- Open for the plan: which shared library receives the walker (B named `skills/_shared/libraries/meta-slice`, which the conformance script already imports); routes map to built files with `_shared/libraries/file-route` (`fileRoute`, `readUrlPolicy`), as the conformance script does (B); a node typed as an array (`["Physician","LocalBusiness"]`) is listed when any type is listed.
- Charting proof (/home/ivan/Work/infra/tamdoma/framework/issues/chart/technical-seo-loop/forks/charting-proofs.md P5): Google lists `address` and `name` as required for LocalBusiness.
- Exclusions: the yaml is not edited; `extract-schema-values.ts` gains only `export` on its rule loader and on a type-list form of `propertyListKey`, with no behavior change and `test/schema-values.test.ts` green, so the type-to-group rule keeps one home (B); the schema guide is not edited; the build gate's bound mode is unchanged.
