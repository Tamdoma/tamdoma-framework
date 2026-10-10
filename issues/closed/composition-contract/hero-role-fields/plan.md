# Plan: hero-role-fields

Direct synthesis (debate: no). Blocker candidate-binding-check is merged. No brief/design conflict found.

## Decisions

- D1: Display line is the writer hero hook paragraph in the extractor `subheadline` slot. No new writer field. The component prop name follows the approved component; the binding maps it by its real name.
- D2: H1 purity reads the bound H1 value resolved through binding refs to the writer H1 text. Prop-name comparison is removed. A prop named `eyebrow` is legal anywhere.
- D3: A missing writer hero line is a named missing-value finding, never prop-filled. This revises closed hero-subheadline design.md:14-16 for the hook and value-proposition values. The composition-override merge skips writer-bound hero display props when the writer value is missing.
- D4: Eyebrow is optional everywhere. Required framing is headline plus subhead. A service-area-grid without eyebrow passes. Extra labels are a design-review finding, never a HALT. service-area-grid keeps its propsSource binding; other custom sections carry approved literals by real prop names.
- D5: Hero CTA comes from the writer CTA line ref or an approved literal only. Hero entries never take the first markdown link as CTA. The extractor `cta`-role first-link behavior is untouched (owned by action-function-checks and agent-content-extraction).
- D6: Stage 8 lives in family-membership-spine.test.ts, replacing the labelled stand-in. New check module at design-create-compositions/scripts/lib/hero-check.js consumes candidate-binding inventory plus bindings plus committed component stubs. candidate-binding.js and content-authority.js are read-only.
- D7: Stage 2 re-record reuses record-composition-spine.ts with launchSkillSession, skipPermissions false, the trusted consumer, and a child model that writes effort. Recordings carry source, revision, date, and capture command, and are never hand-patched. The writer re-record must reproduce the committed census (unit ids and routes) so stage 1 joins keep passing.
- D8: Browser proof is a new Playwright spec plus Astro fixture (hgroup, contrast, zoom), trace on, no video, artifact path recorded in the report.
- D9: Approved designs stay byte-unchanged. The hero check skips non-small-H1 heroes, and a no-small-H1 pass fixture proves it.
- D10: Impeccable edits go in place per the design lines. Re-vendor overwrite risk is noted for review.

## Read-first

Leaf brief.md and design.md, then .claude/hooks/tests/family-membership-spine.test.ts, .claude/workflow/scripts/record-composition-spine.ts, .claude/workflow/scripts/lib/session-trace.ts, .claude/skills/design-create-compositions/scripts/lib/candidate-binding.js, .claude/skills/dev-build-astro/scripts/lib/composition/content-authority.js, .claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js, .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js, design-create-compositions/subroutines/build/page-composition.md, design-create-compositions/subroutines/build/template-composition.md, design-create-compositions/subroutines/finalize/composition-validator.md (Gate 9), design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js, write-content/subroutines/prep/extract-unit-specs.md, write-content/kit/templates.md, write-content/subroutines/units/service-page.md, _shared/schemas/section-shape-contract.ts and .md, .claude/docs/canonical-data-sources.md, design-create-components/libraries/canonical-sections/client-gallery.md and service-area-grid.md, impeccable-design-contract/reference/craft-floor.md, reference/degraded/finish-reviewer.md, reference/degraded/documenter.md, reference/routing.md, .claude/docs/validation.md, dev-build-astro/test/emdash-kit/e2e.spec.ts (Playwright precedent), learnings/LESSONS.md.

## Needed interfaces (read-only unless noted)

- buildInventory([{id, markdown}]) returns {sources, units, relations}; checkBinding(binding, inventory, componentProps, page, options) returns findings with rule in unbound-unit, broken-relation, n1-unresolved, binding-invalid, props-misfit, blank-shown, unresolved-ref.
- Binding shape {consumer_id, sources, component, props: {prop: {ref} or {literal}}, shown}.
- normalizeContentAuthority and consumerId for authority unions and consumer IDs; loadComponentProps for Props parsing.
- launchSkillSession({consumer, prompt, model, effort, skipPermissions: false}) and checkChildTier for recordings.
- meta.json contract: capture_command array, claude_version string, source_revision full sha, recorded_at_utc ISO UTC, launch.skip_permissions false, child model plus effort, tier_checks.
- SectionHero component stubs committed by U4 as the approved-component evidence for the H1-rendered-as-H1 rule.

## Wave 1 (U1, U2, U3; disjoint paths, no shared resources, no dependencies)

### U1 writer guidance

Owns: .claude/skills/write-content/kit/contracts.md, .claude/skills/write-content/kit/quickref.md, .claude/skills/write-content/subroutines/units/service-page.md, .claude/skills/write-content/subroutines/units/location-page.md, .claude/skills/write-content/subroutines/units/industry-page.md, .claude/skills/write-content/subroutines/units/solution-page.md, .claude/skills/write-content/subroutines/prep/extract-unit-specs.md, .claude/skills/write-content/kit/templates.md. Uses no shared test resource. Prereqs: none.

- contracts.md Render-Ready Field Contract states the H1 plus display-line rule the hero check enforces: H1 is the bare canonical title rendered small when the design picks the small-H1 hero; the hook is the display line, the value proposition the supporting text, the CTA line the button label when shown.
- The four unit hero steps map hook, value proposition, and CTA line to those slots.
- extract-unit-specs.md Step 2.6c stops emitting client-gallery and service-area-grid eyebrows.
- templates.md framing blocks drop every eyebrow line.
- quickref.md H1 row points at the updated contract.

### U2 composer instructions

Owns: .claude/skills/design-create-compositions/subroutines/build/page-composition.md, .claude/skills/design-create-compositions/subroutines/build/template-composition.md. Uses no shared test resource. Prereqs: none.

- page-composition.md Step 6b gains eyebrow-label and CTA literal extraction by the component's real prop names, with missing-or-conflicting reporting and no invention.
- Step 6c and template Step 4.5 keep the propsSource binding and make eyebrow optional (headline plus subhead required).
- Template workers receive approved component and design evidence inputs; binding.shown hero props follow the approved design.
- Hero CTA binds the writer CTA line or an approved literal, never the first link.

### U3 eyebrow-restraint contract and validators

Owns: .claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md, .claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js, .claude/skills/design-create-compositions/kit/fixtures/canonical-section-coherence/, .claude/docs/canonical-data-sources.md, .claude/skills/design-create-components/libraries/canonical-sections/client-gallery.md, .claude/skills/design-create-components/libraries/canonical-sections/service-area-grid.md, .claude/skills/_shared/schemas/section-shape-contract.ts, .claude/skills/_shared/schemas/section-shape-contract.md. Uses no shared test resource. Prereqs: none.

- Gate 9 text and the verifier require headline plus subhead; eyebrow absent passes; literal framing keys in service-area-grid props still halt.
- Coherence fixtures add a no-eyebrow pass; any fixture requiring eyebrows is deleted with its reason.
- canonical-data-sources.md service-area-framing output shape marks eyebrow optional.
- Both canonical section docs mark eyebrow optional framing; verifiers text matches.
- section-shape-contract.ts hero row updates writer_pattern and extractor_projection per D1 and D3; service-area-grid props mark eyebrow optional. Field vocabulary and required_fields stay; keep sections:scan green.

## Wave 2 (U4, U5; disjoint paths, no shared resources)

### U4 hero function check and H1 purity

Owns: .claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js, .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js, .claude/skills/dev-build-astro/test/section-content-purity/, .claude/skills/design-create-compositions/scripts/lib/hero-check.js (new), .claude/skills/design-create-compositions/test/hero-check-fixtures/ (new), .claude/docs/validation.md. Uses no shared test resource. Prereqs: U1, U2, U3 (rule text settled).

- validateSectionContentPurity checks the bound H1 value per D2; verify-composition-coverage.js threads the binding through.
- Purity fixtures: prop-named-eyebrow passes (replacing the two eyebrow-prefix fails, deleted with reasons), bound-value impurity fails, approved design without small-H1 hero passes.
- New hero-check.js: shown-required hero values present with named missing values, bound H1 purity, H1 rendered as H1 against committed SectionHero stubs (positive plus non-H1 negative).
- validation.md H1 text matches the bound-value rule.

### U5 impeccable allowance

Owns: .claude/skills/_shared/libraries/impeccable-design-contract/reference/craft-floor.md, .claude/skills/_shared/libraries/impeccable-design-contract/reference/degraded/finish-reviewer.md, .claude/skills/_shared/libraries/impeccable-design-contract/reference/degraded/documenter.md, .claude/skills/_shared/libraries/impeccable-design-contract/reference/routing.md. Uses no shared test resource. Prereqs: none.

- The kicker/eyebrow ban allows the small-H1 hero; reviewer and documenter hold the same exception; routing detector hits are judged against approved use. Extra labels stay a design-review finding, never a HALT.

## Wave 3 (U6, U7; disjoint paths, no shared resources)

### U6 spine re-record and stage 8 wiring

Owns: .claude/hooks/tests/family-membership-spine.test.ts, .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/, .claude/hooks/tests/fixtures/composition-spine/recordings/design-compose-batch/, .claude/hooks/tests/fixtures/composition-spine/recordings/recordings.json, .claude/hooks/checksums.json. Uses the trusted consumer plus live model runs. Prereqs: U1, U2, U4.

- Re-record writer plus composer with record-composition-spine.ts per D7; census preserved; recordings never hand-patched.
- Replace the stage 8 stand-in with real tests: recorded hero bindings resolve hook, supporting text, and CTA through recorded writer sources; mutated-missing cases yield named missing values; SectionHero stub renders the bound title as H1; non-small-H1 heroes skip.
- Regenerate checksums last, after the final hook-tree edit.

### U7 small-H1 browser proof

Owns: .claude/skills/dev-build-astro/test/hero-small-h1/ (new fixture plus spec), package.json (one new test:e2e:hero-small-h1 script line). Uses Playwright Chromium. Prereqs: U1, U4.

- Built fixture page renders the canonical title as small H1 plus the display line as a large paragraph in hgroup, never an H2.
- Spec asserts one H1 with the canonical text, 4.5:1 contrast on the small text, usability at 200 percent zoom, and records the trace artifact path. Existing-design page without the small-H1 hero builds unchanged.

## Docs affected

- write-content/kit/contracts.md: H1 plus display-line rule.
- write-content/kit/quickref.md: H1 row pointer.
- write-content/subroutines/units/service-page.md, location-page.md, industry-page.md, solution-page.md: hero hook, value, CTA mapping.
- write-content/subroutines/prep/extract-unit-specs.md: Step 2.6c drops eyebrow emission.
- write-content/kit/templates.md: framing blocks drop eyebrow lines.
- design-create-compositions/subroutines/build/page-composition.md: Step 6b literals plus 6c eyebrow-optional.
- design-create-compositions/subroutines/build/template-composition.md: worker evidence plus 4.5 eyebrow-optional.
- design-create-compositions/subroutines/finalize/composition-validator.md: Gate 9 eyebrow-optional.
- design-create-components/libraries/canonical-sections/client-gallery.md and service-area-grid.md: eyebrow optional framing.
- impeccable-design-contract/reference/craft-floor.md, degraded/finish-reviewer.md, degraded/documenter.md, routing.md: small-H1 allowance.
- .claude/docs/validation.md: bound-value H1 purity text.
- .claude/docs/canonical-data-sources.md: framing output shape eyebrow-optional.
- _shared/schemas/section-shape-contract.md: hero plus service-area-grid text.

## Criterion proof map

- C1 small-H1 renders H1 small plus display paragraph, never H2: `bun run test:e2e:hero-small-h1` catches wrong heading level or size; minutes; rerun when U7 paths or hero rule text change.
- C2 semantics, contrast, zoom, non-H1 render fails: same spec plus hero-check negative fixture via `bun run test:section-content-purity` and `bun run hooks:selftest`; catches contrast, zoom, and render-target regressions; minutes; rerun when U4 or U7 paths change.
- C3 eyebrow prop accepted, purity on bound value: `node .claude/skills/dev-build-astro/scripts/verify-section-content-purity-fixtures.js` catches prop-name purity and eyebrow rejection; seconds; rerun when U4 paths change.
- C4 writer hook, value, CTA mapping with named missing values: `bun run hooks:selftest` stage 8 replay plus mutated-missing negatives catches misbinding and prop-filled gaps; minutes; rerun when U1, U2, U4, or U6 paths change.
- C5 no forced eyebrows, grid without eyebrow passes, ban allows small-H1, extra label is a finding: `bun run test:canonical-section-coherence` plus `bun run test:audit-design-impeccable` plus a grep showing writer prep emits no eyebrow; catches forced-eyebrow regressions; seconds to minutes; rerun when U1, U3, or U5 paths change.
- C6 composer literals by real prop names, template evidence, missing-or-conflicting reporting, first link never CTA: stage 8 replay over the re-recorded composer output catches invented or misnamed props; minutes; rerun when U2, U4, or U6 paths change.
- C7 approved design without small-H1 builds unchanged: no-small-H1 pass fixture via the purity verifier plus `git status` showing no approved-design files touched; catches silent revisions; seconds; rerun when U4 paths change.
- C8 stage 2 re-record plus stage 8 in selftest: `bun run hooks:selftest` (meta contract, tier checks, stage 8 real) catches hand patches, wrong launch flags, and stand-in survival; minutes for replay, hours for the re-record; rerun selftest when any hook-tree path changes, re-record when U1 or U2 instruction text changes.

## Verification and restart boundaries

- Fast gates: skills:scan, sections:scan, contracts:verify, hooks:parity, hooks:selftest, test:canonical-section-coherence, test:section-content-purity, test:section-required-fields, test:extract-template-family, test:audit-design-impeccable. No merge_checks beyond what the brief names.
- Slow-run restart boundaries for the U6 re-record: consumer rebuild, writer prep dispatch, write-batch dispatch, composer dispatch, commit recordings. Resume with --no-rebuild adopting the surviving scratch dir; checksums regenerate only after the final hook-tree edit.
- Credentials: the design names no credential variables and `akrogon status hero-role-fields` shows no Missing lines, so there is no human-only blocker.

## Implementation notes (2026-10-08)

- D9 mechanism: the hero check needs no small-H1 marker. It runs its render-target assertions on heroes whose binding shows a display prop (subheadline, body, or a fragment ref to a hero paragraph) and returns [] otherwise; regular heroes satisfy the universal assertions (H1 in h1, display in p, never h2). The observable outcome is unchanged: approved designs without display-line heroes see no new findings.
- U4 verifier wiring: `verify-hero-check-fixtures.js` is committed by U4 and its `test:hero-check` package script plus the `framework:verify:rest` entries (`test:hero-check`, `test:e2e:hero-small-h1`) land in the U7 package.json turn, since U7 owns package.json.
- Delegated execution was impossible (child sessions started with no file or shell tools, confirmed over four spawns); A implemented all units inline in wave order with U7 ahead of the U6 slow run per cheap-proof-first. Full detail goes in implementation/report.md.
