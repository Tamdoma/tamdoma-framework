# Review B: section-field-authority

Date: 2026-11-17
Phase: check.review, initial blind review
Base: `57cd18490cd43abcaa2ee140627725bfb8bbb7a1`
Reviewed head: `30c0d4e8ad36855a3689fd90dcb59efc08aa439e`
Verdict: **ready**

## Findings

No Fixes, Nits or operator actions.

## Scope and contract review

- E1: Read the brief, design, plan, implementation report, check-issue references and standing design. Reviewed the full base-to-head diff. The shared required-field functions now use shown props exclusively for object-bound sections. Unbound sections retain role-required fields and the unbound props-only stats-item contract. The coverage gate's custom and template lanes and the extractor's normal and props-only halt sites all call these shared functions.
- E2: `outsidePropsOf` agrees with `candidate-binding.js`'s all-or-nothing map validity rule. Valid declared props are exempt, while malformed maps and undeclared empty shown props remain failures. The upstream `binding-invalid` owner and its documented declaration contract remain intact.
- E3: The alias-shadow module and sole invocation are gone. The hero-eyebrow check, helpers and component-source plumbing are gone. The disclaimer walk and the N1 duplicate-body implementation and invocation remain. No added check substitutes a count or text match for a model choice.
- E4: Opened the changed behavior's contract pages: validation.md, section-shape-contract.md, both skills' kit/contracts.md, content-extraction.md and verification-gates.json. Also followed the unchanged outside declaration and composition-validator contract and finalize/coverage.md pointer. They agree with the implemented authority split and removed gates. Writer H1 guidance remains. No AREA.md changed. `generate-emdash-block-map.ts` still reads the unchanged schema directly for its separate purpose.

## Verification evidence

Existing evidence was read through `akrogon log`. No code, test, helper, fixture, runner configuration or lockfile changed after its applicable green run. No required test was skipped, filtered or disabled. No new proof-command correction is needed: package scripts resolve to the same unfiltered fixture runners shown in the logs.

- E5: `check plan-red-section-required-fields: 1 implementation/check-plan-red-section-required-fields-1794939745189-3487663.log` demonstrates the old failures: schema-name mismatch, both outside-empty cases, alias fallback and eyebrow prefix. The retained negative fixtures pass in this red run.
- E6: `check land-u2-required-fields: 0 implementation/check-land-u2-required-fields-1794940269533-3806207.log` proves all 34 required-field fixtures, including all eight new cases, after the product changes. C1's authority pass and missing-shown fail arm, C2's declared pass and undeclared/malformed fail arms, and C3's alias and eyebrow pass arms are covered at the coverage CLI boundary.
- E7: `check land-u3-purity: 0 implementation/check-land-u3-purity-1794940275637-3807050.log` proves the six surviving disclaimer fixtures after the purity runner and fixture deletions.
- E8: `check support-suites: 0 implementation/check-support-suites-1794940291401-3807810.log` runs the planned N1, composition-rules, extractor and heading-only commands. It includes the deliberate duplicate-body fixture `fail-n1-duplicate-body-strict`, the kept props-only negative cases and all three heading-only tests. This completes C3's retained-check proof.
- E9: Required `checks.cheap` passed through `akrogon verify`: `check cheap: 0 implementation/check-cheap-1794940321603-3809978.log`. Verify record `/home/ivan/.akrogon/verify-passes/9ae855dd-b863-43c1-ae98-7b2ecf3dbd34/record.yaml` records base above, head `b9f896ae70280bef39d815f88f47a57016c69053`, tree `014ad6f33a170562247a3159bcd74f8d1534e11a`; its status is 0. Reviewed HEAD has that identical tree. The final `30c0d4e8ad` commit only adds trailer citations, so this evidence remains current. The implementation report's approximate seven-minute wall time is inaccurate: timings.jsonl records cheap from 18:31:42Z to 18:32:01Z. This does not affect the result or proof freshness.

No rerun was needed: the kept proof covers the final inputs and there is no unresolved concern. No check.red/known-red disposition is used.

## Test-Change trailer audit

Read `<target>..HEAD` using configured target `57cd18490cd43abcaa2ee140627725bfb8bbb7a1`, and inspected `src/test-files.ts` in akrogon. Existing changed paths matched by that rule are the ten deleted purity fixture.json files. No pre-existing required-fields fixture changes under a no-renames diff. Git's cross-directory rename pairing reflects similar JSON, not an uncited expectation edit.

- T1: `a20d933064` has `Test-Change: verify-section-required-fields-fixtures.js gains the optional pageFiles materialization input`. The runner is outside the mechanical test-file path rule, but the citation accurately describes its change. It enables the planned real-page alias case under D5.
- T2: `b9f896ae70` has `Test-Change: verify-section-content-purity-fixtures.js drops the component materialization block and its CLI args`. The runner is outside the path rule. All surviving fixtures lack the component field, and removing that path follows D6.
- T3: `30c0d4e8ad` supplies ten exact-path `Test-Change:` trailers for the preceding deletion batch, each citing locked V2 P7's removed eyebrow check. The paths are under `.claude/skills/dev-build-astro/test/section-content-purity/`: `fail-custom-hero-custom-title-impure/fixture.json`, `fail-custom-hero-eyebrow-carrier-impure/fixture.json`, `fail-custom-hero-eyebrow-prefix/fixture.json`, `fail-template-hero-eyebrow-prefix/fixture.json`, `pass-custom-hero-bare-with-label/fixture.json`, `pass-custom-hero-category-label/fixture.json`, `pass-custom-hero-exact-equality/fixture.json`, `pass-custom-hero-eyebrow-carries-h1/fixture.json`, `pass-custom-hero-eyebrow-h1-pure-display/fixture.json`, and `pass-custom-hero-unshown-heading-skipped/fixture.json`.

The deletion batch is justified: these fixtures tested the removed rule or its exemptions. The prefix scenario now passes in the new required-fields fixture. Kept disclaimer fixtures, missing-shown fixtures and `fail-n1-duplicate-body-strict` preserve the retained contracts. No reproduction test or model-choice wording assertion was deleted without its cited reason.

## Grants and run audit

No covered live or paid-model operation was launched during review. The leaf grants no such call. The implementation's local proof logs and check_start/check_end timing records account for its test launches, including expected intermediate reds before all units landed. No abandoned capture pair or unaccounted live fixture was found. No lesson line changed, and this review holds no reusable Nit requiring a lesson entry.
