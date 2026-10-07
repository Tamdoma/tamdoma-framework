# Independent opening territory map — slot B

Inspected 2026-10-06 at framework HEAD `09f8b8047c826a5cc98d1d02b925427b3afcc062`. Read all 53 seeds #123–175, the cited live skills/hooks/workflow, `docs/reference-index.md`, relevant area references, `learnings/LESSONS.md`, and chart/closed-work locks. #111 and #112 are excluded. No other slot's opening map was read. No repository file was edited.

This is a framework contract/source review, with small in-process, read-only probes. It is not a replay of the Stopsol build. VERIFIED means the reported failure mechanism or incompatible contract is present at HEAD. A verified policy constraint is identified as such, not silently called an implementation bug. Consumer-specific outcomes remain unverified where the consumer artifact or runtime was unavailable. All evidence paths below are relative to the framework root.

The strongest shaping decisions are whether selection can happen before all three mockups pass review, whether phase closure follows effective unit outcomes or every historical attempt, and what counts as a composition's content authority. Those decisions change downstream contracts. They should precede implementation of their dependent leaves. Independent point repairs can proceed separately.

## 1. Seed-by-seed verdicts

| Seed | Current-HEAD verdict and inspected evidence | Proposed destination |
|---|---|---|
| 123 | **VERIFIED, mixed policy and capability gap.** `.claude/skills/design-create-mockup/SKILL.md:130-142` fixes three variants and declares no direct variant-build route, `scripts/verify-variant-plan.ts:87` enforces three, and `kit/contracts.md:44` excludes MP4. One-shot/direct construction is a new policy choice, not a broken declared route. | C01 route/count, C03 video |
| 124 | **VERIFIED, intentional historical-attempt barrier.** `.claude/workflow/scripts/advance-phase.ts:259-276` rejects unfinished records and demands later clean supersession of every failed unit, so an abandoned sibling remains relevant. Merge its lifecycle mechanism into #125/#159 and carry its chosen-variant case into #128. | C01 case, C02 mechanism |
| 125 | **VERIFIED, intentional close semantics with additional record-scope gap.** `.claude/workflow/scripts/advance-phase.ts:92-110` selects only blueprint-mode exact-phase/exact-blueprint records, while `:259-276` judges historical attempts. `.claude/hooks/infrastructure/hook-state-tracking.ts:61-67` separately blocks overlapping unfinished dispatch. | C02 |
| 126 | **VERIFIED, analyzer limitations.** `.claude/skills/_shared/libraries/motion-vocabulary/index.js:76-77` treats data script bodies as JavaScript, `:609-663` recognizes only particular collection drivers, and `:690-715` derives classes from the terminal selector compound. A valid application/json block reproduced a Babel parse failure. Interaction false-positive claims need reveal-candidate-specific cases, not every class toggle. | C04 |
| 127 | **VERIFIED, bundle-root mismatch.** `.claude/skills/design-create-mockup/SKILL.md:206` resolves photos against `media_path`; `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs:203` serves only the variants directory and `:75-95` excludes references outside that root from local-file evidence. | C03 |
| 128 | **VERIFIED, deliberate three-way preselection workflow.** `.claude/workspaces/website/blueprints/local-business-website.md:67-99` reviews variants before the choice at `:830`; `.claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts:76` requires three. No chosen-variant state narrows those preceding obligations. | C01 |
| 129 | **VERIFIED upload restriction, UNVERIFIED premise that HEAD mockups allow MP4.** `integrations/lens/shared.ts:576-577` omits MP4 and `:659` rejects unsupported types. `.claude/skills/design-create-mockup/kit/contracts.md:44` also excludes MP4 at HEAD. A consumer-local allowance does not establish framework parity. | C03 |
| 130 | **VERIFIED, narrow deliverable grammar.** `.claude/hooks/infrastructure/deliverable-verification.ts:36-51` recognizes only particular separators and backtick forms, and `:81-83` turns parsed bullets into path obligations. Prose bullets and alternate path descriptions can become invalid filesystem checks. | C05 |
| 131 | **VERIFIED false-positive scope, UNVERIFIED permanent advancement deadlock.** `.claude/hooks/validation/validate-placeholders.ts:84,134-140,166-168` matches “coming soon” in almost all `.spec` files, including state and quoted legitimate copy. Inline probes confirmed both. Advancement scripts write state directly, so the stronger “no sanctioned advancement ever” claim is not established. | C06 |
| 132 | **VERIFIED conditional cleanup/scan mismatch, UNVERIFIED reported permanent red state locally.** `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:266-283,305-310,346` cannot retire unowned markerless old-only files; `.claude/hooks/infrastructure/default-browser-policy.ts:382-400` scans obsolete docs and `.claude/hooks/infrastructure/browser-policy.ts:102,665-668` rejects relay references. No retired consumer relay file exists in this checkout. | C25, policy hold |
| 133 | **UNVERIFIED timing failure at HEAD.** `.claude/hooks/tests/write-lane-reachability.test.ts:866-915` still places 36 synchronous subprocesses in one test without an explicit test timeout, and `package.json:8` runs Bun's isolated suite without a timeout override. The structural risk is real, but no timing failure was reproduced on this host. | C27, measurement hold |
| 134 | **VERIFIED, deterministic state corruption.** `.claude/hooks/infrastructure/hook-state-checkpoint.ts:639-640` uses `active_skill:\s*\S*`, which crosses a newline after an empty field and consumes the next key. An inline replacement probe removed `phase_entered_at:`. | C07 |
| 135 | **VERIFIED, producer/parser indentation mismatch.** `.claude/skills/_shared/scripts/batch-lane.ts:482-515` expects unindented `- unit_id:` and two-space fields, but `.claude/skills/design-create-components/subroutines/prep/compute-batch-assignments.md:204-214` emits an indented `units` list with four-space fields. | C08 |
| 136 | **VERIFIED, incompatible worker log template.** `.claude/skills/design-shape-extraction-batch/SKILL.md:67-84` emits a log lacking the required Summary/Coverage structure, while `.claude/hooks/validation/validate-log-route.ts:82-127` blocks that structure's absence. | C05 |
| 137 | **VERIFIED residual screenshot-path refusal, original entrypoint claim obsolete.** `.claude/skills/_shared/subroutines/connectors/browser-automation.md:20-22,120` now uses bare `blepsis`. `.claude/hooks/validation/classify-spec-bash-mutation.ts:63-65,903-915,965-968` nevertheless rejects a `blepsis render_html ... --output .spec/.../deliverables/...png` probe. | C09; do not restore retired entrypoint |
| 138 | **VERIFIED current sequential discovery, deliberate delivered policy.** `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md:154-187` samples all CUSTOM pages and one first page per other stem inline. `.claude/skills/design-shape-extraction-batch/SKILL.md:13-33` does not declare the equivalent unrestricted read manifest. Turning the census into batch work is a policy/ownership change. | C10 |
| 139 | **VERIFIED, single-source-only composition authority.** `.claude/skills/design-create-compositions/kit/contracts.md:69,314,320` requires one `content_source` per section and rejects orphan writer markers; `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js:80-106` maps only that single source. No multi-source authority is declared. | C11 |
| 140 | **VERIFIED, deliberate terminal-CTA rule.** `.claude/skills/design-create-compositions/kit/contracts.md:318` and `scripts/verify-composition-rules-fixtures.js:55-63` require the highest-order nonconditional section to be CTA. An approved page ending in contact/proof/FAQ cannot pass unchanged. | C13, reopen delivered policy |
| 141 | **VERIFIED, conditional parity can be unsatisfiable.** `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js:144-151` requires adjacent backgrounds to differ; `kit/contracts.md:191` permits conditional template sections; `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md:194,249` applies fixed backgrounds then skips absent conditional sections without resolving rendered parity. | C12 |
| 142 | **UNVERIFIED at HEAD, delivered fix.** `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md:126` now logs `Route: composition-slots`, consistent with `.claude/skills/test-audit-design-impeccable/SKILL.md:55`. `.claude/skills/_shared/common-boilerplate.md:187-191,223-225` supplies standard Summary/Coverage. The reported conflicting route/template is gone. | Off route, delivered duplicate |
| 143 | **UNVERIFIED original required-offer-input failure at HEAD, delivered fix.** `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md:11-27` makes slug/form/variants optional, and `:63` explicitly ends the reservation branch when no slug is supplied. `SKILL.md:255-263` still dispatches the guarded prep. A missing workspace binding would be a separate handoff defect, not proof of this report. | Off route, delivered duplicate |
| 144 | **VERIFIED missing assignment write lane.** `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md:122,200` writes content assignments under `.spec/context/development/project/`; `.claude/hooks/validation/validate-spec-path.ts:201-202` permits only the earlier unit-spec/assignment names. The normal manifest at producer `:157` is project-side, so the report's blanket `.spec` manifest claim is too broad. | C26 |
| 145 | **VERIFIED, final artifact rejected by variant-only pairing.** `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/pairing.ts:5-9,13-22` defaults to variant fanout and rejects an HTML basename outside `variant-NN-*.html`, including `final.html`. | C01 |
| 146 | **VERIFIED, sanctioned Lens commands blocked by Bash path classifier.** `.claude/hooks/validation/classify-spec-bash-mutation.ts:903-915,965-968` trusts only particular `.claude` scripts, not `bun run integrations/lens ... .spec/...`; an inline upload-command classification returned `spec-bash-write`. Staged `.spec` cleanup needs a declared mutation lane too. | C09 |
| 147 | **VERIFIED partially.** `.claude/hooks/validation/classify-spec-bash-mutation.ts:63-65,965-968` blocks the reported sed/paste read pipeline against deliverables. The reported `grep -rhoi ... .spec/shared | sort | uniq -c | head` pipeline passes at HEAD. The emitting adapter is `.claude/hooks/pretool/pretool-bash-astro-init.ts:160-165`; its label is not evidence that Astro bootstrap logic made the decision. | C09 |
| 148 | **VERIFIED operator-input contract conflict.** `.claude/skills/arch-create-analytics-config/SKILL.md:20` omits AskUserQuestion, while `subroutines/prep/analyze-requirements.md:128-162` requests consent answers and `:75-85,177` mixes supplied requirements with derivation. The skill cannot use its prescribed question tool through that declared allowlist. | C15 |
| 149 | **VERIFIED mapper limitation, runtime miss not replayed.** `.claude/skills/arch-create-analytics-config/libraries/goal-event-mapping.md:19` maps `cta_click` to All Elements; `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md:117-129,155-165` emits direct Click Element selector matching. An anchor selector does not describe a nested clicked child. Link-click payload support already exists at `:172-187`. | C16 |
| 150 | **VERIFIED identity-selection gap.** `.claude/skills/_shared/subroutines/connectors/context7.md:53,210-213` chooses a version match or the first result without establishing package identity; `:374-375` records the selected ID as evidence. The particular consumer's wrong returned libraries were not queried here. | C17 |
| 151 | **VERIFIED empty singular-image acceptance.** `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md:64-68` accepts an `image` object but checks concrete `media_path` only in `images[]`; `kit/contracts.md:77` still permits the singular branch. | C18 |
| 152 | **VERIFIED, deliberate absence of an acceptance override.** `.claude/hooks/posttool/skill-completion.ts:152-164` records residue as failure and skips gates; `.claude/workflow/scripts/advance-phase.ts:482` refuses completion-category progression. Operator acceptance is not currently a distinct sanctioned terminal outcome. | C02, reopen delivered policy |
| 153 | **VERIFIED family-membership authority mismatch.** `.claude/skills/dev-build-astro/scripts/extract-template-family.ts:526-548,569` selects writer `page_type` matches instead of authoritative composition `pages[]` membership declared by `.claude/skills/design-create-compositions/kit/contracts.md:171`. | C14 |
| 154 | **VERIFIED projection/shape mismatches.** `.claude/skills/dev-build-astro/scripts/extract-template-family.ts:175-221,353-354,438-445` splits/detects a narrower set of shapes than `.claude/skills/_shared/schemas/section-shape-contract.ts:3-20,73-80,103-110`; extractor `:316-323` can include H1 in the hero's first paragraph. Exact Stopsol content was not replayed. | C14 |
| 155 | **VERIFIED producer/required-field mismatch, requirement itself locked.** `.claude/skills/_shared/schemas/section-shape-contract.ts:123-130` requires hero eyebrow; `.claude/skills/dev-build-astro/kit/contracts.md:336-346` requires per-page hero/CTA fields, while composition props remain open/optional at `.claude/skills/design-create-compositions/kit/contracts.md:78`. No universal producer contract guarantees those required props. | C14 |
| 156 | **VERIFIED extraction read-manifest gap.** `.claude/skills/dev-extract-batch/SKILL.md:21-24,51-57` limits reads to item spec/path, while `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md:164-194` chooses one source and does not carry all composition/meta context required by `subroutines/phases/content-extraction.md:156,194-210`. | C14 |
| 157 | **VERIFIED props-only sections forced into text authority.** `.claude/skills/design-create-compositions/kit/contracts.md:314` mandates source linkage and `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js:312-352` groups every `content_source` into N:1 derived sections without a props-only branch. Empty required-field arrays are not proof that props supply actual rendered content. | C11 |
| 158 | **VERIFIED review-only retries cannot terminate from output presence.** `.claude/skills/_shared/scripts/batch-size-fit.ts:80-103` always retains review-only units and drops their status; `.claude/skills/_shared/scripts/batch-lane.ts:503` infers completion from files, not durable review outcome. A round-number shortcut would suppress failed reviews as well. | C08 |
| 159 | **VERIFIED partial-batch retry/closure mismatch.** `.claude/workflow/scripts/advance-phase.ts:259-276` requires later clean supersession for every unit of a failed batch, but `.claude/skills/_shared/scripts/batch-size-fit.ts:92` omits already-written outputs. A later subset retry cannot discharge the whole earlier batch under current semantics. | C02 |
| 160 | **UNVERIFIED at HEAD, delivered route split.** `.claude/workspaces/website/blueprints/local-business-website.md:146-151` dispatches the component route, and `.claude/skills/dev-build-astro/SKILL.md:264-275` gives it scoped entries, including image wiring at `:273`. The old whole-skill setup/assembly replay is gone. | Off route, delivered duplicate |
| 161 | **VERIFIED video staging halt.** `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md:140-149` defines image/icon-only types and halts on other files, including video. Whether the framework should support video is an operator scope choice. | C18 |
| 162 | **VERIFIED broad duplication mechanism, consumer byte identity unverified.** `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md:84-97,115-116` mirrors the whole media tree into public images; `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md:84-89` uses a separate component copy path. This can ship unused full originals beside mockup-selected copies. | C18 |
| 163 | **VERIFIED hero identification/projection gaps.** `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md:76-78` recognizes only hero/hero-- keys; `.claude/skills/dev-build-astro/scripts/extract-template-family.ts:316-332` does not project CTA links. `.claude/skills/dev-build-astro/kit/contracts.md:336-346` imposes page-type fields even where a route's identity differs from writer classification. | C14 |
| 164 | **VERIFIED repair ownership mismatch.** `.claude/workspaces/website/blueprints/local-business-website.md:161-166` sends foundation failures to extraction, while `.claude/skills/test-verify/subroutines/verify/component-coverage.md:60-65` calls all component failures unmappable. Its `:32` writes sibling `repairs.json`, making unscoped repair-file reuse another risk, not a reproduced stale consumer file. | C19 |
| 165 | **VERIFIED loss of headings/markup boundary.** `.claude/skills/dev-build-astro/scripts/extract-template-family.ts:196-208` retains a section heading only through a nonempty lead unit and `:453-457` emits block headings instead of guaranteed section-heading preservation. Comment directives remain in the parsed body. | C14 |
| 166 | **VERIFIED two independent verifier-boundary defects.** `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js:40,55-61` parses plain JSON, whereas `.claude/skills/test-audit-technical-seo/kit/schema-recommendations-template.md:37` declares Markdown fenced JSON; `.claude/skills/dev-build-astro/scripts/verify-sitemap.js:107-124` derives nested `index.html` as `/.../index` rather than the route URL. | C20, separate leaves |
| 167 | **VERIFIED fixed-kit integration assumptions.** `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md:199-218` copies status pages byte-for-byte; kit thank-you at `kit/thank-you.astro:4-8,48` and error at `kit/form-error.astro:4-13` hardcode language/layout/main assumptions. The exact incompatible Stopsol layout signature was not inspected. | C21 |
| 168 | **UNVERIFIED at HEAD, delivered analytics install.** `.claude/skills/dev-build-astro/SKILL.md:276-284` includes consent/GTM/GA4 apply-config in page-assembly prep, and `.claude/workspaces/website/blueprints/local-business-website.md:167-173` dispatches that route. No missing dispatch remains. | Off route, delivered duplicate |
| 169 | **UNVERIFIED absent-emission failure at HEAD.** `.claude/skills/dev-assemble-batch/SKILL.md:21` already injects `.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`, whose `:5,11,15,30` explicitly owns emission from the binding. Page-assembly's local input list does not explicitly repeat that binding, but omission from that list alone does not prove an unowned step or failed current run. | Off route pending same-HEAD handoff/emission replay |
| 170 | **VERIFIED scanner false-positive mechanisms.** `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js:57-60` matches hostname text without proving an active transport, and `.claude/skills/dev-build-astro/scripts/lib/architecture/scan-helpers.js:121-148` retains script/style body text as visible-copy candidates. An inline script-only input produced a nonempty visible-copy result. | C20 |
| 171 | **VERIFIED closed surface vocabulary and weak carrier check.** `.claude/skills/design-create-compositions/kit/contracts.md:80` allows only three surface tokens; `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js:221-228` tests token presence in source rather than proving a surface carrier. Exact approved Stopsol teal values were not inspected. | C12 |
| 172 | **VERIFIED stale automatic gate phase binding.** `.claude/skills/dev-build-astro/verification-gates.json:7` and the other 15 declarations bind `development`, while `.claude/hooks/posttool/skill-completion.ts:556-557` requires exact current-phase matching. The split blueprint phases never equal that legacy phase. Manual job/finalize checks still exist, so this is not proof of zero build verification. | C22 |
| 173 | **VERIFIED repo-path normalization mismatch.** `.claude/hooks/infrastructure/subroutine-registry.ts:79-97` normalizes separators/trailing slash but not the leading repository slash, and `.claude/hooks/validation/validate-handoff-schema.ts:319-320` uses it for output containment. Inline relative output matched while the same output with a leading slash failed. | C23 |
| 174 | **VERIFIED input and rendered-media gaps, TMPDIR failure unverified.** `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts:48-58` reads `dist_path`/producer deliverable directory, not the reported `dist_root`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/rendered-images.ts:14-19,40-47` recognizes img/noscript, not video/source/poster. The empty-TMPDIR host condition was not reproduced. | C20 dist input, C18 video, off-route TMPDIR branch |
| 175 | **VERIFIED static CSP authority mismatch.** `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md:111` copies analytics security headers verbatim; `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md:96-102,122-138` adds fixed Lens/pages/workers origins rather than deriving all actual form hosts. Existing SEO checks also expect the fixed origins. Actual external transport needs require a build/provider probe. | C24 |

## 2. Locks and collisions

These are scope locks, including delivered choices that a seed now challenges. A new seed is not authorization to silently reverse them. The last standalone chart marker is authoritative. In particular `fork-context-size/CHART.md:55-57` ends Handed off despite an earlier Held line.

| Lock | Evidence | Affected intake and treatment |
|---|---|---|
| L01 Three-way mockup process | `issues/closed/homepage-variant-process/ISSUE.md:4-8`; `rendered-variant-review/design.md:8,13,18` and `brief.md:24` under that closed issue. | #123/#124/#128/#145 overlap a deliberately delivered preselection comparison workflow. Reopen count/choice timing explicitly. Local rendered review's accepted limit did not include hosted Lens parity, leaving #127 as a real follow-up gap. |
| L02 Phase close and residue | `issues/closed/phase-completion/phase-advance/brief.md:17-28`. | #124/#125/#152/#159 directly collide with historical-attempt/full-unit-supersession and no acceptance-override choices. #134 is a preserving repair to the same system. Keep evidence-envelope, latest-run and checkpoint-cohort protections. |
| L03 Route and owner split | `issues/closed/fork-context-size/route-required/brief.md:16`; `component-build-split/brief.md:4,10-15`; `analytics-early-install/brief.md:4,12-18` under the same issue. | #142/#143/#160/#168 are delivered duplicates at current HEAD. #172 is an uncorrected registration artifact, not a reason to undo routes. Restore neither whole-skill component dispatch nor a separate earlier analytics phase. |
| L04 Component sampling | `issues/closed/website-build-contracts/components-stem-sampling/brief.md:4,10`. | #138 proposes replacing delivered all-CUSTOM/first-per-stem discovery. Keep sampling semantics unless the operator explicitly changes them. |
| L05 Composition rules | `issues/closed/website-build-contracts/compositions-rules/brief.md:4,10-12`. | #139/#157 expand source authority; #140 changes terminal CTA; #141/#171 change background validity. These need explicit compatibility decisions, not validator exemptions presented as repair. |
| L06 Hero/slot fields | `issues/closed/website-verify-gates/slot-and-hero-fields/brief.md:10-12`; `issues/closed/template-family-hero/hero-subheadline/brief.md:4,10-12`. | #151 is a remaining empty-image branch. #154/#163 expose projection/identity edge cases. Making eyebrow optional for #155 would reverse a mandatory-field choice. Preserve the existing first-post-H1 subheadline outcome when fixing extraction. |
| L07 Batch read manifest | `issues/closed/batch-dispatch-lane/batch-read-inputs/brief.md:4,10-12`. | #156 repeats a repaired mechanism in a newly introduced worker family. #138's worker is also incomplete for proposed discovery. Expand the existing declared-read mechanism, not discretionary unrestricted reads. |
| L08 Placeholder exemption scope | `issues/closed/spec-write-gate/derived-schema-placeholder/design.md:7,18`. | #131 cannot be solved with blanket `.spec`/control-plane exemption without reopening the narrow-exemption decision. Quoted customer copy and actual runtime-state paths are distinct cases. |
| L09 Update ownership/browser cutover | `issues/closed/update-ownership/file-ownership/design.md:11,98`; `issues/chart/browser-core-path/forks/framework-link.md:31`; `issues/chart/browser-core-path/CHART.md:4,9,12,26`; `issues/closed/blepsis-cutover/blepsis-link/brief.md:4,12-15`. | #132 asks for deletion of old-only markerless remnants that are deliberately unowned. #137's retired-entrypoint fix would violate bare-blepsis ownership. The live Bash capability gap can be repaired without reviving old browser services. |
| L10 Verify gates stay outcome-bearing | `issues/chart/verify-gate/CHART.md:7-10,27`. | #133 must keep the reachability assertions and required suite. `capture-hang`'s browser runtime mechanism is unrelated to a 36-subprocess test budget. |
| L11 Assembly/SEO owner | `issues/closed/website-build-contracts/astro-assembly-and-seo/brief.md:12,14`. | #169's current library already owns JSON-LD emission. #175 challenges the delivered single analytics CSP owner and deploy-copy boundary. Preserve one owner unless explicitly changed. |
| L12 Existing limited skill-model rewrite | `issues/chart/skill-model-rewrite/CHART.md:33,65`. | That handed-off chart covered its enumerated contradictions and sampled skills, not every future contract defect. Shared files alone do not make these seeds duplicates or dependencies. |

No exact #123–175 source-path or framework-identity matches were found by the targeted lock search. The important overlaps above are behavioral, not just issue-number duplication. Existing `client-review-integrations` work does not prove MP4 or local-photo hosted fidelity; preserve its established feedback/closure evidence contract.

## 3. Proposed charts, forks, practitioner questions, and lifetime traps

These are proposed destinations, not created charts. All framework leaves belong in this repository. A Lens service-side change would have its own registered service destination if upload support proves it necessary. Shared chart destination does not imply sequential leaves. Evidence for each cluster is the corresponding table rows and locks above.

### C01 — `chosen-mockup`

Seeds: #123 route/count, #128, #145, with #124's abandonment scenario. Merge #123's direct route/count and #128's missing state into one decision. Keep the coverage adapter independently checkable. Locks: L01, L02.

**Fork C01-Q1:** Must all three candidates pass before selection, or can the operator select a candidate early and make it the only active obligation? Keep the current process and the reported abandon case remains an explicit policy refusal. Introduce explicit candidate-set and selected-artifact state and reviews can narrow deliberately, but comparisons, worker counts, audit summaries and choice provenance must all agree. Recommend explicit selected-artifact state only if early selection is wanted, rather than manufacturing three copies or silently ignoring failed siblings.

**Practitioner question:** Is “direct” an initial single-candidate job, or a repair of one selected candidate from an existing three-way job? Those have different obligations. **Lifetime traps:** Selection is not proof the selected artifact passed quality checks. Later refinements must invalidate the previous approval/hash. Preserve original comparison evidence without making abandoned alternatives eternal active obligations. Coverage must accept an identified final artifact rather than infer lifecycle from its filename.

### C02 — `phase-outcomes`

Seeds: #125, #152, #159, merging #124's run-history mechanism. #125/#159 are the same attempt-versus-unit-success problem. #152 is a separate terminal-outcome policy within the same closure authority. Lock: L02.

**Fork C02-Q1:** Keep the delivered all-history/full-batch-supersession rule, or close against an authoritative set of current obligations with outcomes keyed by unit? The former remains strict but requires complete reruns after subset recovery. Recommend the latter if targeted retry is a supported operation. It must retain attempt history and invalidate supersession when inputs/artifacts change, rather than dropping records because they are old or files exist. Decide whether a standalone/targeted dispatch may discharge a blueprint obligation and how it proves that association.

**Fork C02-Q2:** Is operator-accepted residue a valid terminal result? Keep it invalid and require actual remediation, or record a separate accepted-residue outcome scoped to named obligations, artifact hashes and accepting operator. A generic force-success switch invites stale acceptance and skipped quality gates. Acceptance must not impersonate `Coverage: complete`, nor skip unrelated gates.

**Practitioner question:** Which stable obligation is satisfied by a retry, and does a later failed attempt invalidate an earlier success? **Lifetime traps:** Preserve checkpoint atomicity, latest evidence, parent/child association and non-overlap checks. Do not replace failed attempts with deletion or falsified full batches. These choices change delivered semantics and require explicit reopening.

### C03 — `mockup-bundle`

Seeds: #127, #129, #123's video branch. Different leaves can cover asset-root portability and supported MIME types within one mockup delivery contract. Locks: L01 and existing client-review evidence contracts.

**Fork C03-Q1:** Produce a self-contained review/upload bundle with local assets, or teach every review and Lens stage the external media roots? Recommend the self-contained bundle because the exact reviewed bytes can be uploaded and hashed together. This duplicates selected assets in the bundle and needs explicit relative URL rewriting. Multi-root serving retains source layout but invites local/hosted divergence and incomplete evidence hashes.

**Fork C03-Q2:** Support video end-to-end, or explicitly disallow it at the producer boundary? Supporting it requires agreement across mockup contracts, Lens acceptance/MIME, nested assets, browser playback and hosted URLs. Adding MP4 to one allowlist proves none of those. Keeping video unsupported avoids false promises but cannot satisfy an approved motion/video design.

**Practitioner question:** Can the hosted reviewer load every reviewed photo, source/poster and font from exactly the same artifact? **Lifetime traps:** No parent-directory traversal or absolute workstation paths in published bundles. Changed asset bytes invalidate prior review evidence. The Lens service's actual upload/serve behavior is an external proof needed before handoff, not established by this map.

### C04 — `motion-analysis`

Seed: #126. No need to include photo, choice, or browser policy fixes merely because they appeared in the same mockup run.

**Fork C04-Q1:** Narrow the verifier to the declared reveal mechanism, or recognize broader executable drivers/interactions? Recommend a declared reveal contract plus correct script-type filtering. Broad syntax recognition grows a partial JavaScript interpreter and can repeatedly misclassify valid interactions. Narrow recognition requires the producer to emit the supported contract and must not claim to verify unrelated menus/tabs.

**Practitioner question:** Which exact element stays hidden without its claimed reveal driver, including reduced-motion mode? **Lifetime traps:** JSON script data must never reach a JavaScript parser. Ancestor state and child motion must remain distinct. A direct node toggle and array iteration are different executable structures. Tests should pair a genuinely stranded reveal with compliant JSON, ancestor-state and interactive controls, avoiding blanket exclusions that hide a real unreachable reveal.

### C05 — `completion-contracts`

Seeds: #130, #136. Keep deliverable-path extraction and worker log format as parallel leaves. #142 is already delivered, not a third live case.

**Fork C05-Q1:** Is a checkpoint deliverable list free-form prose or a machine-readable declaration? Recommend structured declared paths where the existing handoff can carry them. This removes prose punctuation from correctness, but must preserve the checkpoint's user-facing description. A broader Markdown parser keeps existing authored lists but invites ambiguous bullets and future punctuation regressions. Do not treat every explanatory bullet as a deliverable.

#136 needs no policy fork: make the worker's explicit template satisfy the existing Summary/Coverage/route contract through the existing shared mechanism. **Practitioner question:** Can an honest partial run record residue without claiming complete delivery? **Lifetime traps:** Preserve blank/unresolved obligation refusal. Do not fix log refusal by weakening coverage validation or inventing success text. State existence and file existence are not proof of fulfilled content.

### C06 — `placeholder-scope`

Seed: #131. Lock: L08.

**Fork C06-Q1:** Distinguish structural placeholder tokens from ordinary customer language, or exempt explicitly identified runtime-state records? These solve different cases. Recommend both narrowly if both use cases are accepted: semantic content checks at content boundaries, and precise runtime-record ownership. Blanket `.spec` exemption abandons the delivered boundary. A globally forbidden phrase continues rejecting valid quoted copy.

**Practitioner question:** What unfinished content does “coming soon” denote in this actual artifact, and which state field is executable workflow data rather than customer content? **Lifetime traps:** A path prefix cannot prove a file contains only control data. Quote handling must not become an escape for actual unfinished content. Preserve the existing derived-schema exemption and fail meaningfully for a genuine placeholder. The report's permanent advancement deadlock needs a hook-path reproduction before becoming a criterion.

### C07 — `state-field-rewrite`

Seed: #134. Lock: L02. **No material policy fork.** Updating or clearing one scalar must not consume the next line/key. Use the existing state-writing pattern and keep this a point repair.

**Practitioner question:** Does clearing `active_skill` preserve every other field byte/value and leave valid state? **Lifetime traps:** Test empty and nonempty values with adjacent timestamp/binding keys, including end of file. Do not use this repair to redesign the state format, relax phase closure, or add a separate state store. The inline probe already establishes the defect.

### C08 — `batch-progress`

Seeds: #135, #158. Separate parser parity from review-outcome progression, with one manifest authority. Lock: L02 where batch outcomes enter closure.

**Fork C08-Q1:** Should completion be inferred from output existence or recorded as a durable outcome for each unit? Recommend durable outcomes for review-only work because it produces no primary output whose presence establishes success. Keep output-existence skipping only where the producer's current contract permits it. A round-one-only review rule loses failed-review retries. Re-emitting every review-only unit prevents termination.

#135 needs no operator choice: consume the actual emitted manifest structure with the existing parsing convention. **Practitioner question:** What receipt proves that this exact artifact was reviewed successfully? **Lifetime traps:** A present file may be stale or written before failure. Review evidence must bind to artifact/inputs, survive subsequent rounds and distinguish pending, failed and complete. Fixing indentation does not settle phase-outcome authority.

### C09 — `bash-capabilities`

Seeds: #137 residual, #146, #147. All reach the same command/path classifier after the specialized browser policy. Lock: L09.

**Fork C09-Q1:** Describe narrowly sanctioned operations in the classifier, or route them through small owned operation entrypoints? Prefer whichever reuses the existing trusted operation mechanism without making general interpreters trusted. Bare blepsis is the mandated browser path and needs an explicit output capability. Lens upload reads declared deliverables; cleanup writes/deletes specific staging files. They should not share a blanket `.spec` exemption.

**Practitioner question:** Which paths does the command actually mutate, and which merely appear as inputs? **Lifetime traps:** Redirections, pipelines, shell expansion and subprocess arguments can alter the write set. Allow sed/paste only for read semantics, not sed-in-place. Passing the already-allowed grep pipeline is not a reason to weaken it. Arbitrary Python, `node -e`, `bun run` and `rm` must not acquire general trust. Preserve browser-engine enforcement and retired-entrypoint refusal. A clearer refusal can name the actual classifier independently of the adapter label.

### C10 — `shape-discovery`

Seed: #138. Lock: L04. This is a scoped delivery/ownership change, not proof that the original sequential sampling policy was broken.

**Fork C10-Q1:** Keep the delivered inline census, or dispatch its exact all-CUSTOM/first-per-stem sample set through batch shape extraction? Recommend batching only if the operator wants that change. Parallel discovery needs explicit unit specs, allowed read paths and one deterministic merge owner. It can reduce the parent workload but invites divergent shape IDs and duplicate component definitions if each worker finalizes the shared map.

**Practitioner question:** Which sampled pages represent each family, and who owns cross-page deduplication? **Lifetime traps:** Do not change sample breadth while changing execution ownership. Fixing a missing `batch.reads` declaration alone does not move the census out of the parent. Existing component-library authority remains a single writer.

### C11 — `composition-authority`

Seeds: #139, #157. Merge into one authority model decision, with independent multi-source and props-only scenarios. Lock: L05.

**Fork C11-Q1:** Keep exactly one writer source per section, or represent a section as an explicit authority union: writer source(s), props-only, or another already-supported data branch? Recommend an explicit authority model if approved mockups legitimately combine sections or supply complete visual content through props. A separate `merged_sources` annotation beside mandatory `content_source` creates two truths and can retain the old orphan/N:1 failure. Keep the current model and compositions must be split to match writer sections, which may violate approved structure.

**Practitioner question:** For every rendered heading/body/list, which specific source owns it, and where does each source's content appear? **Lifetime traps:** Preserve full writer coverage without requiring a fake source for a props-only section. Empty schema required-field lists do not prove props are sufficient. Ordering, repeated consumption and stable derived-key identity must be explicit, or N:1 slicing can silently duplicate/drop copy. This must settle before adapting extraction and coverage consumers.

### C12 — `surface-authority`

Seeds: #141, #171. Same background/contrast authority, separate conditional-route and brand-band proof cases. Lock: L05.

**Fork C12-Q1:** Are surfaces fixed approved design values, or generated alternation after conditional sections render? Recommend explicit semantic surfaces resolved from design tokens, with contrast/carrier validation. Runtime alternation can maintain adjacency but changes approved branded bands and can reverse text contrast. Fixed alternation tokens cannot represent every approved design or satisfy both A-B-C and A-C adjacency when all three pairwise differences are required with only two colors.

**Practitioner question:** Is the rule trying to preserve hierarchy, color contrast, or mandatory alternating stripes? Those are different outcomes. **Lifetime traps:** Do not skip parity validation without replacing its intended visual guarantee. Carrier existence must be observed on the actual rendered section, not accepted because a token name occurs in template source. Named brand surfaces need their corresponding text/contrast semantics. Conditional omission cannot create an impossible static constraint.

### C13 — `cta-placement`

Seed: #140. Lock: L05. Do not merge this policy into background or authority merely because the same validator is edited.

**Fork C13-Q1:** Keep “CTA is the last nonconditional section,” or require the approved CTA to exist and remain usable without mandating final position? Recommend the latter only if mockup approval is authoritative for section order. It admits terminal contact/proof/FAQ but requires a concrete discoverability outcome. Keeping terminal CTA simplifies a global conversion convention while rejecting those approved structures.

**Practitioner question:** Which actionable conversion path must remain available at the end of this page? **Lifetime traps:** A metadata flag or arbitrary exempted component can hide a missing CTA. Route-specific approval must not silently suppress global rules on every future page. This is an operator policy reopening, not a mechanical validator repair.

### C14 — `extraction-contract`

Seeds: #153, #154, #155, #156, #163, #165. Several independently checkable leaves share the actual composition/writer-to-rendered-data boundary: family membership; declared worker reads; unit/heading/shape projection; hero identity and fields. Merge #154/#165 projection cases and #155/#163 hero-field cases. Locks: L06, L07; C11 changes the authority they consume.

**Fork C14-Q1:** Is composition family membership authoritative, or may writer `page_type` override it? Recommend composition `pages[]` as already declared, with writer type used as input metadata rather than a competing membership selector. Keep the current selector and a composition family can extract the wrong population.

**Fork C14-Q2:** Are role-required fields guaranteed by producers, or may schema requirements be relaxed when an approved design omits them? Recommend repairing producer/projection parity for the locked mandatory fields unless the operator explicitly reopens L06. Optionalizing eyebrow/CTA changes delivered policy. Inventing boilerplate to satisfy them creates unwanted customer content. Define a hero's semantic identity independently of whether its key happens to start `hero--` or its route was mislabeled as service.

**Practitioner questions:** Is a role the same thing as a content shape? Where are the section H2, bullets/cards, H1 and CTA links preserved in the resulting data? What exact declared paths supply composition and meta lookup in a restricted worker? **Lifetime traps:** Preserve headings when there is no lead paragraph. Exclude metadata/comment directives at the parsing boundary. Do not flatten card/list roles into prose or treat the H1 as a subheadline. The real producer-to-extractor-to-consumer fixture is stronger than hand-constructed downstream JSON. Use the established declared-read mechanism, not worker permission to explore arbitrary files.

### C15 — `analytics-inputs`

Seed: #148. Keep distinct from early analytics installation, which is delivered (#168).

**Fork C15-Q1:** Collect consent/operator decisions at the existing checkpoint and pass a complete requirement object, or authorize question interaction inside this analytics skill? Recommend checkpoint-bound explicit inputs if the workflow is intended to be unattended between checkpoints. It creates a clear input boundary. Allowing a question tool in the skill is smaller locally but can block a background/forked route and violates the current allowed-tools contract until corrected.

**Practitioner question:** Does an externally supplied requirements object contain goals as well as consent, and who fills missing derivable goals? **Lifetime traps:** Supplied consent must not suppress conversion-goal derivation. Derivable goals are not operator questions. Missing choices must be exposed rather than defaulted silently, and answers must persist for later config/apply routes.

### C16 — `click-targets`

Seed: #149. Separate mapping semantics from consent input.

**Fork C16-Q1:** Explicitly distinguish link-click and element-click goals, or infer trigger type from selectors? Recommend explicit target kind using the existing supported link-click branch. It avoids fragile selector heuristics. Inferring from `a...` misses class/data selectors and future markup changes. Expanding selectors to descendants can work locally but may double-count or change unrelated all-element events.

**Practitioner question:** Does clicking the icon/text child of the intended CTA emit exactly one event? **Lifetime traps:** Preserve button/custom goal behavior, navigation timing and existing conversion semantics. Actual GTM behavior requires a representative runtime proof before claiming the event is fixed. No Google provisioning operation is implied by this mapping review.

### C17 — `docs-identity`

Seed: #150. Lesson at `learnings/LESSONS.md:69` already distinguishes version suffix from valid library identity.

**Fork C17-Q1:** Pin known package-to-provider IDs, or resolve dynamically with an identity check before considering version? Recommend identity validation first, with pins only for identities the producer can actually maintain. Blind first-result/version-suffix selection permits entirely different libraries. Pins avoid that ambiguity but become another versioned inventory that must reject stale/missing IDs clearly.

**Practitioner question:** Is the selected result documentation for the exact installed package/repository, and does its evidence version match the requested version? **Lifetime traps:** Search rank is not authority. A successful fetch from a wrong source must not count as documentation evidence. Report rejected candidates/selection context, and do not silently fall back to the first result. Real Context7 resolution is needed before handoff to prove provider selection; it was not performed in this read-only territory pass.

### C18 — `media-delivery`

Seeds: #151, #161, #162, #174's rendered-video branch. Parallel leaves: nonempty image payload; staging/URL ownership; rendered-media verification. C03 owns the preview/publish bundle, not Astro's public asset authority.

**Fork C18-Q1:** Copy only composition-referenced assets into one canonical public location, or keep a full media-tree mirror plus component-selected copies? Recommend one reference-driven location when the source manifest provides complete references. It avoids unused originals and conflicting URLs. Full mirroring is simpler for arbitrary paths but retains unused large files and makes later optimization ineffective if both originals and optimized copies ship. Do not delete source media.

**Fork C18-Q2:** Treat video as a supported typed media slot through staging/rendering/coverage, or reject it explicitly before build? Support requires source/poster semantics and actual playback evidence. Ignoring video files during preparation while later requiring them would hide missing artifacts. Keeping image-only slots avoids false video coverage but cannot preserve a video-bearing approved design.

**Practitioner question:** Which exact bytes/URL fulfill each declared visual slot, including a singular `image` object and video poster/source? **Lifetime traps:** Singular/plural branches must enforce the same concrete asset requirement. One source should not generate two public URLs accidentally. Rendered `img` coverage cannot prove a video exists, nor can a file extension prove a loaded visual. Preserve safe path handling and source asset ownership.

### C19 — `repair-owners`

Seed: #164. Existing foundation verification mixes extraction and component implementation failures.

**Fork C19-Q1:** Split foundation gates by artifact owner, or emit typed repairs that dispatch to the correct existing worker? Recommend whichever fits the existing blueprint repair mechanism with one explicit owner per failure. Split gates make routing obvious but add distinct gate jobs. Typed repairs retain one verification phase but require enforced target/worker association. Sending all failures to extraction cannot repair component code; declaring all component failures unmappable rejects recoverable defects.

**Practitioner question:** Can the designated repair worker legally read and write the actual failing artifact? **Lifetime traps:** A sibling `repairs.json` without gate/run binding can carry stale or foreign repairs. Scope repair filenames/records to the producing gate and exact failing artifact. Repairing one owner must not re-run unrelated setup or rewrite correct extracted data. This is routing ownership, not permission to let every worker edit every artifact.

### C20 — `verifier-boundaries`

Seeds: #166, #170, #174's dist-input branch. These are parallel leaves, not one sequential implementation: producer schema format; canonical route projection; transport detection; visible-copy detection; dist handoff resolution. They share the destination because each makes a verifier consume the real pipeline boundary. Lesson `learnings/LESSONS.md:101,104` already identifies route projection divergence and the need for actual upstream artifacts.

**Fork C20-Q1:** Standardize schema recommendations on one existing producer shape and parse it explicitly, or change the producer to machine JSON? Recommend consuming the declared Markdown artifact unless the operator chooses a producer migration. Parsing every arbitrary prose fence invites ambiguity; producing JSON changes all consumers. JSON fixtures alone currently bypass the real mismatch.

**Fork C20-Q2:** Which handoff key is the canonical dist root? Pick the existing authoritative binding and make producers/consumers agree, rather than silently trying several unrelated directories. This is an interface decision, not a request for fallback behavior.

The route projection and scanner defects need no policy debate: use the actual canonical route convention; distinguish active loader/transport nodes from text, and visible copy from script/style/comment bodies. **Practitioner question:** Does the verifier pass the actual producer artifact and fail a minimally broken counterpart? **Lifetime traps:** Do not weaken consent/CSP checks into mere hostname presence or remove visible-copy validation globally. Nested `index.html` is a route, not `/index`. A wrong output directory can yield deceptively empty scans. The TMPDIR host failure remains separate and unverified.

### C21 — `form-status-archetypes`

Seed: #167. Keep form-lead semantics from existing assembly work, not just the status page's appearance.

**Fork C21-Q1:** Make the kit an archetype adapted to each project's layout/language, or impose a stable layout interface that projects must implement? Recommend an archetype preserving the existing lead/thank-you behavior while binding project layout props, language and main landmark. It supports custom approved layouts but needs a meaningful integration fixture. A fixed layout adapter gives a stable API but can create a second chrome/main structure and suppress required custom props.

**Practitioner question:** Does the thank-you page both match this site's layout and retain transport detection/lead deduplication behavior? **Lifetime traps:** Hardcoded English and `main-content` can fail localization/skip links. Byte copying does not prove component API compatibility. Rebuilding the page must not drop the form success signal, server error handling or lead guard. Deferred analytics injection cannot be detected solely by a static script-tag presence check (`learnings/LESSONS.md:70`).

### C22 — `split-phase-gates`

Seed: #172. Lock: L03. #160/#168 are proof that the split exists, not live missing-route leaves.

**Fork C22-Q1:** Register gates against each concrete split phase, or use an existing route/artifact-based applicability mechanism? Recommend exact split-phase ownership where the existing registry already requires phases. Wildcarding every development gate would run irrelevant checks before their inputs exist. A route/artifact model can survive phase renames but changes the selection contract and needs an explicit authority.

**Practitioner question:** At what phase is each gate's required artifact guaranteed to exist, and which phase cannot complete until it passes? **Lifetime traps:** Do not duplicate all 16 checks onto every split phase. Preserve required check content and evidence freshness. Manual prose checks are not proof the automatic hook registration runs. A small selection test must show a gate is selected in its owner phase and excluded before its inputs exist.

### C23 — `repo-path-parity`

Seed: #173. **No material policy fork** if the documented leading slash means repository-root-relative, as the report and existing contracts use it. Normalize that notation consistently for parity/containment.

**Practitioner question:** Do relative and repository-root-slash forms name the same output under the declared deliverable directory? **Lifetime traps:** Keep actual absolute filesystem paths distinct from repo-relative notation. Preserve traversal and outside-root refusal. Do not fix matching by arbitrary suffix comparison or normalize away escape attempts. Test both notations and one genuinely outside destination; no wholesale handoff-schema redesign is needed.

### C24 — `csp-authority`

Seed: #175. Lock: L11. Existing analytics-as-single-owner/deploy-copy decision must be reopened explicitly if its scope changes.

**Fork C24-Q1:** Keep one owner but make its CSP input include all resolved runtime integrations, or move final CSP assembly to deployment using typed integration contributions? Recommend a single authoritative assembly point. Expanding the existing owner is smaller but requires form/media transport configuration to be known there. Moving ownership later has the real deployed targets but can create competing static SEO expectations and two divergent policies if analytics still emits final headers.

**Practitioner question:** Which script/connect/frame/image origins are required by the configured form transport and actually rendered page, including disabled integrations? **Lifetime traps:** Do not append every possible vendor or permit broad origins to make one test pass. Inline-script policy and disabled analytics/Lens features must remain consistent. The emitted header and audit must consume the same resolved policy. Real deployed-form/Turnstile or other provider operations need exact origin/identity proof before handoff; no external operation was run here.

### C25 — `legacy-adoption`

Seed: #132. Lock: L09. Provisional transition-policy destination, not an authorized purge.

**Fork C25-Q1:** Keep markerless old-only files unowned and give the operator an explicit migration/removal step, or adopt a narrowly proven retired framework file set so the updater owns retirement? Recommend the explicit operator step under the current ownership lock unless adoption is chosen. It preserves consumer-owned copies but leaves the verifier red until the step is done. Adoption can automate cleanup but risks deleting consumer modifications and requires provenance/ownership criteria, not a directory-wide purge.

**Practitioner question:** Can the updater prove this exact consumer file was framework-managed and unchanged? **Lifetime traps:** Matching an obsolete path/string is not proof of ownership. Documentation and executable remnant scans must cover the intended surfaces consistently. Do not silently stop reporting forbidden relay usage. A real markerless consumer fixture is needed to establish the report's failure and migration result before handoff.

### C26 — `content-batch-lanes`

Seed: #144. **No material policy fork** for the explicitly produced assignment/candidate paths: declare their owned write lanes using the existing mechanism. The offer-scoped manifest path needs the same concrete producer/path check; do not infer a blanket lane from normal project-side manifests.

**Practitioner question:** Are both candidate and final content assignment paths writable only for the designated prep producer? **Lifetime traps:** A broad `.spec/context/development/project/*` lane can admit unrelated writes. Include the real producer's candidate/final pair and exact manifest mode, retain unrelated refusal, and do not move files merely to evade the gate. Path permission does not establish successful batch synchronization.

### C27 — `hook-test-budget`

Seed: #133. Provisional measurement destination. No reproduced host failure, so do not mark a delivered bug fix solely from the reported timing.

**Fork C27-Q1:** Measure the isolated test on the reported consumer environment first, then choose an explicit appropriate suite/test budget or separate independently meaningful cases. Splitting cases can give failures clearer ownership but must not drop setup/reachability coverage. Raising an unlimited budget can conceal a hung subprocess. Keep assertions and subprocess failure context.

**Practitioner question:** How much time is process startup versus useful hook work, and does the test finish on repeated runs under the actual default isolated command? **Lifetime traps:** A deterministic functional test should not become a hardware speed assertion. Avoid duplicating expensive setup solely for format. A bounded budget must still reveal hangs, and the required merge suite remains required. This is unrelated to `capture-hang`'s browser capture ownership/runtime problem.

## 4. Actual dependencies

These are contract/data dependencies, not edit ordering caused by shared files.

| Dependency | Why it exists | What can still proceed independently |
|---|---|---|
| D01 C01 selected-obligation decision → C02 abandoned-variant closure integration | Closure cannot know which sibling obligations were intentionally retired until selection's authority is defined. | C02 subset-retry/#159 mechanics and C07 state repair do not require early selection. C01 final-file pairing can be fixed independently if it preserves current three-way policy. |
| D02 C11 authority model → C14 multi-source/props projection and matching composition coverage adaptations | Extraction must consume the selected authority shape and derive stable keys/coverage from it. | Family membership, H1/H2 preservation, existing-shape projection and declared worker reads can preserve today's single-source model and ship separately. |
| D03 C08 durable review outcomes → C02 review-only unit closure | Effective unit closure needs a durable review outcome rather than a file or round number. | The manifest indentation fix and ordinary failed-output retry rules are independent. No need to delay all C02 work. |
| D04 C03 media support/bundle contract ↔ C18 video staging/render verification, only for an end-to-end video promise | A supported video design must survive producer, upload, build and rendered proof. Set the common typed-media contract first; separate implementations can then run in parallel. | Image payload validation, root-portability repair and unused-original copy ownership do not require video support. This is not a reason to order all media work sequentially. |
| D05 C09 declared operation capability → live workflow proofs for C03 hosted upload and rendered review paths | The sanctioned commands currently fail before executing with `.spec` deliverable paths. A complete workflow proof through those hooks needs the capability resolved. | Bundle/MIME fixtures and parser/verifier work can be implemented/tested without that live proof. C09 itself does not depend on redesigning mockup count. |
| D06 C15 complete analytics/operator inputs → C24 policy resolution, if analytics remains final CSP owner | That owner needs the resolved enabled features and integration destinations to emit the right policy. | Static copy mismatch investigation and gate registration can proceed. Choosing deploy-side ownership may remove this particular dependency and replace it with explicit contribution inputs. |

There is no inherent dependency between C12 surface policy and C13 CTA placement, despite their shared composition validator. C19 repair routing and C22 gate applicability are independently checkable: routing answers who repairs a reported failure; applicability answers when it is checked. C20's schema, sitemap, scanner and dist-input leaves are parallel. C07, C23 and C26 can be point repairs without waiting for territory-wide decisions. The four delivered-duplicate seeds do not create blockers.

A1: Resolve C01/C02 and C11 first because their answers reshape the most dependent work. A2: Dispatch policy-preserving point repairs separately once their scopes are recorded. A3: Keep C25/C27 and #169 as evidence/decision holds rather than filling gaps with assumed behavior. These are recommendations for slot A, not actions taken by slot B.

## 5. Off-route branches and reasons

| Reference | Seed/branch | Reason and next useful evidence |
|---|---|---|
| X01 | #142 | Delivered route/log correction in `fork-context-size/route-required`; current route is consistent. Do not open a duplicate. |
| X02 | #143 | Delivered guarded no-offer branch in `fork-context-size/component-build-split`; required-offer claim no longer matches HEAD. If a clean handoff lacks workspace, file that specific binding failure with its handoff. |
| X03 | #160 | Delivered explicit component-build route/owner split. Do not restore whole-skill execution or duplicate the split. |
| X04 | #168 | Delivered apply-config install during page-assembly prep. Missing-install claim requires a current dispatched handoff/log, not a new earlier phase. |
| X05 | #169 | Current worker already injects the emission owner. Replay the same-HEAD assembly handoff with schema binding and inspect emitted HTML before charting a new missing-owner/emitter feature. If context injection drops the bound input, file that exact transport failure. |
| X06 | #132 automatic purge | Old-only markerless remnants are deliberately unowned. Keep the conditional failure under C25, but no purge leaf without an explicit ownership/migration decision and consumer fixture. |
| X07 | #133 timing assertion | No local timing failure measured. Keep its structural risk under C27, and reproduce the actual isolated command before claiming a defect/fix. Do not weaken the required hook suite. |
| X08 | #137 old connector-entrypoint restoration | Bare blepsis cutover supersedes the original old-script claim. Route only the proven classifier refusal under C09. |
| X09 | #147 grep pipeline and arbitrary interpreter exemption | The exact grep/shared read pipeline already passes. General Python/node interpreter permission is wider than a read-only-command repair and cannot be inferred from the report. The sed/paste failure remains in C09. |
| X10 | #174 empty-TMPDIR host branch | Host environment failure not reproduced here. Record the actual environment and failing temp-directory call separately if it recurs; it is not the same mechanism as dist input or video coverage. |
| X11 | #129 “mockup contract already permits MP4” | False for framework HEAD. Keep the real Lens rejection as the video-support decision; do not present it as simple parity with an already-declared framework feature. |
| X12 | #131 permanent workflow deadlock | The placeholder false positive is proven, but direct advancement scripts are not the same Write/Edit path. Require the exact state-write/advance transcript before asserting the stronger terminal blockage. |

No entire seed is discarded merely because it overlaps delivered policy. #123/#124/#125/#128/#138/#140/#141/#152/#155/#171/#175 still describe current constraints or contract gaps, but their proposed remedies need the named locks reopened where applicable. Consumer workarounds are evidence of a use case, not automatically the right framework interface.

## 6. Evidence limits and minimal verification carried forward

P01: An inline state regex probe showed an empty `active_skill` consuming the following `phase_entered_at` key. P02: Handoff parity matched a relative repo output and rejected its leading-slash equivalent. P03: Classifier probes rejected bare blepsis output under deliverables, Lens upload from deliverables, and sed/paste against deliverables; the grep/sort/uniq/head shared-data pipeline passed. P04: Placeholder probes enforced checks on runtime state and rejected legitimate quoted “Coming Soon” copy. P05: Valid application/json embedded alongside motion produced a JavaScript parse error. P06: A script-only architecture-scan input was counted as visible copy.

These probes ran in process without writing repository files. They prove their narrow mechanisms, not the complete Stopsol runtime. No full hook suite, provider upload, GTM event run, published form call, browser render, or consumer build was executed. The map does not claim those outcomes. `learnings/LESSONS.md:63,104,113,149,157` supports keeping same-HEAD failure proof, real upstream pipeline fixtures, durable evidence ownership, semantic validation and field-parity trace distinct.

For handoff, use real pipeline fixtures where contracts cross boundaries: emitted composition → extraction → rendered page; emitted schema Markdown → verifier; actual batch manifest → sync/create → closure. Preserve failure counterparts that show real broken function, rather than exact-word tests of agent prose. External Lens, Context7, GTM and deployed-form claims need slot A's later proof work with the chosen destination and authorized identity. This opening map supplies no external-operation authorization or substitute proof.

Slot B's opening map is complete. Slot A owns synthesis, operator rounds, any lifecycle refresh, duplicate disposition and chart/leaf writes. This file is the only output written by slot B.
