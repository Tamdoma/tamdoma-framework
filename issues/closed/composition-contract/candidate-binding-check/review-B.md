# Slot B review — 2026-10-08

Verdict: fix
Base: a1805af10e1013460b5c0891f6a5ec7373049cc8
Reviewed head: a27b6b262b843b58748eb9e17f5a21e5a75547d3

Read brief, locked design, plan including implementation notes, implementation report and ponytail guidance before the diff. Debate is off, so positions-B.md/rebuttal-B.md are absent as expected. Initial blind review. No peer review read and no code modified.

## Verification

- Reused report evidence for configured parity/contracts/selftest checks and the retargeted fixture suites. No blanket rerun: the focused rerun below addresses specific correctness concerns.
- `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts`: 28 pass, 0 fail, 155 assertions. Its passing negatives do not cover the false passes below.
- Ran the documented Gate 12 CLI on the unchanged recorded service composition, writer family, component map and IA: exit 0, no output.
- `node /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-contract/candidate-binding-check/review-B-proof.cjs`: exit 0. Retained runnable diagnostic and exact output in review-B-proof.cjs / review-B-proof.log. The diagnostic reports actual findings/status rather than asserting acceptance. Every negative below returned no findings or CLI exit 0. Its temporary composition files were removed in finally.
- Read the changed behavior's contract page (kit/contracts.md Candidate Binding), finalize Gate 12, page/template producer instructions, extraction instructions, §G and coverage Step 4.1. No AREA.md changed. Followed docs/reference-index.md and the skills area entry point.
- Recorded stage-2 launch/capture metadata and child tier assertions pass. The Opus child versus Sonnet launcher follows the plan implementation note and existing skill pin. No recording hand edits were required in this pass.

## Fixes

### F1 — CTA obligations and target values are not checked

Location: candidate-binding.js resolvePropValue (398), literal reference checks (591 onward), CTA rule (638 onward).
Source/outcome: brief criterion 4 explicitly requires a form submit label/action and a link label/target. The real recorded CTA maps ctaHref to the entire writer `cta` section, so this is also present in stage-2 output and in the template-composition example.
Trace: the form probe declares required submitLabel/action in a parsed Props interface but binds only heading; result `[]`. The link probe binds `ctaHref: {literal: 'book-now'}` and returns `[]` because looksLikeRef skips bare strings. The source-ref probe resolves ctaHref to `## Book\n[Book now](/contact/)`, also returning `[]`; ref-bound prop values are never checked as href values.
Consequence today: finalize approves a form lacking its required submission inputs and a link whose actual target is invalid, even though the writer link itself resolves.
Repair: validate label/target or submit-label/action pairs independently of incidental required href flags. Resolve the target value from source content and check every target prop, including source refs and bare strings. Add link/form boundary negatives; the current fake-href test proves only one literal case.

### F2 — Relationship check loses service/price pairing and step order

Location: candidate-binding.js deriveRelations (218), broken-relation (528).
Source/outcome: brief criterion 3 names price/service pairs; criterion 2 and plan D4/D5 name broken relationships and reversed steps. These outcomes themselves gate review, rather than a claimed production incident.
Trace: inventory for a two-service price table emits `price-of` from row 2 to row 3, relating different services rather than each service to its price. Crossed service1/price1 and service2/price2 refs return `[]`. Binding first to ordered-step-2 and second to ordered-step-1 also returns `[]`. The checker only compares whether both endpoints are claimed.
Consequence today: a candidate can bind every unit while reversing an ordered procedure or pairing the wrong price with a service. The report acknowledges the missing ordering check but still claims all criteria verified.
Repair: represent and validate actual pairings and target order. Add failing price-pair and reversed-order proofs. No stage-5 test currently exercises price or caption relationships, despite the proof map claiming criterion 3 coverage; the generic dropped-detail test does not cover these outcomes.

### F3 — N:1 validation depends on the candidate declaring its own peers

Location: check-candidate-bindings.js 249–252; candidate-binding.js sharedSources/siblingClaims.
Source/outcome: the finalize CLI receives all real composition sections and normalized writer edges. Criterion 2 requires unresolved N:1 bindings to fail; plan D5 requires missing/overlap/ambiguity detection.
Trace: diagnostic clones the recorded service-body section as a second consumer of intro/detail and omits shared_with. Gate 12 exits 0 without findings. Only self-listed shared_with consumers are passed to checkBinding.
Consequence today: missing peer metadata hides duplicate whole-source consumption and bypasses unique-H3 resolution. The existing test always supplies shared_with, so it misses this case.
Repair: derive source-sharing peers from authoritative active normalized section edges; validate any emitted peer metadata against that derived set. Detect missing and overlapping slices without depending on self-reporting.

### F4 — Binding identity/source declarations and non-rendered prop claims can certify completeness

Location: check-candidate-bindings.js 243–256; candidate-binding.js claimed/mySourcesSet and unbound-unit; capture.ts stage2 objective.
Source/outcome: criterion 1 requires the resolved consumer identity, criterion 3 forbids self-certified completeness, and contract rule 21 requires refs in declared sources. The actual recorded service-body binds detail to an additional `detail` prop while shown contains only blocks. The capture objective explicitly permits additional prop keys just to claim sources, although its stated rendered surface is blocks.
Trace: diagnostic sets the recorded binding consumer to wrong, sources to [], component to not-the-component and deletes detail. Gate 12 still exits 0. mySourcesSet comes directly from the unvalidated binding, so empty sources hide the orphan. Separately, claimed collects refs under arbitrary prop keys without checking that those keys belong to the consuming Props surface.
Consequence today: stale/malformed identity data misroutes findings and a source can appear covered solely through an invented prop, without a valid mapping into the component's input surface. This is a design-time binding failure, not a request to implement the excluded rendered-content check.
Repair: validate binding identity, component, ordered sources and ref membership against normalized section authority before checking coverage. Require coverage claims to map into real component props; combine multiple sources into their real destination instead of inventing extra destinations. Update the capture objective and re-record after correcting it.

### F5 — Props validation loses scalar types and silently disables itself

Location: candidate-binding.js propsMisfit (411), tsTypeShape/loadComponentProps (700 onward); check-candidate-bindings.js 194–201.
Source/outcome: criterion 2 requires prop values to fit the component Props type. Finalize obtains component declarations through the live component-map boundary.
Trace: parsed Props `{count:number; label:string}` accepts count='many' and label={garbage:true}, returning `[]`. Both types collapse to scalar and scalar validation only rejects arrays. The fixture component map's Astro paths do not exist beneath its directory; changing recorded stats to 'not-an-array' therefore passes the actual CLI, although the direct spine test supplies a handwritten schema and rejects it.
Consequence today: invalid scalar/object payloads pass with a valid Props interface. Missing source files or unparseable interfaces silently become {}, making the declared Props check absent while still reporting success.
Repair: preserve enough type information to reject incompatible resolved values and fail explicitly when the required Props contract cannot be loaded. Prove the CLI path with real component declarations, not only the test's schema literal.

### F6 — Allowed asset prefixes are treated as proof of resolution

Location: candidate-binding.js refValueResolves (371), image-ref/literal media checks.
Source/outcome: criterion 2 explicitly requires an asset or path that does not resolve to fail. Prefix safety is necessary but does not establish that outcome.
Trace: shown src='/public/no-such-image.png' returns `[]` with no asset resolver or filesystem context. The function checks only startsWith('/public/') or startsWith('/.spec/').
Consequence today: finalize approves a nonexistent image path and defers the stated design-time failure until a later stage.
Repair: pass authoritative asset resolution context into the shared check and establish existence/resolvability after prefix safety. Add a missing-file outcome proof at the CLI boundary. Keep rendered appearance checks excluded.

## Nits and operator actions

None. No grants or live mutations needed. No reusable Nit remains to record in learnings.

## Test-Change trailer assessment

Read the installed lifecycle path rule in /home/ivan/Work/infra/akrogon/src/test-files.ts: fixture/test path segments match, including recordings and capture helpers.

- ace5b42b4: existing assertion/fixture changes cite criterion 5–6 / D9. Their prior role-wide expectations conflict with required-means-shown, so the changes have a valid source. The new no-eyebrow fixture needs no cited source.
- c3495daed: cited D10/D11 and criteria 1–4,7 justify adding stage 5, stage-2 re-recording and extractor-generated stage-10 input refresh. The temporary writer /contact/→#book edit was undone by the final commit. The capture instruction allowing non-rendered claim props remains defective under F4; a trailer does not make that behavior acceptable.
- a27b6b262: IA /contact/ row follows the actual writer CTA route. Route-set and regenerated-input changes have that real source. Writer restore trailers name paths with no final base-to-head change, so no surviving assertion deletion needs justification there.
- No old regression test was deleted without a cited source. No independent Test-Change finding beyond F4.

Exact trailers in base..HEAD follow, grouped by commit:

- `a27b6b262` Test-Change: .claude/hooks/tests/composition-spine.test.ts route set now includes IA site-tree routes (plan D10, done-criteria 2-3)

- `a27b6b262` Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/ia/architecture.md adds /contact/ so the recorded CTA link resolves against the IA (plan D5 unresolved-ref)

- `a27b6b262` Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/content/writer/service-pages/plumbing.md restores /contact/ CTA link after route-set fix

- `a27b6b262` Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/content/writer/service-pages/drain-cleaning.md restores /contact/ CTA link after route-set fix

- `a27b6b262` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/plumbing.json regenerated by extractor from the corrected family

- `a27b6b262` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/drain-cleaning.json regenerated by extractor from the corrected family

- `c3495daed` Test-Change: .claude/hooks/tests/composition-spine.test.ts source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/stages.json source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/content/writer/service-pages/plumbing.md source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/content/writer/service-pages/drain-cleaning.md source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/handoff.json source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/log.md source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/meta.json source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/session.json source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/transcript-child.jsonl source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/output/_composition-notes.md source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/output/templates/service.json source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/posttool-toolu_01LLJAubYa95KkYkmMhyQdwJ.json source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/pretool-toolu_01LLJAubYa95KkYkmMhyQdwJ.json source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/subagentstop-a39c85b0920c7a97e.json source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/posttool-toolu_01R52Aoqx9kw3B16Uvu1T8Af.json source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/pretool-toolu_01R52Aoqx9kw3B16Uvu1T8Af.json source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/subagentstop-ae296b186011b07a2.json source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/composition.json source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/drain-cleaning.json source: plan D10/D11, done-criteria 1-4,7

- `c3495daed` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/plumbing.json source: plan D10/D11, done-criteria 1-4,7

- `ace5b42b4` Test-Change: .claude/hooks/tests/scan-section-shape-alignment.test.ts <source: brief criteria 5-6 / plan D9>

- `ace5b42b4` Test-Change: .claude/skills/dev-build-astro/test/section-required-fields/fail-custom-cta-empty/fixture.json <source: brief criteria 5-6 / plan D9>

- `ace5b42b4` Test-Change: .claude/skills/dev-build-astro/test/section-required-fields/fail-custom-hero-eyebrow-empty/fixture.json <source: brief criteria 5-6 / plan D9>

- `ace5b42b4` Test-Change: .claude/skills/dev-build-astro/test/section-required-fields/fail-custom-hero-subheadline-empty/fixture.json <source: brief criteria 5-6 / plan D9>

- `ace5b42b4` Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-hero-no-subheadline/fixture.json <source: brief criteria 5-6 / plan D9>

- `ace5b42b4` Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-hero-no-subheadline/compositions/service.json <source: brief criteria 5-6 / plan D9>

- `ace5b42b4` Test-Change: .claude/skills/dev-build-astro/test/section-required-fields/pass-custom-hero-no-eyebrow/fixture.json <source: brief criteria 5-6 / plan D9>


## check.repair — 2026-10-08

Review IDs below are qualified with A-/B- to distinguish each seat's F1/F2.
Starting head: a27b6b262b843b58748eb9e17f5a21e5a75547d3.
Repair head: db45a4b6a.

### Repaired

- **B-F3**: test commit a55052c36, fix commit 72f379ecd. CLI now derives peers from active normalized writer-source edges instead of the candidate's shared_with list. Before: CLI test expected status 1, received 0; 28 pass / 1 fail. After: 29 pass / 0 fail. Exact logs: repair-B-F3-before.log and repair-B-F3-after.log. The final diagnostic reports N:1 findings for both consumers on both pages, status 1. This repair does not certify malformed binding source declarations, which remain B-F4.
- **A-F2**: test commit c5fc1edc2, fix commit 5fd8e13a1. Valid tel/mailto/sms and parseable HTTP(S) writer links and literal CTA destinations pass. Internal route membership, media prefix restrictions, unsafe schemes, protocol-relative URLs and parent traversal still reject. Before: external-destination test fails; 30 pass / 1 fail. After: 31 pass / 0 fail. Exact logs: repair-B-AF2-before.log and repair-B-AF2-after.log. Business phone/email matching remains stage 9's responsibility.
- **A-F1**: commit db45a4b6a adds wrong-caption, dropped-price-row and missing-link-label outcome tests. New tests pass against existing behavior. A deliberate temporary break disabling broken-relation emissions and label matching makes all three tests fail: 31 pass / 3 fail, exit 1. Original implementation restored byte-for-byte before commit. Evidence: repair-B-AF1-deliberate-break.log and repair-B-AF1-after.log. This fills the reported missing tests; it does not repair the incorrect price pairing/order representation in B-F2 or the incomplete CTA contract in B-F1.

Each repair's changed old test file has its own Test-Change trailer citing the criterion or recorded source. No existing assertions, fixtures or recording outputs were changed or deleted. No plan/design edits, no model runs, no live mutations, no operator actions, no unrelated edits.

### Handed to A

- **B-F1** — Full CTA value resolution requires source-to-prop projection semantics and replacement of the existing recorded whole-section ctaHref mappings. Required model re-recording belongs to A. Pair-presence and target-string checking alone would leave this Fix incomplete.
- **B-F2** — Price cells and ordered target positions need a corrected inventory/binding representation, beyond a local predicate. This is a missing part of the planned common check, too large for this repair pass. Added A-F1 tests guard the existing caption/drop branches but do not prove price/service pairing or order.
- **B-F4** — Combining multiple sources into real component props needs an input-contract/design decision because the locked binding shape supports one ref or literal per prop. Producer objective changes and a required fresh stage-2 run belong to A; do not keep phantom prop coverage or hand-edit the recording. Include identity/source validation in this repair.
- **B-F5** — Complete Props validation and real CLI fixture component declarations require a wider parser/fixture repair coordinated with B-F4, including aliases, collection projections and failure on unavailable contracts. Too large for this pass; scalar-only patching would leave the claimed check incomplete.
- **B-F6** — The shared check has no authoritative asset context and Gate 12 has no asset-root argument. Implement the missing asset-resolution unit and its documented invocation together in A's contract repair, rather than guessing a root from the process directory.

### Done-criteria proof status

1. Stage-2 recording binding identity assertions pass in the 34-test spine; B-F4 still shows invalid identity data accepted at the live CLI boundary.
2. Every-member-page and shown-blank tests pass, and B-F3's CLI negative now names both member pages and consumers. B-F1/F5/F6 still prevent this criterion from being satisfied in full.
3. Added wrong-caption and dropped-row tests pass and go red under the deliberate break. B-F2/F4 still allow wrong price pairing/order and self-certified coverage.
4. Missing-link-label and fake-form-href tests pass; B-F1 still allows missing form action/label and invalid ref-derived targets.
5. No-eyebrow fixture and per-page blank-shown tests pass in the focused suites.
6. Required-field/extractor, role vocabulary, N:1, composition rules and canonical coherence suites pass. Reader changes were not modified in this pass.
7. Stage-2 provenance and launch/tier replay assertions pass. Producer instructions/recordings were unchanged, so no additional live call was made. A must re-record for B-F4's producer repair.

Final diagnostic output, including the outstanding false passes: repair-B-outstanding.log. No claim that all done-criteria are achieved.

### Final verification and phase result

All configured checks completed with exit 0: parity, contracts, test, test_changed (AKROGON_BASE=a1805af10e1013460b5c0891f6a5ec7373049cc8), selftest. Full selftest: 2284 pass / 0 fail across 154 files, 100.69s. Logs: repair-B-parity.log, repair-B-contracts.log, repair-B-test.log, repair-B-test_changed.log, repair-B-selftest.log.

Focused proofs also exit 0: spine (34 pass / 0 fail), scan-section-shape-alignment (7 pass / 0 fail), section-required-fields, extract-template-family, n1-content-source, composition-rules, canonical-section-coherence, hooks:typecheck. Their logs use repair-B-<name>.log. Existing unrelated backlink-portfolio contract warnings remain warnings; contracts ends contracts: ok. No merge_checks run. Git worktree clean at repair head db45a4b6a; diagnostic fixtures cleaned up.

Requested check.fix because the five Handed to A items remain. No operator actions are open. No reusable Nit needs recording before this handoff.


## check.review re-check — 2026-10-08

Verdict: fix.
Prior reviewed repair head: db45a4b6a.
Reviewed head: 2258fdeba9d7e0ff746a4075f312558ebfda5d23.
Scope: only A's repair diff db45a4b6a..2258fdeba, confirming the earlier outstanding findings. No unrelated earlier concern is promoted and no code changed.

### Evidence

- Read fix-A-report.md, the repair commits, changed contract/producer/finalize pages, component Props stubs, tests, recording metadata and the new stage-2 binding output. The root fix report describes pending re-record failures at an intermediate head; the final recording/replay supersedes that stale result.
- `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts`: 50 pass / 0 fail, 221 assertions.
- Documented Gate 12 invocation on the current committed recording with the required family asset root and IA: exit 0, no output.
- Parity: 23 pass / 0 fail. Contracts: contracts: ok, existing unrelated backlink-portfolio warnings. hooks:typecheck: exit 0.
- `node <leaf>/recheck-B-proof.cjs`: exit 0; retained diagnostic/output in recheck-B-proof.cjs / recheck-B-proof.log. All five probes still returned [] or CLI exit 0. Diagnostic temporary files cleaned in finally. These are the earlier findings' named criterion outcomes, not new assertions about a production incident.
- No changed AREA.md. Checked the live changed contract pages; asset-root invocation, ordered ref lists and binding-invalid/props-unavailable now have documented call surfaces.

### Confirmed repairs

- B-F3 and A-F1/A-F2 remain repaired: source-peer derivation, relationship/label regression tests and valid external links still pass.
- B-F4: CLI compares identity/component/ordered sources to authoritative normalized sections and rejects refs outside sources. Unknown prop names now fail when loaded Props are present. Producer objective forbids phantom prop claims and the real re-record uses ordered refs for multi-source blocks. Existing phantom-prop, identity and recording assertions pass.
- B-F6: the documented CLI now requires asset-root and checks file existence; positive/negative file-root and CLI asset cases pass. The library's optional prefix-only mode remains documented; the live finalize caller supplies the required resolver context. No new blocking finding opened for that optional mode.
- B-F1 is partially repaired: missing form label/action and invalid bare literal hrefs now fail, and ref destinations are inspected. B-F2 adds part-level price relationships and numeric-suffix/ref-list ordering checks. B-F5 rejects several mismatches and missing/unparseable component source files. The remaining cases below keep their original IDs and prevent closing those three findings.

### Remaining Fixes

**B-F1 — Link label with an optional missing target still passes.**
Location: candidate-binding.js link-CTA loop, `if (!bound && !required) continue`.
Criterion/source: brief criterion 4 requires a link CTA label and target, independent of the component's TypeScript optionality. A component Props interface `ctaText?: string; ctaHref?: string` is a permitted input at the new parser boundary; shown ctaText='Book' with no ctaHref is the named missing-target outcome.
Trace: the re-check diagnostic loads that real TS declaration and checks the binding with shown=['ctaText']; result []. The added missing-target test instead makes ctaHref required=true, leaving the optional case uncovered.
Consequence today: finalize approves the displayed CTA label without any destination. Pair validation still depends on the static required flag, contrary to the shown/link obligation in the original B-F1.
Repair: when a link CTA label is bound/shown, require its matching target even when its Props declaration is optional, and add that outcome test. Do not require unrelated optional links when neither member is used.

**B-F2 — The original crossed-row and first/second scenarios still pass.**
Locations: candidate-binding.js propClaiming/price-of checks and suffixedSteps.
Criterion/source: brief criteria 2–3 and plan D5 name preserved price/service relationships and step order. These are the original B-F2 scenarios, repeated with actual parsed Props for every bound destination.
Trace: first binds ordered-step-2 and second binds ordered-step-1; result []. Across separate props, only trailing-number names are checked. The original crossed service1/price1 full-row refs also return [] even with numeric suffixes. Every row ref claims both service and price parts, and propClaiming chooses the first prop that covers each endpoint, so both endpoints appear to belong to the same prop while their other destination claims are ignored.
Consequence today: valid binding syntax can reverse a shown procedure or cross the service/price destinations while the new part-level and numeric-suffix tests pass. This is incomplete resolution of B-F2, not an additional criterion based on the test names.
Repair: validate all destination relationships/order rather than selecting the first claimant or relying only on prop-name suffixes. Make ambiguous mappings reject or represent their target placement explicitly; prove both original cases fail and their corrected mappings pass.

**B-F5 — Literal primitive values still bypass the component types.**
Location: candidate-binding.js propsMisfit scalar branches.
Criterion/source: brief criterion 2 requires resolved values to fit Props. resolvePropValue returns a literal unchanged. The actual new SectionStats.astro declares heading?:string.
Trace: a literal heading=123, count='42' for number, and enabled='false' for boolean produce []. The string branch only rejects object values; number/boolean branches accept parseable strings without converting their values. At the actual CLI boundary, add a shown heading:{literal:99} to recorded trust-stats: exit 0 on both member pages with no findings.
Consequence today: finalize still certifies literals that cannot be assigned to the declared Props types. In particular, the string 'false' stays a truthy string because the checker performs no conversion. The passing scalar test covers object-to-string and unparseable-number errors, not these mismatches.
Repair: validate literal types exactly, or perform and expose an explicit typed boundary conversion before checking and before downstream use. Add the real CLI heading-number outcome and number/boolean literal negatives.

### Repair Test-Change assessment

9300659aa adds criterion-based negatives and real Props fixtures; new fixtures need no source citation. The existing dropped-price-row assertion changes from broken-relation to unbound-unit because the repaired independent relation belongs within a single row, so dropping a whole row leaves both endpoints absent; that is a valid cited B-F2 source. checkPage authority/asset/sibling plumbing follows B-F3/F4/F6.
2258fdeba retargets heading/headline to the actual extractor projection and current Props, changes the dropped-unit mutation to remove a ref-list element, and regenerates the model recording and extraction inputs for B-F4. Those changes have cited contract/output sources. The new passing whole-source href test is the repaired check's target-resolution interpretation; no separate finding is added here. No old regression guard was removed without a source.

Exact repair trailers:

- `2258fdeba` Test-Change: .claude/hooks/tests/composition-spine.test.ts B-F1..B-F6; heading->headline prop fix, ref-list mutation in dropped-unit negative, stub-load expectation

- `2258fdeba` Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/component-library/sections/SectionCta.astro B-F4/B-F5; real props surface is headline/body/ctaText/ctaHref (extractor projection)

- `2258fdeba` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/ B-F4; producer objective forbids phantom props, re-record emits ref lists

- `2258fdeba` Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/ B-F4; regenerated from the fresh stage-2 composition via extract-template-family

- `9300659aa` Test-Change: .claude/hooks/tests/composition-spine.test.ts B-F1; B-F2; B-F4; B-F5; B-F6; brief criteria 1-4

- `9300659aa` Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/component-library/sections/SectionContent.astro B-F5; brief criterion 2 (real Props contract for the CLI/test surface)

- `9300659aa` Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/component-library/sections/SectionCta.astro B-F5; brief criterion 2

- `9300659aa` Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/component-library/sections/SectionStats.astro B-F5; brief criterion 2

- `9300659aa` Test-Change: .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts B-F4; brief criterion 3 (objective requires one props key per rendered prop and ref lists, no phantom props)


Final re-check verification: hooks:selftest completed exit 0, 2300 pass / 0 fail across 154 files, 98.91s (recheck-B-selftest.log). Git worktree clean at 2258fdeba. No code commits during review. No operator actions or new Nits. Verdict fix retains only original B-F1/B-F2/B-F5; requested check.repair.


## check.repair, second pass — 2026-10-08

Starting reviewed head: 2258fdeba9d7e0ff746a4075f312558ebfda5d23.
Repair head: 5ef78a6d9.
Scope: remaining B-F1/B-F2/B-F5 from the latest re-check. No earlier resolved finding reopened.

### Repairs and evidence

- **B-F1**: test c631eee6f, fix fc4b856ba. Matching link label usage (bound or shown) now activates target validation even when href is optional. Neither unused optional label nor unused optional href activates a requirement. Before: 50 pass / 1 fail, missing-target test expected blank-shown and got none. After: 51 pass / 0 fail, including valid pair and unused optional pair controls. Logs: repair2-B-F1-before.log / repair2-B-F1-after.log.
- **B-F2**: tests f8778f21a, fix 63a1f5251. Compare every service/price destination claimant rather than the first. Separate step destinations without numeric positions fail as ambiguous; an ordered ref list and the existing numbered-step forms establish target order and pass. This rejects the original first/second scenario instead of inferring component render order from arbitrary prop names. Before: 51 pass / 2 fail. After: 53 pass / 0 fail. Logs: repair2-B-F2-before.log / repair2-B-F2-after.log.
- **B-F2 pairing ambiguity**: test 027460a0a, fix 77d163dee. Separate price/service props must establish the same nonempty numeric destination position; unnumbered independent scalar destinations cannot certify a pair. A whole table consumed by one real prop preserves its same-row pairings without numbered scalar destinations. Before: 55 pass / 1 fail. Evidence: repair2-B-F2-ambiguous-before.log.
- **B-F2 full-table resolver defect**: the new whole-table positive control exposed an introduced repair defect in withRowParts. Bare refs passed sourceUnits directly as resolved.units, then appended while iterating that same array, indefinitely. The run stopped progressing at the new full-table test and was terminated with SIGTERM, exit 143 (repair2-B-F2-ambiguous-after.log). This is a direct cause in the leaf diff, so no detached-base comparison applies. Fix 5ef78a6d9 returns a new array with only missing row parts. It neither mutates the iterated array nor adds duplicate units. After: 56 pass / 0 fail (repair2-B-F2-ambiguous-after-fixed.log).
- **B-F5**: tests 7523521ee, fix 2321edea8. Primitive values must match their declared string/number/boolean type exactly; validation performs no hidden conversion. Before: 53 pass / 2 fail, including the real CLI heading-string/number-literal negative (repair2-B-F5-before.log). The initial strict check revealed one false old positive: flag:{literal:'false'} was expected to satisfy boolean Props despite remaining a string. That expectation contradicts brief criterion 2 and the unchanged literal resolver. Replaced it with flag:{literal:false} in the same B-F5 fix commit, with that source/reason in its Test-Change trailer. Initial log: repair2-B-F5-after.log (54 pass / 1 fail). Corrected after: 55 pass / 0 fail (repair2-B-F5-after-corrected.log). The new controls keep valid false and zero literals accepted.

All existing assertion changes are limited to the boolean false-positive correction, with the cited criterion and actual literal-resolution source above. Other test changes add outcomes/controls and carry Test-Change trailers. Each Fix has separate test and fix commits. No plan/design changes, producer-instruction edits, recording patches or new dependencies.

### Done-criteria proofs

1. Stage-2 replay verifies consumer identities, known Props names and ordered multi-source refs on the real recorded composer output.
2. Final spine runs per member page, includes the live CLI false-type probe and preserves named findings/producer; the unchanged recorded composition passes the documented CLI with asset root and IA (repair2-B-cli.log, exit 0).
3. Dropped-row, caption crossing, price-part and full-row crossing negatives pass; corresponding corrected mappings pass. Whole-table refs finish normally. Independent inventory is unchanged except the pure resolution repair.
4. Optional shown-label missing-target, used target missing-label, form required inputs and invalid target negatives pass. Complete and unused optional pairs pass.
5. No-eyebrow fixture and single-page shown-blank proofs pass.
6. Required-field, extractor, shape alignment, N:1, composition-rule and canonical coherence suites pass; no required-field reader changed.
7. Real stage-2 capture/launch/tier/metadata replay passes. Producer instructions and recordings were unchanged in this pass, so no extra model call is required.

Final spine: 56 pass / 0 fail, 237 assertions (repair2-B-spine.log). Latest re-check diagnostic now reports findings for all formerly silent B-F1/B-F2/B-F5 cases; the real heading-type CLI negative exits 1 on both pages (repair2-B-probe.log). Temporary probe/test fixtures cleaned up.

Focused shape, section-required-fields, extract-template-family, n1-content-source, composition-rules, canonical-section-coherence and hooks:typecheck all completed exit 0. Configured parity/contracts/test/test_changed completed exit 0 with AKROGON_BASE=a1805af10e1013460b5c0891f6a5ec7373049cc8. Logs: repair2-B-<command>.log. No merge_checks run.

No Handed to A items, operator actions or reusable Nits remain. Full selftest result and actual phase move follow.


Final second-repair verification: hooks:selftest exit 0, 2306 pass / 0 fail across 154 files, 100.83s (repair2-B-selftest.log). Worktree clean at 5ef78a6d9. All remaining Fixes repaired, all required checks and done-criterion proofs pass. Requesting merge as slot B; no Handed to A or operator-action items remain.


## Applied-stack merge verification — 2026-10-08

Attempt: ebb4ced2-7dd4-4796-8e6f-7458e811ce5c.
Rebase target / refreshed AKROGON_BASE: 0b980618412a2ebfcf487598b5076bba53050d0c.
Tested HEAD (recorded applied top): 392a92ea5c3e43fc8271916bc8ae57d077ea7070.
Carried members: unit-outcome-evaluator and gate-run-receipts.

Configured parity, contracts, test, test_changed and selftest all exited 0. Selftest: 2517 pass, 6 todo, 0 fail across 171 files. Evidence: merge-B-parity.log, merge-B-contracts.log, merge-B-test.log, merge-B-test_changed.log and merge-B-selftest.log in this leaf.

Merge check `bun run framework:verify` exited 1. Full output: merge-B-verify.log. Confirmed failing suites:

- **M-F1**: `.claude/skills/write-satellite-content/test/phase-close.test.ts:401`, `content-writing closes through the parallelizable branch with the manifest`. Assertion `expect(after.stdout).toContain('2 complete')` received `2 pending\n`. Suite: 259 pass / 1 fail. The fixture writes unit files then expects completion. Compare carried unit-outcome-evaluator brief criterion 8 before changing the expectation: file existence alone must not establish completion.
- **M-F2**: `.claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts:213`, `golden: generated map equals the full hand-built 13-row map`, and line 218, `golden: committed block-map.json equals the generated map`. Both expect required=true for ctaText, ctaHref, hero eyebrow and hero subheadline but receive required=false for those four fields.
- **M-F3**: same block-map test line 234, `shape rule: hero is page field names with null blockType and defs in fields`. Expected required hero fields `["eyebrow", "heading", "subheadline"]`, received `["heading"]`.
- **M-F4**: `.claude/skills/dev-build-astro/test/emdash-kit/cold-install.test.ts:40`, `EmDash cache and worker responses pass with fixture dependencies initially absent`. Expected child command status 0, received status 1 with the three M-F2/M-F3 failures. EmDash suite: 112 pass / 4 fail.

No commits, fetch, rebase or push performed on the applied stack. Removed only the verification-created untracked Python bytecode cache. Routing red checks through check.fix with this attempt ID; actual command result follows.

Routing result: check.fix exited 0 and printed `batch dissolved, merge solo`. The holder remains in merge, restored to 5ef78a6d97cbb66ea8b436c9f124b78c54a9ffca, with no carried members and fresh solo attempt fda83b93-6ea3-4952-9943-cafbd7755585. No push occurred. Also removed the verification-generated csp-spine/site/.build-published.json exposed as untracked after restoration. This applied-stack pass ends here.


## Solo merge pass — 2026-10-08

Attempt fda83b93-6ea3-4952-9943-cafbd7755585. Prior reviewed HEAD 5ef78a6d97cbb66ea8b436c9f124b78c54a9ffca, old base a1805af10e1013460b5c0891f6a5ec7373049cc8. Fetched origin and rebased without conflicts onto origin/main 0b980618412a2ebfcf487598b5076bba53050d0c. Rebased head 1d4bab121758c2e896fc10947a68a62a4d6cdb10. Refreshed AKROGON_BASE equals that target.

Corrected stale EmDash expectations in separate commit 9d048f52c. Source: leaf brief criterion 6 explicitly removes the role-wide hero eyebrow/subheadline and CTA ctaText/ctaHref requirements. Previous applied-stack verification demonstrated generated and committed maps already expose these four fields as optional. Updated only those required flags and the hero required-field assertion, preserving map/schema checks. The cold-install failure was caused by the same stale assertions and required no change. Focused test:emdash-kit now exits 0, 116 pass / 0 fail (merge-solo-B-emdash.log). Test-Change trailer cites criterion 6. All configured checks and merge check are running on 9d048f52c.


Solo check results on tested HEAD 9d048f52cb36bf62eda553a05e7510a42bcb18ff, target/base 0b980618412a2ebfcf487598b5076bba53050d0c: parity/contracts/test/test_changed/selftest exit 0. Selftest: 2467 pass, 2 todo, 0 fail, 166 files, 154.28s. Logs: merge-solo-B-{parity,contracts,test,test_changed,selftest}.log and merge-solo-B-results.txt. Merge check framework:verify exit 1 (merge-solo-B-verify.log). The earlier applied-stack phase-close failure now passes on the solo branch. All EmDash tests, including browser tests, pass after the cited expectation correction.

- **S-F1**: test:render-satellite, `.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts:42`, `site-nav e2e > plan, render, capture, gate and negatives` failed after 277751ms. Child exited 1 and produced no result.json. Concrete cause printed by `.claude/skills/_shared/libraries/page-measure.mjs:274`: `blepsis navigate failed: No page list cached. Run "cdp-core list" first.` Stack includes navigateTab at line 389, openPage at 395, measureOnce at 433 and satellite-site-capture.ts:435. Output directory named by runner: /tmp/akrogon-1000/candidate-binding-ch-feb0133daf75/site-nav-e2e-NlzD2n. Full failing output at merge-solo-B-verify.log lines 7477–7516.
- **S-F2**: test:audit-satellite-network, `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:3722`: `fixture failures: rendered-review prep captures real pages through headless chrome`. Suite exits 1. Full failing output at merge-solo-B-verify.log lines 7720–7782. This is a second browser-capture failure, but its underlying cause has not been established in this merge pass.

No other failing suite was reported. The verifier completed its remaining variant, contract, invariant and CSP checks before exiting 1. Removed only the generated untracked Python bytecode cache. No push performed. Routing the solo red check through check.fix using attempt fda83b93-6ea3-4952-9943-cafbd7755585.

Actual routing result: `moved check.fix`, exit 0. Solo merge pass ended without push. Next owner: slot A implement-issue in check.fix for S-F1/S-F2.


## B re-check after solo-merge repair handoff — 2026-10-08

Base: 0b980618412a2ebfcf487598b5076bba53050d0c.
Prior merge-reviewed HEAD and current reviewed HEAD: 9d048f52cb36bf62eda553a05e7510a42bcb18ff.
Verdict: fix.

Repair diff `git diff 9d048f52cb36bf62eda553a05e7510a42bcb18ff..HEAD` is empty. Worktree clean. History confirms A moved check.fix to check.review at this same head. Read plan including implementation notes, design, implementation/report.md and existing review evidence. No new repair entry or passing rerun evidence for S-F1/S-F2 appears in those artifacts or the leaf logs. No documented behavior changed, no AREA.md changed, and no repair introduced new code or test changes.

S-F1 and S-F2 remain open, with their concrete failing suite outputs and consequences recorded above. The previous full verification completed with exit 1 on this exact head. Nothing in this handoff establishes either a fix, successful rerun, or completed base comparison explaining those failures. This is a material verification gap for the existing findings, not a new finding. Configured checks' previous passing evidence remains valid, while merge verification remains red. No checks rerun during this re-check because code and evidence are unchanged. No review commits, operator actions or new Nits.

Test-Change trailers in base..HEAD follow. Previously audited trailers keep their existing source judgments. Commit 9d048f52c cites brief criterion 6 for removing exactly the four role-wide required flags, matching the generated/committed maps and preserving golden tests. This source supports its changed expectations. No further test edits exist in the repair range.

```text
9d048f52c test: align EmDash required fields with binding contract
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts candidate-binding-check/brief.md criterion 6 removes these four role-wide requirements; correct golden and hero required-set expectations to the binding contract.

1d4bab121 fix(candidate-binding): resolve full price tables without mutating their unit list

9164683ba fix(candidate-binding): require explicit price destination pairs

bf04a7ee8 test(candidate-binding): expose unnumbered price pairing ambiguity
Test-Change: .claude/hooks/tests/composition-spine.test.ts B-F2; criterion 3 forbids crossed price destinations even without numeric names

977b16507 fix(candidate-binding): validate resolved primitive types without coercion
Test-Change: .claude/hooks/tests/composition-spine.test.ts B-F5 and criterion 2; replace the false positive boolean string expectation with an actual boolean literal, since resolved literals are not converted

439aae91b test(candidate-binding): expose primitive literal type coercion
Test-Change: .claude/hooks/tests/composition-spine.test.ts B-F5 re-check; criterion 2 requires actual resolved values to fit Props, including the recorded stats heading

fb035c43c fix(candidate-binding): validate every price claim and reject ambiguous step slots

926348540 test(candidate-binding): expose ambiguous step and crossed row claims
Test-Change: .claude/hooks/tests/composition-spine.test.ts B-F2 re-check; criteria 2-3 require all target claims to preserve price pairs and step order

bcaf9eeaa fix(candidate-binding): require targets for used optional CTA labels

c8f73200d test(candidate-binding): expose missing optional CTA target
Test-Change: .claude/hooks/tests/composition-spine.test.ts B-F1 re-check; criterion 4 requires a target when the optional link label is shown

507fb5878 fix(candidate-binding): repair B-F1..F6 with stage-2 re-record on corrected binding shape
Test-Change: .claude/hooks/tests/composition-spine.test.ts B-F1..B-F6; heading->headline prop fix, ref-list mutation in dropped-unit negative, stub-load expectation
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/component-library/sections/SectionCta.astro B-F4/B-F5; real props surface is headline/body/ctaText/ctaHref (extractor projection)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/ B-F4; producer objective forbids phantom props, re-record emits ref lists
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/ B-F4; regenerated from the fresh stage-2 composition via extract-template-family

7c58f39d9 docs(candidate-binding): fix-A report for B-F1..B-F6 repairs

552f5d5f2 fix(candidate-binding): enforce CTA, relation, identity, props and asset rules

2ed3a0d2c test(candidate-binding): cover CTA, relation, identity, props and asset rules
Test-Change: .claude/hooks/tests/composition-spine.test.ts B-F1; B-F2; B-F4; B-F5; B-F6; brief criteria 1-4
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/component-library/sections/SectionContent.astro B-F5; brief criterion 2 (real Props contract for the CLI/test surface)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/component-library/sections/SectionCta.astro B-F5; brief criterion 2
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/component-library/sections/SectionStats.astro B-F5; brief criterion 2
Test-Change: .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts B-F4; brief criterion 3 (objective requires one props key per rendered prop and ref lists, no phantom props)

70c4a505d test(candidate-binding): cover relationship and CTA pairing criteria
Test-Change: .claude/hooks/tests/composition-spine.test.ts A-F1; brief criteria 3 and 4 require wrong-caption, dropped-price and missing-label outcomes

9f40f7ed0 fix(candidate-binding): accept supported writer link schemes

fb786852d test(candidate-binding): expose rejected ordinary writer links
Test-Change: .claude/hooks/tests/composition-spine.test.ts A-F2; valid writer phone, email and external citations must pass criterion 2

908ad491e fix(candidate-binding): derive sharing from normalized source edges

28b5d138d test(candidate-binding): expose undeclared shared-source consumers
Test-Change: .claude/hooks/tests/composition-spine.test.ts B-F3; brief criterion 2 and plan D5 require N:1 resolution from actual source consumers

80272c702 fix(candidate-binding): IA routes resolve cross-page links; stage-2 re-record on corrected family
Test-Change: .claude/hooks/tests/composition-spine.test.ts route set now includes IA site-tree routes (plan D10, done-criteria 2-3)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/ia/architecture.md adds /contact/ so the recorded CTA link resolves against the IA (plan D5 unresolved-ref)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/content/writer/service-pages/plumbing.md restores /contact/ CTA link after route-set fix
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/content/writer/service-pages/drain-cleaning.md restores /contact/ CTA link after route-set fix
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/plumbing.json regenerated by extractor from the corrected family
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/drain-cleaning.json regenerated by extractor from the corrected family

ae69c5287 test(candidate-binding): spine stage-5 real + stage-2 re-record with bindings
Test-Change: .claude/hooks/tests/composition-spine.test.ts source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/stages.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/content/writer/service-pages/plumbing.md source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/content/writer/service-pages/drain-cleaning.md source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/handoff.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/log.md source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/meta.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/session.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/transcript-child.jsonl source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/output/_composition-notes.md source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/output/templates/service.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/posttool-toolu_01LLJAubYa95KkYkmMhyQdwJ.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/pretool-toolu_01LLJAubYa95KkYkmMhyQdwJ.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/subagentstop-a39c85b0920c7a97e.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/posttool-toolu_01R52Aoqx9kw3B16Uvu1T8Af.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/pretool-toolu_01R52Aoqx9kw3B16Uvu1T8Af.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/subagentstop-ae296b186011b07a2.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/composition.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/drain-cleaning.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/plumbing.json source: plan D10/D11, done-criteria 1-4,7

746b9dfed test(candidate-binding): fixtures assert binding.shown required-set
Test-Change: .claude/hooks/tests/scan-section-shape-alignment.test.ts <source: brief criteria 5-6 / plan D9>
Test-Change: .claude/skills/dev-build-astro/test/section-required-fields/fail-custom-cta-empty/fixture.json <source: brief criteria 5-6 / plan D9>
Test-Change: .claude/skills/dev-build-astro/test/section-required-fields/fail-custom-hero-eyebrow-empty/fixture.json <source: brief criteria 5-6 / plan D9>
Test-Change: .claude/skills/dev-build-astro/test/section-required-fields/fail-custom-hero-subheadline-empty/fixture.json <source: brief criteria 5-6 / plan D9>
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-hero-no-subheadline/fixture.json <source: brief criteria 5-6 / plan D9>
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-hero-no-subheadline/compositions/service.json <source: brief criteria 5-6 / plan D9>
Test-Change: .claude/skills/dev-build-astro/test/section-required-fields/pass-custom-hero-no-eyebrow/fixture.json <source: brief criteria 5-6 / plan D9>

3b0626e55 feat(candidate-binding): required fields read from binding.shown

f38591f2d docs(candidate-binding): composer binding emission and finalize gate

ad4cd16f8 feat(candidate-binding): shared function-check module and CLI

```

Requesting check.repair with verdict fix for the unchanged S-F1/S-F2 findings.


## check.repair, browser-failure evidence pass — 2026-10-08

Base: 0b980618412a2ebfcf487598b5076bba53050d0c. Starting and final HEAD: 9d048f52cb36bf62eda553a05e7510a42bcb18ff. Worktree clean. No commits or code changes.

Traced both previously failing paths through shared page-measure.mjs and satellite capture. `git diff "$AKROGON_BASE"...HEAD --name-only` touches neither browser code, navigation test, satellite audit test nor a plausible browser-capture cause. Existing fix-A-report.md concerns the earlier binding repairs and supplies no S-F1/S-F2 evidence. The concrete deficiency in the latest handoff was missing rerun evidence.

- **S-F1**: reran `bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` in this leaf worktree using the installed browser/Blepsis integration. Completed exit 0: 1 pass, 0 fail, 153 assertions, 373.76s. The real planning/render/capture/gate flow and named negatives all pass. Evidence: repair3-B-navigation-leaf.log and repair3-B-navigation-leaf.exit. Previous failure evidence remains in merge-solo-B-verify.log. No cached-list error occurred in this run.
- **S-F2**: reran `bun run test:audit-satellite-network` in this leaf worktree. Completed exit 0. Output explicitly reports `PASS rendered-review prep captures real pages through headless chrome`; the command's final Bun suite reports 14 pass, 0 fail. Evidence: repair3-B-audit-leaf.log and repair3-B-audit-leaf.exit. Previous failure evidence remains in merge-solo-B-verify.log.

Both previous red outcomes are now covered by completed passing reruns on unchanged HEAD. Their underlying intermittent cause is not established, and no permanent browser fix is claimed. No current red check requires a detached-base comparison. No assertion, fixture or recording changed. No added fallback, dependency, browser mutation helper or test suppression.

### Done-criterion proofs

1. Real stage-2 replay checks binding shape and consumer identity: spine 56 pass / 0 fail (repair3-B-spine.log).
2. Spine iterates every member page and asserts named producer/page findings.
3. Spine checks dropped pairs, crossed captions, independent inventory, destination pairing and step ordering.
4. Spine checks optional-used CTA pairs, missing label/target, forms and invalid targets.
5. Section-required-fields passes, alongside spine per-page blank and no-eyebrow controls (repair3-B-section-required-fields.log).
6. Shape alignment, composition-rules, canonical-section-coherence and N:1 content-source all exit 0 (repair3-B-{shape,composition-rules,canonical-section-coherence,n1-content-source}.log). Previous focused EmDash and full-verifier EmDash passing evidence is unchanged.
7. Spine replays the existing real stage-2 recording and launcher/tier/metadata checks. No producer instruction or recording change requires another model run.

Every configured check completed exit 0: parity, contracts, test, test_changed with refreshed AKROGON_BASE, and selftest. Selftest: 2467 pass, 2 todo, 0 fail across 166 files, 158.20s. Evidence: repair3-B-{parity,contracts,test,test_changed,selftest}.log. No merge_checks command run in this pass; merge must rerun full verification.

No Handed to A items, operator actions or retained reusable Nits. No iteration-created helper files remain. Requesting merge with the browser rerun evidence supplied above.


## Solo merge attempt 1c45312e-0c18-4b94-9ea7-93e4be858e46 — 2026-10-08

Prior reviewed HEAD: 9d048f52cb36bf62eda553a05e7510a42bcb18ff. Old base: 0b980618412a2ebfcf487598b5076bba53050d0c. Fetched origin and rebased onto origin/main 9d839dc0bb0b022437788e26c9576845851eb1f7. Refreshed AKROGON_BASE is that target. Tested integration head: f2f3ee5c08d380c9562cb740b973c7cb9ded5657. Range comparison: merge4-B-range-diff.log.

Conflict resolutions keep both live contracts:
- template-composition.md retains upstream authoritative complete family membership and the candidate-binding per-member check paragraph.
- coverage.md retains upstream resolved-member census and the binding.shown required-field rule, removing only the superseded role-wide hero checklist.
- composition-spine.test.ts collided with upstream family-membership replay suite. Preserved the complete upstream suite byte-for-byte as family-membership-spine.test.ts, and retained this leaf's composition/binding replay as composition-spine.test.ts. No upstream assertion was deleted or weakened. Source: origin/main test suite at the target above; it must remain executable with its real planner/writer/composer recordings. Both files run in selftests.

Focused spines initially failed solely because the rebased extractor now requires --members and --writer-manifest (merge4-B-spines.log: 71 pass / 1 fail, HALT INVALID_INPUT missing required --members). Integration commit f2f3ee5c0 supplies recorded composition.pages, the fixture writer manifest and stable unit IDs to the existing pages. Updates both replay and stage-10 capture callers. Existing parity expectations and recordings are unchanged. Source: extract-template-family.ts parseArgs/loadMembers/discoverPages and family-membership.ts loadWriterManifest at the fetched target. Test-Change trailers cite those live interfaces. After: merge4-B-spines-after.log exits 0 with all 72 tests passing.

All refreshed configured checks, including dependency setup under the install lock, and full merge verification are running on this head. No push yet.

Initial configured checks parity/contracts/test/test_changed passed. Selftest failed only two stale expectations in upstream composition-authority-spine.test.ts: stage 5 was expected a stand-in, and consumer-u4 was rejected. Source: candidate-binding plan D10 makes stage 5 real, D11 permits the lane fallback used by the recording. Corrected those two assertions in separate commit 2c401c114 with a cited Test-Change trailer. All model/effort/argv/tier checks remain. Focused authority replay exits 0 (merge4-B-authority-after.log). Initial framework verification was intentionally interrupted with SIGINT, exit -2, before any result could certify that head. All verifier descendants ended. No green result from it is claimed. All checks and merge verification now rerun on 2c401c114; logs merge4-final-B-*.log.


Final solo results: target/refreshed base 9d839dc0bb0b022437788e26c9576845851eb1f7, tested HEAD 2c401c114c5e88e6014507bcb79191bfba852329. All configured checks completed exit 0 with the refreshed install-lock setup: parity, contracts, test, test_changed and selftest. Selftest: 2552 pass, 2 todo, 0 fail, 176 files, 152.00s. Evidence: merge4-final-B-{parity,contracts,test,test_changed,selftest}.log and merge4-final-B-results.txt.

Full `framework:verify` completed exit 1. Only failing suite: test:cf-workers-deploy. **M4-F1**: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:6372`, `join prep refuses an emdash hub when a protected live-built route is dropped`, failed after 112606.67ms. Expected rejection `{code:"UNCHANGED_OUTPUT_NOT_COMPARED",context:{uncompared_routes:"/about,/emdash-hub,/offer-a"}}`; received `Error: asset fetch failed for http://127.0.0.1:41669/offer-b: fetch: EPIPE: broken pipe, read`, from headless Chrome GET /offer-b. Check fails before the expected protected-route comparison outcome. Full failure output: merge4-final-B-verify.log lines 6824–6854; terminal result at the end of that log. Underlying fetch-error cause has not been established in this merge pass.

S-F1 navigation passed in full verification (366648ms); S-F2 rendered-review headless capture explicitly passed. All remaining suites, including variant review, contracts, invariants and CSP, completed before the verifier's terminal exit 1. Earlier stale spine expectations are resolved in the two cited integration commits. Removed only the verification-generated Python bytecode cache, leaving a clean worktree. No push, merged --check or broadcast. Routing the red merge check through check.fix with attempt 1c45312e-0c18-4b94-9ea7-93e4be858e46.


## B re-check after M4-F1 handoff — 2026-10-08

Base: 9d839dc0bb0b022437788e26c9576845851eb1f7. Prior merge-reviewed and current HEAD: 2c401c114c5e88e6014507bcb79191bfba852329. Verdict: ready.

Repair diff is empty and worktree clean. Read A's new implementation/report.md check.fix entry and its actual logs. No code, assertion, fixture, recording or documented behavior changed. No AREA.md change. Earlier plan/design and proof judgments remain valid.

M4-F1 now has completed passing evidence in the same whole-folder scope: package.json test:cf-workers-deploy expands to `bun test ./.claude/skills/dev-cf-workers-deploy/test/`, exactly A's rerun. checkfix-A-cf-workers-deploy.log reports the previously failing protected-live-built-route test passing (58366.48ms), 348 pass / 0 fail across 3 files, 1905 assertions, 325.81s, and LEAF_RERUN_EXIT:0. This is a real execution of the unchanged browser/deployment boundary, not an assertion relaxation. The previous EPIPE cause remains unexplained; no permanent fix is claimed. The passing unchanged-head rerun resolves the current failed-test evidence; there is no current red requiring a base comparison. Full framework verification remains the merge seat's required check.

A's checkfix-A-selftest.log completes 2552 pass, 2 todo, 0 fail across 176 files, 160.78s, SELFTEST_EXIT:0. A records passing parity, contracts and relevant criterion proofs. B's complete configured merge4-final checks and criterion proofs on this same head remain reusable. No code change, missing proof or specific outstanding concern justifies another review rerun. S-F1/S-F2 passed in the last full merge run and remain resolved.

No new or unresolved Fix, operator action or reusable Nit. Test-Change trailers in base..HEAD below remain the previously cited, reviewed changes. The merge integration trailers specifically cite the extractor/manifest interfaces and plan D10/D11; no new test changes in the repair range.

```text
2c401c114
Test-Change: .claude/hooks/tests/composition-authority-spine.test.ts candidate-binding-check plan D10 makes stage 5 real and D11 permits the recorded consumer-u4 fallback; correct the obsolete stand-in and consumer-name expectations.

f2f3ee5c0
Test-Change: .claude/hooks/tests/composition-spine.test.ts extract-template-family.ts at origin/main requires explicit members and writer manifest; supply these inputs and preserve output assertions.
Test-Change: .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts extract-template-family.ts at origin/main requires explicit members and writer manifest; update capture extraction wiring.
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/content/manifest.yaml family-membership.ts loadWriterManifest requires unit_id; name the existing writer pages without changing their content.

fbcbfa905
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts candidate-binding-check/brief.md criterion 6 removes these four role-wide requirements; correct golden and hero required-set expectations to the binding contract.

dd5f9c4ee

e69f25ccc

a20a29ac8
Test-Change: .claude/hooks/tests/composition-spine.test.ts B-F2; criterion 3 forbids crossed price destinations even without numeric names

3df908420
Test-Change: .claude/hooks/tests/composition-spine.test.ts B-F5 and criterion 2; replace the false positive boolean string expectation with an actual boolean literal, since resolved literals are not converted

1023ae162
Test-Change: .claude/hooks/tests/composition-spine.test.ts B-F5 re-check; criterion 2 requires actual resolved values to fit Props, including the recorded stats heading

776cf9720

c75aa7ef9
Test-Change: .claude/hooks/tests/composition-spine.test.ts B-F2 re-check; criteria 2-3 require all target claims to preserve price pairs and step order

40dfa80ba

9a3a4b82f
Test-Change: .claude/hooks/tests/composition-spine.test.ts B-F1 re-check; criterion 4 requires a target when the optional link label is shown

e21316a56
Test-Change: .claude/hooks/tests/composition-spine.test.ts B-F1..B-F6; heading->headline prop fix, ref-list mutation in dropped-unit negative, stub-load expectation
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/component-library/sections/SectionCta.astro B-F4/B-F5; real props surface is headline/body/ctaText/ctaHref (extractor projection)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/ B-F4; producer objective forbids phantom props, re-record emits ref lists
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/ B-F4; regenerated from the fresh stage-2 composition via extract-template-family

9137c0c34

245d33649

3fb7d8b3f
Test-Change: .claude/hooks/tests/composition-spine.test.ts B-F1; B-F2; B-F4; B-F5; B-F6; brief criteria 1-4
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/component-library/sections/SectionContent.astro B-F5; brief criterion 2 (real Props contract for the CLI/test surface)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/component-library/sections/SectionCta.astro B-F5; brief criterion 2
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/component-library/sections/SectionStats.astro B-F5; brief criterion 2
Test-Change: .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts B-F4; brief criterion 3 (objective requires one props key per rendered prop and ref lists, no phantom props)

3dbd303ce
Test-Change: .claude/hooks/tests/composition-spine.test.ts A-F1; brief criteria 3 and 4 require wrong-caption, dropped-price and missing-label outcomes

afdd628d7

24dafe064
Test-Change: .claude/hooks/tests/composition-spine.test.ts A-F2; valid writer phone, email and external citations must pass criterion 2

cb26e37ba

3aa7a5789
Test-Change: .claude/hooks/tests/composition-spine.test.ts B-F3; brief criterion 2 and plan D5 require N:1 resolution from actual source consumers

51b7055a5
Test-Change: .claude/hooks/tests/composition-spine.test.ts route set now includes IA site-tree routes (plan D10, done-criteria 2-3)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/ia/architecture.md adds /contact/ so the recorded CTA link resolves against the IA (plan D5 unresolved-ref)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/content/writer/service-pages/plumbing.md restores /contact/ CTA link after route-set fix
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/content/writer/service-pages/drain-cleaning.md restores /contact/ CTA link after route-set fix
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/plumbing.json regenerated by extractor from the corrected family
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/drain-cleaning.json regenerated by extractor from the corrected family

03056e023
Test-Change: .claude/hooks/tests/composition-spine.test.ts source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/stages.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/content/writer/service-pages/plumbing.md source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/content/writer/service-pages/drain-cleaning.md source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/handoff.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/log.md source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/meta.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/session.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/transcript-child.jsonl source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/output/_composition-notes.md source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/output/templates/service.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/posttool-toolu_01LLJAubYa95KkYkmMhyQdwJ.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/pretool-toolu_01LLJAubYa95KkYkmMhyQdwJ.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/subagentstop-a39c85b0920c7a97e.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/posttool-toolu_01R52Aoqx9kw3B16Uvu1T8Af.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/pretool-toolu_01R52Aoqx9kw3B16Uvu1T8Af.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/subagentstop-ae296b186011b07a2.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/composition.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/drain-cleaning.json source: plan D10/D11, done-criteria 1-4,7
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/plumbing.json source: plan D10/D11, done-criteria 1-4,7

47b795c73
Test-Change: .claude/hooks/tests/scan-section-shape-alignment.test.ts <source: brief criteria 5-6 / plan D9>
Test-Change: .claude/skills/dev-build-astro/test/section-required-fields/fail-custom-cta-empty/fixture.json <source: brief criteria 5-6 / plan D9>
Test-Change: .claude/skills/dev-build-astro/test/section-required-fields/fail-custom-hero-eyebrow-empty/fixture.json <source: brief criteria 5-6 / plan D9>
Test-Change: .claude/skills/dev-build-astro/test/section-required-fields/fail-custom-hero-subheadline-empty/fixture.json <source: brief criteria 5-6 / plan D9>
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-hero-no-subheadline/fixture.json <source: brief criteria 5-6 / plan D9>
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-hero-no-subheadline/compositions/service.json <source: brief criteria 5-6 / plan D9>
Test-Change: .claude/skills/dev-build-astro/test/section-required-fields/pass-custom-hero-no-eyebrow/fixture.json <source: brief criteria 5-6 / plan D9>

1dd4c47b9

5a84128f3

c83dfc306

```

Requesting merge with verdict ready.


## Applied-stack merge attempt eaf2f75a-7b67-4ad4-b68d-fd0227b71298 — 2026-10-08

Recorded and observed top: 6e9992221de18460e6f57a80805bc5c6d5a3daeb. Built-on target / refreshed AKROGON_BASE: cf0b32e8fc2a77befc48747333c931e1eca39810. Holder saved head 2c401c114c5e88e6014507bcb79191bfba852329. Carried members: landing-writing-brief (tip f38a06b8ee65fd6c8226c018ff76f420f4ca4fd3) and csp-effective-policy-check (tip a79377b1249e37c0d77f6484799526743580576d). Worktree clean at start. Read carried briefs. No commits, fetch or rebase on applied stack. Every refreshed configured check and full merge verification runs with install-lock setup; evidence merge5-B-*.log.


Applied-stack results on tested top 6e9992221de18460e6f57a80805bc5c6d5a3daeb, target/base cf0b32e8fc2a77befc48747333c931e1eca39810: every configured check completed exit 0. Selftest: 2675 pass, 16 todo, 0 fail across 185 files, 160.87s. Logs merge5-B-{parity,contracts,test,test_changed,selftest}.log and merge5-B-results.txt.

Full framework:verify completed exit 1. Its sole failing check is lint, with four errors:
- **M5-F1**: landing-writing-brief changes `.claude/hooks/tests/client-voice-spine.test.ts:43` and `.claude/hooks/tests/landing-writer-context.test.ts:28` declare `const escape`, triggering lint/suspicious/noShadowRestrictedNames: `Do not shadow the global "escape" property.`
- **M5-F2**: csp-effective-policy-check changes `.claude/skills/_shared/libraries/csp/effective-policy.ts:350` and :351 pass expression callbacks returning the result of push into forEach, triggering lint/suspicious/useIterableCallbackReturn: `This callback passed to forEach() iterable method should not return a value.`

Failure output at merge5-B-verify.log lines 5000–5043 includes `Found 4 errors` and lint exit 1. Diagnostic command `bun run lint --diagnostic-level=error` prints the four errors and `error: script "lint" exited with code 1`; complete diagnostics in merge5-B-lint-errors.log. This confirms the carried-file locations while making no source edits. All integration verification lanes completed without another failing test or suite.

No commits, fetch, rebase, merged --check, push or broadcast on the applied top. Verification generated checksums.json updates from the initially clean worktree; saved that generated diff as merge5-B-generated-checksums.diff and restored the recorded top's file. Removed the generated Python bytecode cache. Routing red checks via check.fix for attempt eaf2f75a-7b67-4ad4-b68d-fd0227b71298; actual result follows.

Routing completed exit 0: `batch split, holder keeps 1 of 2 members`. Holder remains in merge with landing-writing-brief retained, new attempt b465e5e4-9c88-418f-949a-2fa9d8f9da8a and applied top 3bcd352e76a213080cd6769127b1f67664f9cec3. Worktree clean after the split. The pass ends at the fresh prompt, as the updated merge skill directs. No push occurred.


## Applied-stack merge attempt b465e5e4-9c88-418f-949a-2fa9d8f9da8a — 2026-10-08

Observed and recorded top 3bcd352e76a213080cd6769127b1f67664f9cec3. Refreshed target/base cf0b32e8fc2a77befc48747333c931e1eca39810. Retained member landing-writing-brief. Worktree clean. No commit, fetch or rebase. Running every configured check and full merge verification with refreshed install-lock setup. Evidence merge6-B-*.log.


Applied-stack results on tested top 3bcd352e76a213080cd6769127b1f67664f9cec3, target/base cf0b32e8fc2a77befc48747333c931e1eca39810: parity/contracts/test/test_changed/selftest all exit 0. Selftest: 2633 pass, 18 todo, 0 fail across 184 files, 165.54s. Evidence merge6-B-*.log and merge6-B-results.txt.

Full framework:verify completed exit 1. Only failed check: lint with 2 errors. M5-F1 persists in the retained landing-writing-brief: `.claude/hooks/tests/client-voice-spine.test.ts:43` and `.claude/hooks/tests/landing-writer-context.test.ts:28` declare `const escape`, violating lint/suspicious/noShadowRestrictedNames (`Do not shadow the global "escape" property.`). Diagnostic command bun run lint --diagnostic-level=error completed exit 1, preserved in merge6-B-lint-errors.exit and merge6-B-lint-errors.log. Main verification failure: merge6-B-verify.log lines 4994–5008, terminal framework:verify exit 1 at end. Core verification completed successfully in 515.37s with no failing integration suite. The removed CSP member's M5-F2 errors are absent.

No commits, fetch, rebase, merged --check, push or broadcast. Preserved verification-generated checksums diff as merge6-B-generated-checksums.diff, restored only that generated file to the initially clean recorded top, and removed the generated Python bytecode cache. Routing red checks through check.fix for attempt b465e5e4-9c88-418f-949a-2fa9d8f9da8a; actual result follows.

Actual route result: `batch split, holder keeps 0 of 1 members`, exit 0. Holder remains merge with no carried members, fresh attempt 3964611f-c9c5-4475-804c-5ed400255b20 and applied top 1d0f1c422d82de316c2ecaaf64b7ed20d33ce416. Worktree clean. No push occurred. This pass ends at the fresh prompt.


## Applied-stack merge attempt 3964611f-c9c5-4475-804c-5ed400255b20 — 2026-10-08

Observed and recorded top 1d0f1c422d82de316c2ecaaf64b7ed20d33ce416. Refreshed target/base cf0b32e8fc2a77befc48747333c931e1eca39810. No carried members. Worktree clean at start. No commit, fetch or rebase. Running every configured check and full merge verification with refreshed install-lock setup. Evidence merge7-B-*.log and merge7-B-results.txt.

All configured checks passed on recorded top 1d0f1c422d82de316c2ecaaf64b7ed20d33ce416, target/base cf0b32e8fc2a77befc48747333c931e1eca39810: parity, contracts, test, test_changed, selftest and framework:verify all exit 0. Standalone selftest: 2615 pass, 6 todo, 0 fail across 181 files, 154.46s. Full core verification completed in 514.14s. Evidence merge7-B-*.log and merge7-B-results.txt. No advisory failure. Saved verification-generated checksums diff as merge7-B-generated-checksums.diff, restored only that generated tracked file, and removed the generated Python bytecode cache. No commit, fetch or rebase. Proceeding to merged --check.

merged --check returned ok, exit 0. Confirmed tested_top equals recorded HEAD 1d0f1c422d82de316c2ecaaf64b7ed20d33ce416 and worktree clean. Read completion owner composition-contract/ISSUE.md. Other open leaves remain, so this leaf does not complete the issue or an epic. Proceeding to command-owned push and phase move.

Final command returned moved merged, exit 0. Phase is merged. Command-owned fast-forward push completed; remote main read-back equals tested top 1d0f1c422d82de316c2ecaaf64b7ed20d33ce416. Worktree clean. No issue complete or epic complete line was emitted, so no broadcast is required.
