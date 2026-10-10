# Review B: hero-role-fields

Date: 2026-10-08. Phase: check.review. Verdict: **fix**.
Base: 1d0f1c422d82de316c2ecaaf64b7ed20d33ce416. Reviewed head: 03911b21e957774512ad108aeedd2db2c6c232a1.

Initial blind review. Debate is disabled, so no positions-B/rebuttal-B artifacts exist. No peer review was read. No code or commits changed during this review.

## Verification

Read brief, design, plan (including implementation notes), implementation report, ponytail guidance, changed behavior documentation, live extractor and composer caller contracts. No AREA.md changed. No approved-design files changed. Documentation changes describe changed behavior, but the bound-value and missing-writer claims are not implemented completely (F1/F2).

Implementation report's head a4fea6a2 is followed only by 03911b21's trailer-only commit. Reused its recorded passing checks evidence for unchanged code: parity, contracts, selftest (2620 pass), scan/typecheck and the other listed fast gates. No requirement to repeat those checks was introduced by that final commit.

Review reruns (specific missing-evidence/contract concerns):
- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`, exit 0.
- `bun run test:hero-check`: 6 pass, exit 0.
- `bun run test:section-content-purity`: 14 pass, exit 0.
- `bun run test:canonical-section-coherence`: all fixtures plus 2 aggregation tests pass, exit 0.
- `bun test --isolate ./.claude/hooks/tests/family-membership-spine.test.ts`: 21 pass, 122 assertions, exit 0.
- `bun run test:e2e:hero-small-h1`: 3 pass, exit 0. Traces regenerated at `.claude/skills/dev-build-astro/test/hero-small-h1/.e2e-evidence/*/trace.zip`. These traces prove the HTML harness, not an Astro build (F3).

Representative extraction probe: invoked the real `extract-template-family.ts` CLI with the recorded writer manifest, recorded plumbing-repair writer file and the recorded template's hero section, members `["plumbing-repair"]`, temporary output. Exit 0. Result: `heading="Plumbing Repair"`, `subheadline="# Plumbing Repair"`, and `body` contains hook, value proposition and CTA together. This is existing extractor behavior, not claimed as a newly introduced parser regression. It demonstrates why checking only tag interpolation is insufficient to prove C4's new mapping outcome. Temporary fixtures were removed.

## Fixes

### F1: Required writer hero values are not checked and composition props still fill them

Locations: `design-create-compositions/scripts/lib/hero-check.js:79-94`, spine stage 8 at `family-membership-spine.test.ts:319-378`, `dev-build-astro/scripts/extract-template-family.ts:494-495`, and `dev-build-astro/subroutines/phases/content-extraction.md:204-213` (all under `.claude/skills/` except the spine).

Source and trace: the real recorded service composition binds shown `heading` and `body` to writer source `hero`. Ran `checkHeroSection` against that binding and the committed SectionHeroSmallH1 stub, first with recorded plumbing-repair hero text, then with the same source reduced to `# Plumbing Repair`. Both return `[]`. No writer hook or supporting text exists in the second input. The checker merely recognizes a shown prop named body and checks its tag. It does not resolve or require a paragraph. The supposed mutated-missing test removes H1 from `shown` instead of removing writer copy, and stage 8 never invokes purity or blank-shown checks.

Also ran the real extraction CLI with the recorded member/manifest, a writer hero containing only its H1, shown heading/subheadline/body refs, and composition props containing a hook and supporting text. Exit 0, logs `COMPOSITION_OVERRIDE: Section hero on plumbing-repair - 2 prop overrides, 0 image slots preserved.` The written JSON has `blocks: []`, `subheadline: "A pipe lets go at 6 a.m."`, `body: "Same-day licensed plumbers."`. Thus the live merge fills missing writer-bound values. The unchanged extraction instructions explicitly direct overwriting every prop and checking required fields only afterward, contradicting the new writer/schema contract.

Consequence today: a shown hero with absent writer lines passes the new stage and can be emitted with substitute props. The stage's passing replay also establishes no hook/value/CTA mapping. Violates brief C4, plan D1/D3 and U6's mutated-missing proof. This is an explicitly named done-outcome, not a request for extra coverage. Implement the writer-value rule at the real boundary, make the affected extraction instructions agree, and prove the mapping and named missing values using recorded writer sources. Missing required lines must fail even when props contain replacement text.

### F2: Purity still selects prop names rather than the H1 binding

Location: `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js:220-235,270-278`.

Source and trace: the component/binding vocabulary explicitly supports custom `title`/`tagline` through fragment refs (new pass-custom-names-fragment fixture and SectionHeroCustomNames.astro). `validateSectionContentPurity` reads only binding.shown, ignores binding.props refs, and selects heading/headingLine1/headingLine2/eyebrow by name. Calling it with that supported binding, `title="Commercial Cleaning — Office Cleaning"`, `category="Commercial Cleaning"` returns no violations.

The opposite scenario also fails: a pure H1 carried by `eyebrow` bound to `hero#plumbing-repair`, plus a shown persuasive `heading` bound to `hero#paragraph-1`, with `eyebrow="Plumbing Repair"` and `heading="Plumbing Repair — Book a same-day visit"`, yields `HERO_H1_EYEBROW_DUPLICATION:plumbing-repair/hero:heading`. That heading is display copy, not the bound H1.

Consequence today: valid small-H1 designs can HALT on display copy, while an impure custom-named H1 escapes validation. Violates brief C3 and plan D2/U4, which explicitly require resolving the H1 through refs and removing prop-name selection. Existing pass fixtures give eyebrow and heading identical values or hide heading, so neither catches these required outcomes. Resolve the H1 carrier from the binding and check only its value.

### F3: Browser proof does not build an Astro fixture

Location: `.claude/skills/dev-build-astro/test/hero-small-h1/e2e.spec.ts:26-34,58-98`.

Source and trace: the C1/C2/C7 browser proof command passes, but renderStub strips Astro frontmatter, replaces braces by string operations, adds test-owned CSS and calls page.setContent. There is no Astro project or build in the fixture directory. The regular-hero case is a hand-written HTML string, with no existing approved component or build input.

Consequence today: the passing proof bypasses Astro compilation, prop wiring and generated-page rendering, and cannot establish the required built-page behavior or unchanged existing-design build. This is material missing proof against brief C1/C2/C7, design standing requirement for a built fixture page, and plan D8/U7. Add and build the minimal actual Astro fixture and run these assertions on its served output, including the regular-hero case. Keep trace output.

### F4: Template approved-design evidence is not delivered to batch workers

Locations: `.claude/skills/design-create-compositions/subroutines/build/template-composition.md:31,61,121`; caller `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md:176-191`; batch contract `.claude/skills/design-compose-batch/SKILL.md:22,59-65`.

Source and trace: template subroutine now asks for work.items[].design_evidence_path and `_component-library.html`. The real planner's template manifest fields still carry only component_map_path/tokens_path/wireframe_path/mockup_path, with mockup_path always null. The real re-recorded composer handoff likewise has no design_evidence_path or component-library HTML path. Batch create reads omit design_evidence_path, and the worker is explicitly forbidden to read files not named in work.items. `rg -n design_evidence_path .claude/skills/design-create-compositions .claude/skills/design-compose-batch .claude/workflow` finds it only in the edited template subroutine.

Consequence today: an ordinary template composition run cannot read the approved rendered component and design evidence needed to select shown props and carry approved literals. A new optional input in a nested subroutine does not supply that evidence through its caller. Violates brief C6 and plan U2's template-worker evidence requirement. Wire the approved evidence into the planner/dispatch/read contract and re-record/prove a case that actually consumes it. The current custom recording has mockup_path null, so it also does not prove custom eyebrow/CTA literal extraction.

## Nits and operator actions

None retained. No required credentials or operator-only actions. No reusable Nit to record. No failing check required a base-worktree comparison.

## Test-Change trailers

Reviewed against `akrogon/src/test-files.ts`. Existing expectations in the spine are preserved, stage 8's labelled stand-in is replaced by owned behavior tests as C8 requests. Writer/composer/planner recordings have live launch metadata, trusted consumer, skip_permissions false and tier checks; changed instruction evidence justifies re-recording. Shape-inline trace rerun cites the canonical-section skill-tree change and repairs its pinned receipt. The directory-level trailers in earlier commits are supplemented by exact-file trailers in 03911b21. The cited sources justify replacing those recordings, but their correctness claims remain subject to F1/F4. No unsupported deletion of a past regression test found.

Full trailers from 1d0f1c422d82de316c2ecaaf64b7ed20d33ce416..03911b21e957774512ad108aeedd2db2c6c232a1 follow:

```text
Test-Change: .claude/hooks/tests/family-membership-spine.test.ts added stage 8 hero tests; no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/design-compose-batch/artifacts/compositions/custom/about.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/design-compose-batch/artifacts/compositions/templates/service.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/design-compose-batch/artifacts/logs/2026-10-07-spine-compositions-r1-b1.md re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/design-compose-batch/artifacts/manifest.yaml re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/design-compose-batch/dispatch-1/handoff.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/design-compose-batch/dispatch-1/posttool-toolu_014CgrCk8sXTAUJ5omyLAZdR.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/design-compose-batch/dispatch-1/pretool-toolu_014CgrCk8sXTAUJ5omyLAZdR.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/design-compose-batch/dispatch-1/session.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/design-compose-batch/dispatch-1/subagentstop-adf560ec136ce4f59.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/design-compose-batch/dispatch-1/transcript.jsonl re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/design-compose-batch/meta.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/page-planner/artifacts/manifest.yaml re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/page-planner/artifacts/planner-handoff.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/page-planner/fit.txt re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/page-planner/handoffs/spine-compositions-r1-b1.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/page-planner/meta.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/page-planner/posttool-toolu_01QhkmLt6Euwn9HF41mt6Uo7.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/page-planner/pretool-toolu_01QhkmLt6Euwn9HF41mt6Uo7.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/page-planner/subagentstop-a050f70817cd133f1.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/page-planner/transcript.jsonl re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/content/core-pages/about.md re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/content/legal-pages/privacy.md re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/content/manifest.yaml re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/content/service-pages/drain-cleaning.md re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/content/service-pages/leak-detection.md re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/content/service-pages/plumbing-repair.md re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/content/service-pages/sewer-repair.md re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/content/service-pages/water-heaters.md re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/logs/write-batch/2026-10-07-spine-writing-r1-b1.md re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/logs/write-content/2026-10-07-spine-writer.md re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/unit-specs/about.yaml re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/unit-specs/_batch-assignments.yaml re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/unit-specs/drain-cleaning.yaml re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/unit-specs/internal-links.yaml re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/unit-specs/leak-detection.yaml re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/unit-specs/plumbing-repair.yaml re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/unit-specs/privacy.yaml re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/unit-specs/sewer-repair.yaml re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/unit-specs/water-heaters.yaml re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/writer-handoff.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/dispatch-1/handoff.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/dispatch-1/posttool-toolu_019vvyDMGWbpjnJTd6SXTBZD.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/dispatch-1/pretool-toolu_019vvyDMGWbpjnJTd6SXTBZD.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/dispatch-1/session.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/dispatch-1/subagentstop-a9f771e27f2036b2e.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/dispatch-1/transcript.jsonl re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/handoffs/spine-writing-r1-b1.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/meta.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/posttool-toolu_01MDi47kackL6iRZLfLB5eKt.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/pretool-toolu_01MDi47kackL6iRZLfLB5eKt.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/session.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/subagentstop-af2664d4d81d54496.json re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/sync.txt re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/transcript.jsonl re-recorded live run at 02d0880 with new writer/composer instructions; prior output predates the hero display-line rule and carries no bindings (brief C8)
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/artifacts/_section-inventory.yaml re-recorded live run at 2424f97; prior receipt skill tree predates the eyebrow-optional canonical-sections edit (brief C8 analogue)
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/artifacts/shape-manifests/about.yaml re-recorded live run at 2424f97; prior receipt skill tree predates the eyebrow-optional canonical-sections edit (brief C8 analogue)
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/artifacts/shape-manifests/homepage.yaml re-recorded live run at 2424f97; prior receipt skill tree predates the eyebrow-optional canonical-sections edit (brief C8 analogue)
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/artifacts/shape-manifests/location-a.yaml re-recorded live run at 2424f97; prior receipt skill tree predates the eyebrow-optional canonical-sections edit (brief C8 analogue)
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/artifacts/shape-manifests/product-a.yaml re-recorded live run at 2424f97; prior receipt skill tree predates the eyebrow-optional canonical-sections edit (brief C8 analogue)
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/artifacts/shape-manifests/service-a.yaml re-recorded live run at 2424f97; prior receipt skill tree predates the eyebrow-optional canonical-sections edit (brief C8 analogue)
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/child-transcript.jsonl re-recorded live run at 2424f97; prior receipt skill tree predates the eyebrow-optional canonical-sections edit (brief C8 analogue)
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/evidence.json re-recorded live run at 2424f97; prior receipt skill tree predates the eyebrow-optional canonical-sections edit (brief C8 analogue)
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/trace-receipt.json re-recorded live run at 2424f97; prior receipt skill tree predates the eyebrow-optional canonical-sections edit (brief C8 analogue)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings re-recorded at 02d0880c5 with new writer/composer instructions; prior recordings predate the hero display-line rule and carry no bindings
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace receipt and transcript re-recorded; prior receipt's skill tree predates the eyebrow-optional canonical-sections edit
```


## check.repair — 2026-10-08T18:33:24.409603+00:00

Read both initial reviews for reviewed head `03911b21e957774512ad108aeedd2db2c6c232a1`. A has no Fixes. B's F1-F4 remain open. No operator actions exist. No code changes or repair commits were made.

### Handed to A

- F1: Missing planned U4/U6 writer-value enforcement and mapping proof, plus D3's omitted composition-override exception. This requires implementing the missing rule across the source inventory, extraction merge and stage-8 replay. The existing blank-shown check does not establish writer paragraph presence when a whole-source ref can claim the H1. A owns the missing planned units and any live re-record needed after composer changes.
- F2: Source-aware H1 resolution is missing from U4. Current coverage calls supply section and extracted entry only, with no writer inventory or approved component render evidence. Correct repair needs boundary wiring to resolve which shown prop claims the actual writer H1. A must implement that planned unit. B will not substitute another prop-name heuristic or infer a heading from display text. This boundary change is too large for this repair pass.
- F3: U7's actual Astro fixture/build is missing entirely. The existing spec only evaluates string-rendered HTML. A must add the missing planned unit and run its built-page browser proof.
- F4: U2's planner/dispatch/read wiring for approved template evidence is missing. Correct completion also requires a new real writer/composer recording after the instruction changes and a live case with approved literal evidence, which is explicitly required live work assigned to A.

### Evidence and disposition

No findings were marked repaired. No tests or fixtures changed, so there are no red/green repair commits or Test-Change trailers for this pass. Initial review's passing targeted suites and failing contract scenarios remain the evidence. Full criterion proof cannot pass until A supplies the missing units above. No merge checks run. No plan/design edits, temporary files, or retained resources were created.

Requested destination: `check.fix`, not merge. B re-checks A's repair diff against the prior reviewed head `03911b21e957774512ad108aeedd2db2c6c232a1` after A completes it.


## Re-check after check.fix — 2026-10-08T19:19:21.433005+00:00

Repair base: `03911b21e957774512ad108aeedd2db2c6c232a1`. Reviewed repair head: `ab40367798b77ada66335453f1cd3f0e8d3d02c2`. Verdict: **fix**.

Reviewed only the repair diff and affected live callers against the existing F1-F4. No code changed or commits made. No AREA.md changed. No approved-design files changed. Read the repair report and changed validation/extraction/planner contracts.

### Earlier findings

- F1 partially repaired, remains blocking: ref-bound missing display values now produce named findings; extraction strips the writer H1 before paragraph projection and refuses empty writer-bound conventional display overrides. However, literal replacement copy explicitly bypasses the new writer-value check. Details below.
- F2 resolved: with component evidence, purity selects shown props at the actual H1 render site. The new CLI fixtures exercise custom title impurity and pure eyebrow H1 with persuasive heading display text. Both pass. The render scan remains the documented heuristic already present in the initial implementation. No new blocker is established merely by that limitation.
- F3 resolved: a real fixture Astro build now emits small-h1 and regular pages, and Playwright navigates to served output. Review rerun built both pages and passed semantics, contrast and zoom assertions, recording three traces. This supplies the previously missing browser/build boundary.
- F4 resolved: planner output, worker reads contract and recorder inputs now carry evidence/mockup paths. New real recording at 5fdc861696533ee51b0d5d15c8e3676db66ebb4d preserves census and records trusted consumer, skip_permissions false and effort-writing child tiers. Stage-8 manifest/transcript proof confirms evidence reads and recorded eyebrow literal plus reported CTA conflict. These targeted replay tests pass.

### F1 remaining: literal display props replace missing writer lines

Location: `.claude/skills/design-create-compositions/scripts/lib/hero-check.js:98-99`.

This is the same missing-writer outcome in F1, not an additional acceptance criterion. Brief C4 and plan D3 explicitly require missing writer hook/value lines to be named missing values and never filled from props. The repair adds `if (hasLiteral(props[prop])) continue` for display props, which exempts exactly that substitute-copy case.

Concrete trace through both real gates: sources contain only `{ id: 'hero', markdown: '# Plumbing Repair' }`. Binding has sources `['hero']`, component comp-hero, shown `['heading', 'subheadline', 'body']`, heading ref hero, and literal subheadline/body. The committed SectionHeroSmallH1.astro declares and renders all three props. With nonblank replacement strings `A burst pipe never waits for morning.` and `Same-day licensed plumbers.`, both `checkBinding(binding, buildInventory(sources), loadComponentProps(componentSource), page)` and `checkHeroSection(...)` return `[]`. No hook or value-proposition writer paragraph exists. The upstream gate therefore does not prevent the defect. Keeping the recorded binding refs instead produces hero-display-missing, confirming the exemption causes the bypass.

Consequence today: a composition with substitute literal hero copy passes required writer-value checks despite the absent writer lines. The literal shape is an ordinary composer-supported binding form. More directly, the absent-writer-with-prop-copy scenario is an outcome brief C4 explicitly names, so it blocks under the criterion rule even though this probe uses a deliberate missing-value mutation. Existing new fixtures cover missing refs, not literal replacement, and do not catch this failure.

Required repair: enforce writer hook/value presence for displayed writer-owned slots even when the composer supplies literals. Preserve approved CTA literals and non-writer visual literals such as eyebrow labels. Add the literal-replacement scenario at the real hero-check boundary and show fail-before/pass-after. No new live recording is needed for a checker-only correction.

### Verification evidence

Setup: locked `bun install --frozen-lockfile`, exit 0. Reran targeted commands because the repair changes their code/boundaries:
- `bun run test:hero-check`: 10 fixtures pass, exit 0.
- `bun run test:section-content-purity`: 16 fixtures pass, exit 0.
- `bun run test:extract-template-family`: all 25 fixtures and coverage scope case pass, exit 0.
- `bun test --isolate ./.claude/hooks/tests/family-membership-spine.test.ts`: 24 pass, 133 assertions, exit 0.
- `bun run test:e2e:hero-small-h1`: actual Astro build emits 2 pages; 3 Playwright tests pass, exit 0. Traces: `.claude/skills/dev-build-astro/test/hero-small-h1/test-results/hero/*/trace.zip`.
- Inline Node probe through shared checkBinding and checkHeroSection: both return [] for the literal replacement scenario above. Ref-bound missing writer source returns hero-display-missing.

Reused A's reported full passing parity/contracts/selftest/typecheck/scan/remaining fixture checks for the unchanged reviewed head code (ab4036779 is a trailer-only final commit). No failing command required a base-run comparison. Working tree remains clean. No operator actions, no retained Nits, no lessons artifact required.

### Repair Test-Change trailers

Listed below from prior reviewed head through reviewed repair head. Batch fixture additions are justified by F4's actual new read contract. Existing purity fixture component fields are justified by F2's component evidence boundary, e2e replacement by C1/C2's actual-build requirement, and recording replacements by F4's changed live instruction inputs. No old regression assertion was removed without such a source. Earlier initial review's trailers remain recorded above.

```text
Test-Change: .claude/hooks/tests/batch-size-fit.test.ts added design_evidence_path to the design-compose-batch fixture key list; no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/composition-spine/oversized/manifest.yaml added design_evidence_path null key to match the required batch reads contract
```


## check.repair — 2026-10-08T19:21:29.276298+00:00

Remaining Fix F1 repaired. Previous repair review head: ab40367798b77ada66335453f1cd3f0e8d3d02c2. Test commit: 1d3028a58. Fix commit: 198fe5e4f4c2cbe50b97b635dd72e719728f2f88.

The new fixture `fail-display-missing-literal-replacement` supplies only the writer H1 and substitute literal subheadline/body values. It exercises the real checkHeroSection boundary through the existing fixture verifier. Before the fix, `bun run test:hero-check` exited 1:

```text
[FAIL] fail-display-missing-literal-replacement expected [hero-display-missing,hero-display-missing] got [] []
```

Removed the literal exemption in the display-prop loop. After the fix, the same command exits 0 with all 11 fixtures passing, including the new scenario. Writer-owned display props must claim writer paragraphs. Approved CTA literals still use their existing separate exemption. An additional boundary probe with complete writer display refs plus eyebrow and CTA literals returns `[]`, confirming those allowed literals remain accepted.

No old test, fixture or recorded expectation changed. The test commit adds one new fixture, and the fix commit deletes one code line, so neither needs a Test-Change trailer. No instruction text changed and no new model recording is needed. F2-F4 remain resolved as recorded in the preceding re-check.

### Criterion and check evidence

Every printed check except selftest completed with exit 0: parity, contracts, test and test_changed. Logs under `/tmp/akrogon-1000/hero-role-fields-c3e6d0c2e408/repair-proof-5jvkfw27/` with corresponding command-name filenames. `criteria-fast.log` records passing skills:scan, sections:scan, hero-check, section-content-purity, section-required-fields, canonical-section-coherence, extract-template-family and audit-design-impeccable.

- C1/C2/C7: `bun run test:e2e:hero-small-h1` builds both actual Astro fixture pages and passes all 3 browser tests. Traces at `.claude/skills/dev-build-astro/test/hero-small-h1/test-results/hero/*/trace.zip`.
- C3: passing section-content-purity fixtures cover custom title carrier and eyebrow-H1/display-heading cases.
- C4: passing hero-check and extract-template-family fixtures cover the remaining F1 literal scenario and missing writer override rejection. Spine selftest provides recorded-source replay.
- C5: passing coherence and impeccable suites; `rg -n 'eyebrow:'` over writer prep and templates finds zero matches.
- C6/C8: spine selftest includes the recorded literal/conflict, evidence-read, census and child tier cases. Recordings retain the previously reviewed live-run provenance.

No approved-design files changed, no operator actions or handoffs remain, and no Nits are retained. No merge checks run. Temporary proof logs stay under leaf TMPDIR. No temporary scripts were created.

Final selftest: exact configured selftest command exited 0, 2623 pass, 6 existing todo, 0 fail, 181 files, 113.73s. Log: `/tmp/akrogon-1000/hero-role-fields-c3e6d0c2e408/repair-selftest-_72kv3l_/selftest.log`. All printed checks and C1-C8 proof commands completed. F1-F4 resolved. Destination requested: merge.

## Solo merge attempt 7e7bc4f3-9bc1-478f-bf86-805d92867e18

Prior head: 52fc8ff3537c80954b4523f903a95cf2b719fc4c. Old base: 70cb76dfccdf6258b78049efad5abfddb28667e9. Rebase target: b89a1559d6ee6b0c34d8561d5ec2932a230d7244. Resolved head: c6beb31885af3575225f259ee08bf0fb3ab0271b. Package conflict retains main motion-probe and hero gate additions; deleted checksum files stay deleted.

```text
 1:  68f721dd1 =  1:  8ab7622ca docs(write-content): hero display-line rule, drop forced eyebrows
 2:  288b507b0 =  2:  0b1e89d5e docs(design-create-compositions): approved literals by real prop names, eyebrow optional
 3:  4b15fc159 =  3:  759d4692d feat(composition): eyebrow optional in framing gates, hero display rule in shape contract
 4:  3f233ecbe =  4:  6997b31eb feat(hero): bound-value H1 purity plus hero render-target check
 5:  2db5a25ee =  5:  4072c1492 docs(impeccable): allow the approved small-H1 hero
 6:  cda4e50df !  6:  10f4745a5 test(hero): small-H1 browser proof plus hero-check gate wiring
    @@ package.json
     @@
          "test:variant-parity": "bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test",
          "framework:verify:core": "bun run --parallel --no-exit-on-error test:render-satellite test:variant-review test:cf-workers-deploy test:audit-satellite-network framework:verify:rest-a framework:verify:rest-b",
    -     "framework:verify:rest-a": "bun run --sequential --no-exit-on-error hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring skills:scan sections:scan validators:rule-consistency validators:verify-fixtures validators:verify-mockup-coverage-fixtures validators:verify-render-coverage-fixtures validators:verify-image-slot-coverage-fixtures validators:verify-repo-paths-fixtures validators:verify-motion-vocabulary-fixtures test:motion-coverage test:mockup-prefix test:script-execution-gate test:ahrefs-env-runner test:ahrefs-client test:index-urls-runner test:content-quality test:report-coverage test:redirect-continuity test:local-business-coverage test:markdown-field-coverage test:canonical-section-coherence test:composition-rules test:section-required-fields test:section-content-purity test:canonical-data-sources test:n1-content-source test:analytics-id-gate test:gtm-import-gate test:analytics-apply-gate test:consent-jurisdiction test:schema-conformance test:sitemap-finalizer test:site-url test:sitemap-shape test:file-route test:nav-closure test:nonindexable-archetypes test:section-traceability test:extract-template-family test:page-map integrations:verify test:integrations test:audit-design-impeccable test:factory-update test:schema-version-bumps test:satellite-network-blueprint test:satellite-network-paths test:mockup-refine test:lens-connector test:token-contrast test:satellite-tokens test:font-delivery test:font-inputs test:variant-plan test:satellite-fixture-network test:satellite-vocabulary-enums test:renderer-colour test:renderer-expectations test:cast-satellite-status-report test:satellite-update-discard test:satellite-shutdown-proof test:satellite-network test:satellite-network-plan test:satellite-anatomy test:provider-discovery test:entity-identity test:satellite-content test:drip-cadence test:network-link-plan test:satellite-network-decommission test:sb-404-gate test:sb-archetype-intent test:sb-consent-lifecycle test:sb-h1-meta test:sb-markdown-leak test:sb-route-source test:sb-arch-selftests test:sb-runner-reporting",
    +     "framework:verify:rest-a": "bun run --sequential --no-exit-on-error hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring skills:scan sections:scan validators:rule-consistency validators:verify-fixtures validators:verify-mockup-coverage-fixtures validators:verify-render-coverage-fixtures validators:verify-image-slot-coverage-fixtures validators:verify-repo-paths-fixtures validators:verify-motion-vocabulary-fixtures test:motion-coverage test:motion-probe test:mockup-prefix test:script-execution-gate test:ahrefs-env-runner test:ahrefs-client test:index-urls-runner test:content-quality test:report-coverage test:redirect-continuity test:local-business-coverage test:markdown-field-coverage test:canonical-section-coherence test:composition-rules test:section-required-fields test:section-content-purity test:canonical-data-sources test:n1-content-source test:analytics-id-gate test:gtm-import-gate test:analytics-apply-gate test:consent-jurisdiction test:schema-conformance test:sitemap-finalizer test:site-url test:sitemap-shape test:file-route test:nav-closure test:nonindexable-archetypes test:section-traceability test:extract-template-family test:page-map integrations:verify test:integrations test:audit-design-impeccable test:factory-update test:schema-version-bumps test:satellite-network-blueprint test:satellite-network-paths test:mockup-refine test:lens-connector test:token-contrast test:satellite-tokens test:font-delivery test:font-inputs test:variant-plan test:satellite-fixture-network test:satellite-vocabulary-enums test:renderer-colour test:renderer-expectations test:cast-satellite-status-report test:satellite-update-discard test:satellite-shutdown-proof test:satellite-network test:satellite-network-plan test:satellite-anatomy test:provider-discovery test:entity-identity test:satellite-content test:drip-cadence test:network-link-plan test:satellite-network-decommission test:sb-404-gate test:sb-archetype-intent test:sb-consent-lifecycle test:sb-h1-meta test:sb-markdown-leak test:sb-route-source test:sb-arch-selftests test:sb-runner-reporting",
     -    "framework:verify:rest-b": "bun run --sequential --no-exit-on-error test:sb-offer-forms test:sb-offer-privacy test:sb-offer-reservation test:sb-offer-scoping test:sb-pattern-page-url test:sb-mpa-meta test:sb-pitch-selftests test:sb-bootstrap-image-slots test:emdash-kit test:e2e:emdash-kit test:mpa-navigation test:lead-trigger test:version-migration test:variant-parity test:cf-pages-deploy test:cf-workers-setup test:cf-domain-purchase test:migrate-deploy-workers:typecheck test:sb-offer-reporting test:sb-cf-domain-meta test:sb-lens-meta test:backlink-canonical-pull-fixture test:backlink-diff-fixture test:backlink-disavow-tail-build test:backlink-single-cohort-benchmark test:backlink-toxicity-spam-kits test:backlink-validation-fixtures test:backlink-promotion-smoke test:meta-content-coverage test:ecommerce-coverage test:stem-sampling test:offer-import-gate test:analytics-selftest-aggregation test:data-led-pr-campaign test:journey-diffusion test:backlink-kit-smoke test:proper-noun-consistency test:cast-draft-changelog test:offer-tracking test:verify-spec-contracts test:invariant-adherence test:csp-spine",
     +    "framework:verify:rest-b": "bun run --sequential --no-exit-on-error test:sb-offer-forms test:sb-offer-privacy test:sb-offer-reservation test:sb-offer-scoping test:sb-pattern-page-url test:sb-mpa-meta test:sb-pitch-selftests test:sb-bootstrap-image-slots test:emdash-kit test:e2e:emdash-kit test:hero-check test:e2e:hero-small-h1 test:mpa-navigation test:lead-trigger test:version-migration test:variant-parity test:cf-pages-deploy test:cf-workers-setup test:cf-domain-purchase test:migrate-deploy-workers:typecheck test:sb-offer-reporting test:sb-cf-domain-meta test:sb-lens-meta test:backlink-canonical-pull-fixture test:backlink-diff-fixture test:backlink-disavow-tail-build test:backlink-single-cohort-benchmark test:backlink-toxicity-spam-kits test:backlink-validation-fixtures test:backlink-promotion-smoke test:meta-content-coverage test:ecommerce-coverage test:stem-sampling test:offer-import-gate test:analytics-selftest-aggregation test:data-led-pr-campaign test:journey-diffusion test:backlink-kit-smoke test:proper-noun-consistency test:cast-draft-changelog test:offer-tracking test:verify-spec-contracts test:invariant-adherence test:csp-spine",
          "framework:verify": "bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun run --sequential --no-exit-on-error framework:verify:fast framework:verify:core",
 7:  0a1865b34 =  7:  ba58ab1c7 test: re-record shape-inline trace at hero-role-fields head 2424f97
 8:  a970a4efe =  8:  524f18c5d fix(hero): stubs render the recorded body display prop
 9:  187b2ca7a =  9:  1a202fcba test(spine): re-record writer/planner/composer at hero-role-fields head, add stage 8 hero checks
10:  cbeb47888 = 10:  ed4b00f61 test: cite changed test files for hero-role-fields
11:  b5354c235 = 11:  cfda00413 fix(F3): prove small-H1 hero on a real Astro build
12:  2a7c58475 = 12:  68dac9e4d fix(F1): writer-value mapping rule at design and extraction boundaries
13:  753e6cec8 = 13:  5ef8acde7 fix(F2): resolve H1 carrier through the approved component render
14:  e4bc45e19 = 14:  cc4329c00 fix(F4): wire approved evidence through planner/dispatch/reads plus live mockup
15:  a54130bbc = 15:  c8366a06b test(spine): re-record with evidence wiring, prove F1/F4 at stage 8
16:  442209921 = 16:  2d8303129 fix(F4-fallout): batch fixtures carry design_evidence_path
17:  98f0f6155 = 17:  66375b5ec test: cite check.fix batch-fixture updates
18:  cce1fbac1 = 18:  47e78c0ae test(hero): reproduce literal replacement of missing writer copy
19:  52fc8ff35 = 19:  c6beb3188 fix(hero): require writer refs for hero display copy

```

### Merge verification result: red

Tested head: c6beb31885af3575225f259ee08bf0fb3ab0271b. Rebase target: b89a1559d6ee6b0c34d8561d5ec2932a230d7244. Attempt: 7e7bc4f3-9bc1-478f-bf86-805d92867e18.

- parity: exit 0, log `/tmp/akrogon-1000/hero-role-fields-c3e6d0c2e408/merge-proof-4imoxioh/parity.log`. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity'`
- contracts: exit 0, log `/tmp/akrogon-1000/hero-role-fields-c3e6d0c2e408/merge-proof-4imoxioh/contracts.log`. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run contracts:verify'`
- test: exit 0, log `/tmp/akrogon-1000/hero-role-fields-c3e6d0c2e408/merge-proof-4imoxioh/test.log`. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'`
- test_changed: exit 0, log `/tmp/akrogon-1000/hero-role-fields-c3e6d0c2e408/merge-proof-4imoxioh/test_changed.log`. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`
- selftest: exit 0, log `/tmp/akrogon-1000/hero-role-fields-c3e6d0c2e408/merge-proof-4imoxioh/selftest.log`. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:selftest'`
- verify: exit 1, log `/tmp/akrogon-1000/hero-role-fields-c3e6d0c2e408/merge-proof-4imoxioh/verify.log`. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify'`

`framework:verify` completed with exit 1. Blocking failure is the parallel audit's cross-leaf discovery reading the Workers suite's transient source file after it disappeared:

```text
ENOENT: no such file or directory, open '.claude/skills/dev-cf-workers-deploy/test/.contracts-negative-2175078-1791501043207.ts'
at discoveredClosedSetSurfacePaths (.../test-audit-satellite-network/test/run-fixtures.ts:203:48)
at validateCrossLeafEnumInventory (.../run-fixtures.ts:189:27)
at validateSyntheticEnumDiscovery (.../run-fixtures.ts:226:20)
test:audit-satellite-network | Exited with code 1
framework:verify:core | Exited with code 1
```

Real source: framework:verify:core starts test:audit-satellite-network and test:cf-workers-deploy in parallel. The former enumerates and reads files while the latter creates/deletes its `.contracts-negative-*` fixtures. This run demonstrates the TOCTOU race in the current integration. It requires a repair before the merge command can accept a green tested head. No push or merged --check attempted. No broad rerun performed after the completed red merge check.

The verification command created one untracked Python __pycache__ file. Removed that generated file and its empty directory, preserving a clean code worktree. Requesting check.fix with the current attempt token.


## Re-check after merge-race repair — 2026-10-08T23:39:37.705745+00:00

Repair base: c6beb31885af3575225f259ee08bf0fb3ab0271b. Reviewed head: b51efde9f9779ebb8b7929a3141fecb5cd616155. Verdict: **ready**.

Reviewed only the three-file repair diff, the discovery caller and its manifest comparison, the new focused tests and the repair report. The merge failure is resolved: stat/readdir/read operations on live enumeration ignore only ENOENT for disappeared entries. Other errors propagate. Listed inventory surfaces are still read strictly by enumValuesForSurface, and discovered paths must exactly match the committed manifest before the enum checks pass. Therefore losing a required declared surface still fails coverage. No documented product behavior changed. No AREA.md changed.

The deterministic tests exercise the failed stat/read/readdir mechanisms: a dangling symlink plus surviving real file, deleted root, deleted read and deleted readdir. Accepted A's recorded primitive fail-before evidence against the actual merge ENOENT crash and its successful concurrent audit/Workers run (0/0). The focused suite catches restoring the old unguarded operations. No existing expected result was changed or deleted.

Review reruns:
- `bun test ./.claude/skills/test-audit-satellite-network/test/transient-fs.test.ts`: 4 pass, 0 fail.
- `bun run test:audit-satellite-network`: exit 0, fixture runner green and 18 tests pass, 0 fail. Full output: `$TMPDIR/hero-role-fields-race-review.log` (leaf TMPDIR).

Reused A's recorded passing concurrent pair proof, test_changed and hooks:selftest (2812 pass, 193 files) for this repair. No additional full merge-check rerun belongs to this review pass. Merge must run its configured checks on its final integrated head.

Test-Change trailer in the repair range:

```text
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts walk/read now skip files deleted mid-scan; only real source is the merge framework:verify ENOENT crash on cf-workers transient fixtures
```

The source is the recorded real parallel framework:verify failure. The change preserves existing assertions, and the two new test/helper files need no old-file trailer. No new blocking finding introduced by the repair, no Nits retained, no operator actions. F1-F4 remain resolved. Worktree clean. Requesting merge.

## Solo merge attempt 132b4f9a-348c-4552-af55-604224af13b8

Old base: b89a1559d6ee6b0c34d8561d5ec2932a230d7244. Prior reviewed head: b51efde9f9779ebb8b7929a3141fecb5cd616155. Target: 495ef81382c71efdce5e5c8152909bef77c7bf7b. Resolved head: eccd40aaffdc49e6b52f923c63746a22b72b3114.

Conflict: shape-inline-trace recorded output. Kept main recording intact while rebasing rather than merging generated evidence. Replay then failed revision-mismatch because the combined component skill tree differs. Captured a fresh real run with run-shape-inline-trace.ts at 1880d829db6836f5e186c72c555ce4ff034a36a2, trusted consumer, skipPermissions false, copied complete generated artifacts without hand edits. Focused replay now passes 9/9. Live capture log: `$TMPDIR/hero-role-fields-merge-shape.log`. Each changed existing fixture has a source-cited Test-Change trailer.

```text
 1:  8ab7622ca =  1:  db849e521 docs(write-content): hero display-line rule, drop forced eyebrows
 2:  0b1e89d5e =  2:  3c5cb6d2b docs(design-create-compositions): approved literals by real prop names, eyebrow optional
 3:  759d4692d =  3:  29db5a66c feat(composition): eyebrow optional in framing gates, hero display rule in shape contract
 4:  6997b31eb =  4:  180e68375 feat(hero): bound-value H1 purity plus hero render-target check
 5:  4072c1492 =  5:  4a8b0c2db docs(impeccable): allow the approved small-H1 hero
 6:  10f4745a5 !  6:  7e6d284c1 test(hero): small-H1 browser proof plus hero-check gate wiring
    @@ .claude/skills/dev-build-astro/test/hero-small-h1/e2e.spec.ts (new)
     
      ## package.json ##
     @@
    -     "test:e2e:satellite-update-replay": "playwright test .claude/workflow/scripts/e2e/satellite-update-replay.spec.mjs --trace=on --output=\"${SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR:?SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR is required}/e2e\"",
          "test:e2e:emdash-kit": "playwright test .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts --trace=on --output=.claude/skills/dev-build-astro/test/emdash-kit/.e2e-evidence",
    +     "test:e2e:declared-surfaces": "playwright test .claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts --trace=on --output=.claude/skills/dev-build-astro/test/declared-surfaces/.e2e-evidence",
          "test:e2e:emdash-conversion": "playwright test .claude/skills/dev-build-emdash/test/e2e.spec.ts --trace=on --output=.claude/skills/dev-build-emdash/test/.e2e-evidence",
     +    "test:e2e:hero-small-h1": "playwright test .claude/skills/dev-build-astro/test/hero-small-h1/e2e.spec.ts --trace=on --output=.claude/skills/dev-build-astro/test/hero-small-h1/.e2e-evidence",
          "test:audit-design-impeccable": "bun .claude/skills/test-audit-design-impeccable/test/run-fixtures.ts && bun test ./.claude/skills/test-audit-design-impeccable/test/",
 7:  ba58ab1c7 <  -:  --------- test: re-record shape-inline trace at hero-role-fields head 2424f97
 8:  524f18c5d =  7:  245b15e74 fix(hero): stubs render the recorded body display prop
 9:  1a202fcba =  8:  cc12d47f6 test(spine): re-record writer/planner/composer at hero-role-fields head, add stage 8 hero checks
10:  ed4b00f61 =  9:  caefb00a6 test: cite changed test files for hero-role-fields
11:  cfda00413 ! 10:  5e0251cd3 fix(F3): prove small-H1 hero on a real Astro build
    @@ .claude/skills/dev-build-astro/test/hero-small-h1/site/src/pages/small-h1.astro
     
      ## package.json ##
     @@
    -     "test:e2e:satellite-update-replay": "playwright test .claude/workflow/scripts/e2e/satellite-update-replay.spec.mjs --trace=on --output=\"${SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR:?SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR is required}/e2e\"",
          "test:e2e:emdash-kit": "playwright test .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts --trace=on --output=.claude/skills/dev-build-astro/test/emdash-kit/.e2e-evidence",
    +     "test:e2e:declared-surfaces": "playwright test .claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts --trace=on --output=.claude/skills/dev-build-astro/test/declared-surfaces/.e2e-evidence",
          "test:e2e:emdash-conversion": "playwright test .claude/skills/dev-build-emdash/test/e2e.spec.ts --trace=on --output=.claude/skills/dev-build-emdash/test/.e2e-evidence",
     -    "test:e2e:hero-small-h1": "playwright test .claude/skills/dev-build-astro/test/hero-small-h1/e2e.spec.ts --trace=on --output=.claude/skills/dev-build-astro/test/hero-small-h1/.e2e-evidence",
     +    "test:e2e:hero-small-h1": "node .claude/skills/dev-build-astro/test/hero-small-h1/run.js",
12:  68dac9e4d = 11:  51dec476f fix(F1): writer-value mapping rule at design and extraction boundaries
13:  5ef8acde7 = 12:  a171bbecc fix(F2): resolve H1 carrier through the approved component render
14:  cc4329c00 = 13:  3f70c1781 fix(F4): wire approved evidence through planner/dispatch/reads plus live mockup
15:  c8366a06b = 14:  fd5a5fc0e test(spine): re-record with evidence wiring, prove F1/F4 at stage 8
16:  2d8303129 = 15:  b8ca9f263 fix(F4-fallout): batch fixtures carry design_evidence_path
17:  66375b5ec = 16:  1ec488029 test: cite check.fix batch-fixture updates
18:  47e78c0ae = 17:  8a94e7c27 test(hero): reproduce literal replacement of missing writer copy
19:  c6beb3188 = 18:  a815cbea0 fix(hero): require writer refs for hero display copy
20:  b51efde9f = 19:  1880d829d fix(merge): tolerate transient files in satellite enum discovery
 -:  --------- > 20:  eccd40aaf test: refresh shape trace for rebased hero skill tree

```

Merge checks on target `495ef81382c71efdce5e5c8152909bef77c7bf7b`, tested head `eccd40aaffdc49e6b52f923c63746a22b72b3114`:

- Configured parity, contracts, test, test_changed and selftest commands: exit 0.
- Configured merge verify (`bun run framework:verify` through the configured install-lock wrapper): exit 1. Core stage completed successfully. Fast stage lint failed with one error.
- Error-only lint rerun: `bunx --no-install biome lint . --diagnostic-level=error --max-diagnostics=20`, exit 1, confirms the exact defect:

```text
.claude/skills/test-audit-satellite-network/test/transient-fs.ts:43:7 lint/suspicious/noImplicitAnyLet
This variable implicitly has the any type.
41 export function walkFiles(root: string): string[] {
42   const out: string[] = [];
43   let entries;
44   try {
45     entries = readdirSync(root, { withFileTypes: true });
Checked 1312 files. No fixes applied. Found 1 error.
```

F5: The filesystem-race repair introduces an untyped `entries` variable rejected by the required lint check. Add the precise filesystem entry type in the repair, then rerun lint and the transient filesystem tests. Full merge verification must pass before landing.

Full command evidence: `$TMPDIR/merge-proof-132b-2k1s2b1r/results.json`; full failing output: `$TMPDIR/merge-proof-132b-2k1s2b1r/verify.log`. Removed only verification-created untracked `test-audit-backlink-portfolio/scripts/__pycache__`. No push or merged call. Routing this red merge check to check.fix.

## Re-check after F5 repair (2026-10-09, slot B)

Repair base: `eccd40aaffdc49e6b52f923c63746a22b72b3114`. Reviewed head: `fc19d9a12b9807dca6b671e9d0745542b6a8ff8a`. Reviewed only the repair diff: a `Dirent` type import and `entries: Dirent[]`. Runtime behavior and documented behavior are unchanged. F1-F4 remain resolved. F5 is resolved by the precise filesystem entry type.

Verification after configured locked frozen install:
- `bunx --no-install biome lint . --diagnostic-level=error --max-diagnostics=20`: exit 0, 1312 files checked, no fixes applied.
- `bun test ./.claude/skills/test-audit-satellite-network/test/transient-fs.test.ts`: exit 0, 4 pass, 0 fail.
- Reused A's passing test_changed evidence for this type-only repair. No merge_checks rerun belongs to this review. Worktree clean.

Test-Change trailers in the repair range: none. Commit `fc19d9a12` changes the existing `.claude/skills/test-audit-satellite-network/test/transient-fs.ts`, which matches the `test` path segment rule in akrogon's `src/test-files.ts`.

F6 (Fix): The repair commit omits its required Test-Change trailer. Real source: this repair's existing test-helper change, confirmed by `git diff eccd40aaf..HEAD` and `git log eccd40aaf..HEAD --format=%B`; the command's merge approval validates these trailers and will reject this uncited file. This breaks the mandatory merge contract today. Add a trailer citing F5's real framework:verify lint failure and the type-only fix, without changing code or existing expectations. No additional tests are needed for commit metadata.

Verdict: fix. No Nits or operator actions. The sole remaining item is the repair-introduced trailer omission.

## check.repair F6 (2026-10-09, slot B)

F6 repaired in `0fd88e85d3562c98e4671e13025e59a7b4749831`, an empty commit carrying the citation for A's type-only repair. Before: `git log eccd40aaf..fc19d9a12 --format=%B` had no Test-Change trailer. After: Git's trailer parser returns:

```text
Test-Change: .claude/skills/test-audit-satellite-network/test/transient-fs.ts real framework:verify lint failure at eccd40aaf (F5); Dirent annotation fixes noImplicitAnyLet without changing behavior or expectations
```

Akrogon's `src/phase.ts` explicitly permits a later empty commit to carry missing citations. `git diff --quiet fc19d9a12 HEAD` passed: no file changes, runtime or expectations changed.

All configured checks rerun at repaired head with AKROGON_BASE `495ef81382c71efdce5e5c8152909bef77c7bf7b` and the configured install-lock wrapper: parity, contracts, test, test_changed, selftest all exit 0. Selftest: 2947 pass, 6 todo, 0 fail, 200 files, 170.05s. Full commands, exit statuses and logs: `$TMPDIR/f6-repair-checks-9wmlyn2j/results.json` and sibling logs.

C1-C8 proof is reused from the report and prior resolved reviews because this repair changes no files. The prior review's passing repo-wide error lint and 4/4 filesystem tests also apply unchanged. No merge_checks run in this repair pass. F1-F6 resolved, no Handed to A items, Nits or operator actions. Worktree clean. Moving to merge.

## Solo merge attempt 9751af29-92c6-4d7f-a3ba-56145399c865

Old base: 495ef81382c71efdce5e5c8152909bef77c7bf7b. Prior reviewed head: 0fd88e85d3562c98e4671e13025e59a7b4749831. Rebase target: 2ccc3953415f2d40d2039365692a8c8dd999ebc0. Resolved head: 803ec8a01c1085ac694d142d359c763dd96aaa03.

Conflict in package.json verify rest groups: retained main's check-extracted-entries and approved-page-data checks and the leaf's hero-check and real Astro browser checks. No recorded fixture conflicts or fixture changes. Range-diff:

```text
 1:  db849e521 =  1:  72cb86a8a docs(write-content): hero display-line rule, drop forced eyebrows
 2:  3c5cb6d2b =  2:  5f90e22cd docs(design-create-compositions): approved literals by real prop names, eyebrow optional
 3:  29db5a66c =  3:  eb3d5f52b feat(composition): eyebrow optional in framing gates, hero display rule in shape contract
 4:  180e68375 =  4:  880897d0e feat(hero): bound-value H1 purity plus hero render-target check
 5:  4a8b0c2db =  5:  8c8850a0b docs(impeccable): allow the approved small-H1 hero
 6:  7e6d284c1 !  6:  a6643709c test(hero): small-H1 browser proof plus hero-check gate wiring
    @@ package.json
     @@
          "test:variant-parity": "bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test",
          "framework:verify:core": "bun run --parallel --no-exit-on-error test:render-satellite test:variant-review test:cf-workers-deploy test:audit-satellite-network framework:verify:rest-a framework:verify:rest-b",
    -     "framework:verify:rest-a": "bun run --sequential --no-exit-on-error hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring skills:scan sections:scan validators:rule-consistency validators:verify-fixtures validators:verify-mockup-coverage-fixtures validators:verify-render-coverage-fixtures validators:verify-image-slot-coverage-fixtures validators:verify-repo-paths-fixtures validators:verify-motion-vocabulary-fixtures test:motion-coverage test:motion-probe test:mockup-prefix test:script-execution-gate test:ahrefs-env-runner test:ahrefs-client test:index-urls-runner test:content-quality test:report-coverage test:redirect-continuity test:local-business-coverage test:markdown-field-coverage test:canonical-section-coherence test:composition-rules test:section-required-fields test:section-content-purity test:canonical-data-sources test:n1-content-source test:analytics-id-gate test:gtm-import-gate test:analytics-apply-gate test:consent-jurisdiction test:schema-conformance test:sitemap-finalizer test:site-url test:sitemap-shape test:file-route test:nav-closure test:nonindexable-archetypes test:section-traceability test:extract-template-family test:page-map integrations:verify test:integrations test:audit-design-impeccable test:factory-update test:schema-version-bumps test:satellite-network-blueprint test:satellite-network-paths test:mockup-refine test:lens-connector test:token-contrast test:satellite-tokens test:font-delivery test:font-inputs test:variant-plan test:satellite-fixture-network test:satellite-vocabulary-enums test:renderer-colour test:renderer-expectations test:cast-satellite-status-report test:satellite-update-discard test:satellite-shutdown-proof test:satellite-network test:satellite-network-plan test:satellite-anatomy test:provider-discovery test:entity-identity test:satellite-content test:drip-cadence test:network-link-plan test:satellite-network-decommission test:sb-404-gate test:sb-archetype-intent test:sb-consent-lifecycle test:sb-h1-meta test:sb-markdown-leak test:sb-route-source test:sb-arch-selftests test:sb-runner-reporting",
    +     "framework:verify:rest-a": "bun run --sequential --no-exit-on-error hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring skills:scan sections:scan validators:rule-consistency validators:verify-fixtures validators:verify-mockup-coverage-fixtures validators:verify-render-coverage-fixtures validators:verify-image-slot-coverage-fixtures validators:verify-repo-paths-fixtures validators:verify-motion-vocabulary-fixtures test:motion-coverage test:motion-probe test:mockup-prefix test:script-execution-gate test:ahrefs-env-runner test:ahrefs-client test:index-urls-runner test:content-quality test:report-coverage test:redirect-continuity test:local-business-coverage test:markdown-field-coverage test:canonical-section-coherence test:composition-rules test:section-required-fields test:section-content-purity test:canonical-data-sources test:n1-content-source test:analytics-id-gate test:gtm-import-gate test:analytics-apply-gate test:consent-jurisdiction test:schema-conformance test:sitemap-finalizer test:site-url test:sitemap-shape test:file-route test:nav-closure test:nonindexable-archetypes test:section-traceability test:extract-template-family test:check-extracted-entries test:approved-page-data test:page-map integrations:verify test:integrations test:audit-design-impeccable test:factory-update test:schema-version-bumps test:satellite-network-blueprint test:satellite-network-paths test:mockup-refine test:lens-connector test:token-contrast test:satellite-tokens test:font-delivery test:font-inputs test:variant-plan test:satellite-fixture-network test:satellite-vocabulary-enums test:renderer-colour test:renderer-expectations test:cast-satellite-status-report test:satellite-update-discard test:satellite-shutdown-proof test:satellite-network test:satellite-network-plan test:satellite-anatomy test:provider-discovery test:entity-identity test:satellite-content test:drip-cadence test:network-link-plan test:satellite-network-decommission test:sb-404-gate test:sb-archetype-intent test:sb-consent-lifecycle test:sb-h1-meta test:sb-markdown-leak test:sb-route-source test:sb-arch-selftests test:sb-runner-reporting",
     -    "framework:verify:rest-b": "bun run --sequential --no-exit-on-error test:sb-offer-forms test:sb-offer-privacy test:sb-offer-reservation test:sb-offer-scoping test:sb-pattern-page-url test:sb-mpa-meta test:sb-pitch-selftests test:sb-bootstrap-image-slots test:emdash-kit test:e2e:emdash-kit test:mpa-navigation test:lead-trigger test:version-migration test:variant-parity test:cf-pages-deploy test:cf-workers-setup test:cf-domain-purchase test:migrate-deploy-workers:typecheck test:sb-offer-reporting test:sb-cf-domain-meta test:sb-lens-meta test:backlink-canonical-pull-fixture test:backlink-diff-fixture test:backlink-disavow-tail-build test:backlink-single-cohort-benchmark test:backlink-toxicity-spam-kits test:backlink-validation-fixtures test:backlink-promotion-smoke test:meta-content-coverage test:ecommerce-coverage test:stem-sampling test:offer-import-gate test:analytics-selftest-aggregation test:data-led-pr-campaign test:journey-diffusion test:backlink-kit-smoke test:proper-noun-consistency test:cast-draft-changelog test:offer-tracking test:verify-spec-contracts test:invariant-adherence test:csp-spine",
     +    "framework:verify:rest-b": "bun run --sequential --no-exit-on-error test:sb-offer-forms test:sb-offer-privacy test:sb-offer-reservation test:sb-offer-scoping test:sb-pattern-page-url test:sb-mpa-meta test:sb-pitch-selftests test:sb-bootstrap-image-slots test:emdash-kit test:e2e:emdash-kit test:hero-check test:e2e:hero-small-h1 test:mpa-navigation test:lead-trigger test:version-migration test:variant-parity test:cf-pages-deploy test:cf-workers-setup test:cf-domain-purchase test:migrate-deploy-workers:typecheck test:sb-offer-reporting test:sb-cf-domain-meta test:sb-lens-meta test:backlink-canonical-pull-fixture test:backlink-diff-fixture test:backlink-disavow-tail-build test:backlink-single-cohort-benchmark test:backlink-toxicity-spam-kits test:backlink-validation-fixtures test:backlink-promotion-smoke test:meta-content-coverage test:ecommerce-coverage test:stem-sampling test:offer-import-gate test:analytics-selftest-aggregation test:data-led-pr-campaign test:journey-diffusion test:backlink-kit-smoke test:proper-noun-consistency test:cast-draft-changelog test:offer-tracking test:verify-spec-contracts test:invariant-adherence test:csp-spine",
          "framework:verify": "bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun run --sequential --no-exit-on-error framework:verify:fast framework:verify:core",
 7:  245b15e74 =  7:  ce83a0e29 fix(hero): stubs render the recorded body display prop
 8:  cc12d47f6 =  8:  881ebf984 test(spine): re-record writer/planner/composer at hero-role-fields head, add stage 8 hero checks
 9:  caefb00a6 =  9:  1513e7444 test: cite changed test files for hero-role-fields
10:  5e0251cd3 = 10:  11b6024a2 fix(F3): prove small-H1 hero on a real Astro build
11:  51dec476f = 11:  da1c986c1 fix(F1): writer-value mapping rule at design and extraction boundaries
12:  a171bbecc = 12:  09170cb64 fix(F2): resolve H1 carrier through the approved component render
13:  3f70c1781 = 13:  361146c80 fix(F4): wire approved evidence through planner/dispatch/reads plus live mockup
14:  fd5a5fc0e = 14:  20ab8d0cb test(spine): re-record with evidence wiring, prove F1/F4 at stage 8
15:  b8ca9f263 = 15:  d4b16838d fix(F4-fallout): batch fixtures carry design_evidence_path
16:  1ec488029 = 16:  a65b72e35 test: cite check.fix batch-fixture updates
17:  8a94e7c27 = 17:  ab4ad218a test(hero): reproduce literal replacement of missing writer copy
18:  a815cbea0 = 18:  ac97bbbe1 fix(hero): require writer refs for hero display copy
19:  1880d829d = 19:  fd857fcbc fix(merge): tolerate transient files in satellite enum discovery
20:  eccd40aaf = 20:  5f8a16244 test: refresh shape trace for rebased hero skill tree
21:  fc19d9a12 = 21:  72c07763e fix(merge): type walk entries in transient-fs
22:  0fd88e85d = 22:  803ec8a01 test: cite transient filesystem type repair

```

Configured checks on target `2ccc3953415f2d40d2039365692a8c8dd999ebc0`, tested head `803ec8a01c1085ac694d142d359c763dd96aaa03`: parity, contracts, test, test_changed exit 0; selftest exit 1 (2953 pass, 6 todo, 4 fail, 203 files). Stopped at the red check; framework:verify was not started. Full commands and statuses: `$TMPDIR/merge-proof-9751-osjf__1j/results.json`; failing log: `$TMPDIR/merge-proof-9751-osjf__1j/selftest.log`.

F7: Newly integrated composition-spine stages 11/12 fail in `spineBuild` at copyFileSync, before Astro build. Live source plumbing.json exists; the committed scaffold's `src/data/_approved/services` and `src/pages/services` directories do not exist. The builder copies into an uncreated directory. This blocks the required hooks:selftest check. Preserve the real build and coverage assertions while fixing the fixture builder's directory creation. No fixture expectations changed in this merge pass.

Failing output:

```text
1443 |   const cached = spineBuilds.get(key);
1444 |   if (cached !== undefined) return cached;
1445 |   const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spine-stage11-'));
1446 |   fs.cpSync(STAGE11_SCAFFOLD, tmp, { recursive: true });
1447 |   for (const slug of ['plumbing', 'drain-cleaning']) {
1448 |     fs.copyFileSync(
              ^
error: ENOENT: no such file or directory, copyfile '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/hero-role-fields/.claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/plumbing.json' -> '/tmp/akrogon-1000/hero-role-fields-c3e6d0c2e408/spine-stage11-WuVGtt/src/data/_approved/services/plumbing.json'
      at spineBuild (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/hero-role-fields/.claude/hooks/tests/composition-spine.test.ts:1448:8)
      at <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/hero-role-fields/.claude/hooks/tests/composition-spine.test.ts:1533:19)
(fail) stage 11: fixture site build > real astro build emits both service pages [1.16ms]
1443 |   const cached = spineBuilds.get(key);
1444 |   if (cached !== undefined) return cached;
1445 |   const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spine-stage11-'));
1446 |   fs.cpSync(STAGE11_SCAFFOLD, tmp, { recursive: true });
1447 |   for (const slug of ['plumbing', 'drain-cleaning']) {
1448 |     fs.copyFileSync(
              ^
error: ENOENT: no such file or directory, copyfile '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/hero-role-fields/.claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/plumbing.json' -> '/tmp/akrogon-1000/hero-role-fields-c3e6d0c2e408/spine-stage11-On73S0/src/data/_approved/services/plumbing.json'
      at spineBuild (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/hero-role-fields/.claude/hooks/tests/composition-spine.test.ts:1448:8)
      at <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/hero-role-fields/.claude/hooks/tests/composition-spine.test.ts:1542:19)
(fail) stage 11: fixture site build > dist publishes through the dist-root-binding record contract [0.33ms]
1443 |   const cached = spineBuilds.get(key);
1444 |   if (cached !== undefined) return cached;
1445 |   const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spine-stage11-'));
1446 |   fs.cpSync(STAGE11_SCAFFOLD, tmp, { recursive: true });
1447 |   for (const slug of ['plumbing', 'drain-cleaning']) {
1448 |     fs.copyFileSync(
              ^
error: ENOENT: no such file or directory, copyfile '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/hero-role-fields/.claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/plumbing.json' -> '/tmp/akrogon-1000/hero-role-fields-c3e6d0c2e408/spine-stage11-rTjc5x/src/data/_approved/services/plumbing.json'
      at spineBuild (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/hero-role-fields/.claude/hooks/tests/composition-spine.test.ts:1448:8)
      at <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/hero-role-fields/.claude/hooks/tests/composition-spine.test.ts:1558:34)
(fail) stage 12: rendered typed-payload coverage > typed payloads verify from built HTML through inputs.dist_root [0.30ms]
1443 |   const cached = spineBuilds.get(key);
1444 |   if (cached !== undefined) return cached;
1445 |   const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spine-stage11-'));
1446 |   fs.cpSync(STAGE11_SCAFFOLD, tmp, { recursive: true });
1447 |   for (const slug of ['plumbing', 'drain-cleaning']) {
1448 |     fs.copyFileSync(
              ^
error: ENOENT: no such file or directory, copyfile '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/hero-role-fields/.claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/plumbing.json' -> '/tmp/akrogon-1000/hero-role-fields-c3e6d0c2e408/spine-stage11-2Jhn0p/src/data/_approved/services/plumbing.json'
      at spineBuild (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/hero-role-fields/.claude/hooks/tests/composition-spine.test.ts:1448:8)
      at <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/hero-role-fields/.claude/hooks/tests/composition-spine.test.ts:1571:34)
(fail) stage 12: rendered typed-payload coverage > a scalar the page drops turns the spine red [0.27ms]


```

Worktree clean. No push or merged call. Routing the red merge check to check.fix under attempt 9751af29-92c6-4d7f-a3ba-56145399c865.

## Re-check after F7 repair (2026-10-09, slot B)

Repair base: `803ec8a01c1085ac694d142d359c763dd96aaa03`. Reviewed head: `5c40e082abac756a19a66d4093bc341a085b2931`. Reviewed only the repair diff: the fixture builder creates destination data/page directories before copying recorded inputs. The source fixtures and all build/coverage assertions remain unchanged. No documented behavior changed.

F7 resolved: both missing parent directories are now created recursively at the copy boundary. F1-F6 remain resolved. No defect introduced by this repair.

After configured locked frozen install, B reran `bun test ./.claude/hooks/tests/composition-spine.test.ts`: exit 0, 66 pass, 0 fail. All four previously failing stage-11/stage-12 tests pass, including real Astro builds and the deliberate scalar-drop coverage check. Full output: `$TMPDIR/f7-review-spine.log`. Reused A's recorded full hooks:selftest green (2963 pass, 203 files) for this repair. No merge_checks rerun belongs to review.

Test-Change trailer in repair range:

```text
Test-Change: .claude/hooks/tests/composition-spine.test.ts mkdirSync for uncommitted empty scaffold dirs; only real source is the merge selftest ENOENT on fresh checkouts (F7)
```

The cited real merge failure supports the fixture-builder change; no existing expectation changed. Worktree clean. Verdict: ready. No Nits or operator actions. Requesting merge.

## Applied merge attempt 88fc8c5b-ae85-4d9c-b147-8a219c46e8f6

Built-on base: `264cc2f5bf46adf21577e199439149fc294f9308`. Tested stack top: `08a6c3a0de7de59c3dccbacaabbee0e68f7523a0`. Carried member: finished-site-review, applied tip `0a3621f5b53aea67aec314fdf724afc90cf9cf8d`. Confirmed HEAD equals the prompt top; no fetch, rebase or commits in this applied-stack pass.

All configured checks and merge_checks executed in order at that head, with the configured frozen install-lock wrapper and refreshed AKROGON_BASE. Parity, contracts, test, test_changed, selftest and framework:verify all exit 0. Selftest: 2979 pass, 6 todo, 0 fail, 204 files. Full verify core completed successfully, including cf-workers-deploy 352/0. Logs and exact commands/statuses: `$TMPDIR/merge-proof-88fc-q4kp26we/results.json` and sibling logs.

Removed only the verification-generated untracked backlink-portfolio scripts/__pycache__. Worktree clean. No advisory failures. Requesting command-owned approval and landing under the supplied attempt token.

Merge approval under attempt 88fc8c5b-ae85-4d9c-b147-8a219c46e8f6 returned `ok`. Gathered composition-contract's owner index and leaf briefs; action-function-checks remains open, so this batch does not complete the owner issue. The command-owned landing exited 0 and printed `moved merged` twice (finished-site-review and hero-role-fields), with no issue/epic completion lines and thus no broadcast due. Remote main read-back equals tested top `08a6c3a0de7de59c3dccbacaabbee0e68f7523a0`. Worktree clean.
