# Plan: composition-contract-by-prop

Slot A synthesis, 2026-11-25, worktree HEAD aad7c39faf (main ff008d3118 + the red-test commit). Prerequisite `canonical-list-binding` is merged: `propBinding`'s projection kind, `office-towns` in `projections.ts`, the dual-key refusal in `deriveBoundEntry`, and the `--page-plan` flag chain on `extract-template-family.ts`/`derive-page-data.ts`/`build-entry.ts` are live. This leaf owns the contract text, `checkBinding`'s projection teaching, Rule 18's counting, the model-facing passing of the plan, the framing-route removal, and the re-records.

## Decisions

### D1 — Rule 13/16/18/21 contract text

`design-create-compositions/kit/contracts.md` Rule 13 keeps its three exclusive content-authority branches (writer sources, `"props"`, `dataSource`) and gains the per-prop rule: a writer or props-only section's `binding.props.<prop>` value `{ "projection": "<name>" }` binds that prop to a script-built collection from the stamped page plan; the registered prop projection is `office-towns` (same-office `geo_area` routes in plan order, without the page's own town, items `{ title, href }`). One prop holds one source: a raw value carrying `projection` beside `ref` or `literal` is refused. The trailing "`propsSource` is a prop authority" sentence is deleted. Rule 16 (Canonical prop source) is deleted whole; numbering is not resequenced (the list already gaps at 20). Rule 18 counts a projection-bound prop: "or a `binding.props` value `{ "projection": "<name>" }` with `<name>` in `{office-towns}`" is added to the geo-surface definition. Rule 21 (Candidate binding) gains the projection form in the binding shape sentence and the dual-key refusal. The schema-descriptor bullets (`propsSource` at contracts.md:82 and :183, the template example at :151-154, the `props` literal-forbidden clause at :84) are deleted or rewritten to the new model. Rule copies in `kit/quickref.md` (no mechanism, no edit needed — verified: it names no propsSource and no rule mechanism), `subroutines/finalize/composition-validator.md` Gate 10 item 1, and `subroutines/build/template-composition.md` Step 4 are rewritten to match; writer and checker share one rule (standing-design line).

### D2 — `checkBinding` learns the projection kind

`design-create-compositions/scripts/lib/candidate-binding.js`:

1. A raw `binding.props` value carrying `projection` as a string together with `ref` or `literal` emits one `binding-invalid` finding whose target is the prop name (the line's consumerId column names the section; producer column the gate), read on the raw value before `propBinding` — the ref branch of `propBinding` would shadow the combination (canonical-list-binding's own refusal in `derive.ts` is the extraction-side copy; both sides refuse, per design correction 5 C N1).
2. A projection-bound prop is not writer copy: it is exempt from `blank-shown` (shown coverage counts it as covered, mirroring the extraction side's check-mode rule), from the literal-target scan, from the CTA href rules, and from `contact-mismatch`/`broken-relation`/ordered-step bookkeeping, which it cannot reach anyway (it claims no units). Membership `props-misfit` (a phantom prop key not in the component's Props) still applies — it is a shape judgment, not a writer-copy judgment.
3. Nothing else changes: `resolvePropValue` already returns no writer value for the kind and never throws (canonical-list-binding D1), so `check-extracted-entries.js` and `section-contract.js` keep working untouched.

### D3 — `validateGeoSurface` reads binding.props

`verify-composition-rules-fixtures.js`: `validateGeoSurface`'s geo-section filter gains a third disjunct — any value in `section.binding.props` that is an object carrying `projection` in the geo projection set. `GEO_PROJECTIONS` gains `'office-towns'` (it is the only registered prop projection and it is geo). The new fixtures `geo-surface-projection-negative.json` / `geo-surface-projection-positive.json` join the verifier's case list. `positive.json` and `geo-surface-multiple-negative.json` have their `propsSource` keys stripped (their `dataSource` grids stay valid Rule-13 canonical sections); `positive.json` stays positive, the negative one stays negative through its location-family-routes section.

### D4 — coherence verifier loses the framing route

`verify-canonical-section-coherence-fixtures.js` loses `validateFraming`, the `FRAMING_LITERAL_FIELDS`/`FRAMING_REQUIRED_FIELDS` constants, the `CANONICAL_FRAMING_LITERAL` doc-loop entry, and the framing-only fixtures `positive-framing-no-eyebrow`, `framing-missing-negative`, `framing-literal-negative`, `framing-unresolved-negative` from both the case list and the fixture directory. The kept fixtures `positive-local-business.json`, `links-empty-negative.json`, `variant-unknown-negative.json` are stripped of `propsSource` keys and the `unitSpecBlocks` fixture field (now dead). Video, image, variant and links checks stay — the grid's `CANONICAL_LINKS_EMPTY`/`CANONICAL_VARIANT_UNKNOWN` behavior is unchanged. `aggregation.test.ts`'s coherence test moves its second broken fixture from `framing-literal-negative` to `variant-unknown-negative` (composition-rules test unchanged).

### D5 — composition guidance text removal

From `design-create-compositions`: `SKILL.md` `unit_specs_path` input and its input-list bullet are deleted (its only consumer was `propsSource` resolution — the finalize recording's session never read one unit-spec file, evidence in the capture audit), `subroutines/finalize/composition-validator.md`'s `unit_specs_path` input row and Gate 10 item 3 (the whole framing gate) are deleted, `subroutines/build/page-composition.md` and `template-composition.md` lose their "emit a `propsSource` binding" steps and checklist lines, `subroutines/targeted/missing-slots.md` and `rendered-review.md` lose the input, and the three website blueprints lose `unit_specs_path` on their `composition-maps-finalize` inputs. The compositions gain nothing in return: writer framing reaches sections through ordinary `binding` refs (the writer page is copy's one home) and items through the projection.

### D6 — writer guidance removal

`write-content/kit/templates.md` loses the "Canonical Service Area Grid Framing" section. `write-content/subroutines/prep/extract-unit-specs.md` Step 2.6c emits the `service-area-grid` framing in the same conventional content-section form it uses for `client-gallery` (`sections: service-area-grid: {headline, subhead, cta?}`), replacing the `canonical_section_props` named-prop block; the copy itself (the four page-type variants) is unchanged. `design-create-components/libraries/canonical-sections/service-area-grid.md` is rewritten for the new model: the "writer-owned framing copy hydrated into section props during composition-map creation" line and the `CANONICAL_FRAMING_MISSING` verifier bullet leave; the binding form becomes writer `content_source` + `binding` refs for framing props + `{ "projection": "office-towns" }` for the town items. `.claude/docs/canonical-data-sources.md` loses the whole `## Unit-spec Prop Projections` section.

### D7 — page-plan passing (criterion 3)

- `prep/derive-page-data.md`: optional `page_plan_path` input ("Path to the stamped page-plan.yaml; passed to the derivation runner as `--page-plan` verbatim when bound; required wherever a composition binds a prop projection"), the command block gains `[--page-plan <page_plan_path>]`, the Input table gains the row.
- `phases/content-extraction.md`: the same flag line in its derive block, passed when bound.
- `phases/whole-skill-default.md`, `phases/build-verify.md`, `phases/post-build-gate.md`: the build-entry command blocks gain `[--page-plan <page_plan_path>]`, passed whenever the input is bound.
- `targeted/apply-change.md`, `targeted/apply-site-annotations.md`: optional `page_plan_path` input plus the flag inside their inline build-entry command strings.
- Blueprints: `page_plan_path: /.spec/workspaces/[workspace]/deliverables/architecture/ia/page-plan.yaml` binds on `development-data-extraction-prep`, `development-page-assembly-finalize` and `development-build-verify` in `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, and on `apply-approved-fixes` in `technical-seo-fix.md` (which currently declares no inputs). The binding path is the page plan the blueprints already document as an IA deliverable. `repairs_with` lanes (site annotations) are not blueprint steps and bind nothing — out of criterion scope; the subroutine itself documents the flag for whichever caller binds it.

### D8 — apply-change fixture

`hooks/tests/fixtures/apply-change-routes/compositions/composition-maps/custom/homepage.json` loses its `propsSource` block and keeps the `dataSource` grid. The apply-change-routes `compositions` recording is recaptured unconditionally: the recorded `changed-files.json` artifact embeds this file's bytes (design leaf-architecture note).

### D9 — recording fresh-run rule (the design's open question)

The implementing seat confirms or revises each row below against the final diff of the model-facing edits (a file whose edited lines never enter a recording's prompt or runtime reads does not stale it) and records the choice and reason per recording in this file's `## Recording fresh-run record` section before the capture wave starts. The table keeps the planner's initial defaults. The Recording fresh-run record below controls the final capture set. These defaults were measured by verbatim containment of the edited files in each transcript plus key counts (audit at plan time, transcripts in the leaf base):

| recording | default | evidence |
|---|---|---|
| composition-spine `stage-2` | RE-RECORD | contracts.md ~88% embedded; keys ×20/×10/×6 |
| composition-spine `finalize` | RE-RECORD | contracts.md ~88%; keys ×12/×6/×4; its driver stages the re-recorded stage-2 output and write-content unit-specs, so its inputs change regardless |
| composition-spine `landing/prep` | RE-RECORD | contracts.md ~88%; keys ×7/×2/×3 |
| composition-spine `landing/compose` | RE-RECORD | contracts.md ~88%; keys ×10/×3/×4 |
| composition-spine `landing/finalize` | RE-RECORD | contracts.md ~88%; keys ×12/×6/×4 |
| composition-spine `page-planner` | RE-RECORD | contracts.md ~95%; keys ×7/×2/×3 |
| composition-spine `design-compose-batch` | RE-RECORD | contracts.md ~95%; keys ×14/×5/×5 |
| composition-spine `write-content` (prep child) | RE-RECORD | extract-unit-specs.md ~94% embedded; the `canonical_section_props` yaml block in-prompt |
| composition-spine `write-content/dispatch-1` | NO FRESH RUN | no edited text embedded or read; its writer-batch behavior is untouched by the edit (spec shape change does not reach a write-batch whose inputs are per-page writer files — judge against final diff) |
| composition-spine `stage-10` | JUDGE AT IMPLEMENTATION | prompt clean (keys 0, contracts 12% cross-refs); re-record only if the re-migrated stage-2 output changes its committed inputs byte-wise — stage-2's service.json today holds no service-area-grid section and the spine fixture copy may produce identical bytes; derivation is the byte-equality test's own step |
| apply-change-routes `compositions` | RE-RECORD (unconditional) | keys inside the recorded artifact `changed-files.json` and contracts.md ~96% in-prompt |
| apply-change-routes `write-content`, `write-content-no-change` | NO FRESH RUN | keys 0; templates.md/extract-unit-specs.md overlap ~0-2 lines (references only); write-content guidance this leaf edits never enters the prompt |
| context-delivery `new-site` | NO FRESH RUN | key hits come from `docs/canonical-data-sources.md` grep output, not prompt text; the evidence pipeline binds no page plan, so subroutine edits of additive flags cannot reach the proven property (context-delivery machinery); judge against final diff |
| declared-surfaces `composer` | RE-RECORD | contracts.md ~77%; keys ×20/×10/×6 |
| declared-surfaces `design-system`, `components` | NO FRESH RUN | ~0 compositions-contract text embedded; composer output feeds neither (they share only the tokens seed) |
| image-slot-assignment `repair` | RE-RECORD | contracts.md ~86%; keys ×11/×4/×4 |
| image-slot-assignment `audit` | NO FRESH RUN | 0 contract lines embedded, keys 0 — the session never read contracts.md; its fixture compositions are image-slot-only and unchanged; `repair` reuses the committed audit `repairs.json` (the driver reads `recordings/audit/output/repairs.json`) |
| client-voice-spine website preps: `happy`, `neutral`, `no-voc`, `no-voc-approved`, `stop`, `rewrite`, `spec-sections`, `unique-pages` | RE-RECORD | extract-unit-specs.md embedded 52-77%, keys ×1-7; unique-pages additionally templates.md ~17% ×7 keys |
| client-voice-spine ecommerce preps: `good`, `contradict-fact`, `equivalent-fact`, `missing-fact`, `missing-record`, `omit-fact` | RE-RECORD | extract-unit-specs.md ~61%, keys ×2 |
| client-voice-spine `local/recording` (7-session chain, s4+s7 preps) | RE-RECORD | extract-unit-specs.md ~75%; the driver cannot re-capture one session (post-success `--from` resume is impossible — the consumer is deleted), so the whole chain re-runs |
| client-voice-spine `local/sab-recording` (s2 prep) | RE-RECORD | extract-unit-specs.md ~75% |
| client-voice-spine `website/refine`, `website/repair` | JUDGE AT IMPLEMENTATION | refine reads apply-site-annotations text at runtime (~13% overlap); the leaf's edit there is additive flag text bound to an input the evidence pipeline never binds — if the final diff confirms no behavior-bearing line changes, no fresh run (wording-only cannot reach the proven property) |
| client-voice-spine landing cases, research cases, review cases, verify case, pitch recordings | NO FRESH RUN | 0% extract-unit-specs/templates embedding, keys 0 — verified by measurement |

Capture order (criterion 5 forces one-after-another with a commit per recording; the dependency edges order them):

1. `record-composition-spine.ts` full run (writer prep + write batch + planner + compose batch; write-content, page-planner, design-compose-batch recordings) — commit.
2. `capture.ts --stage 2` (stage-2) — commit. (Independent of step 1; ordered here because step 3 needs both.)
3. Re-migrate + re-derive the stage-10 inputs (test-driven, `composition-spine.test.ts` stage 6 byte-equality) — commit with the stage-10 input refresh if bytes changed; `capture.ts --stage 10` only if the D9 judgment says re-record — commit.
4. `capture-finalize.ts` (stages stage-2 output + write-content unit-specs) — commit.
5. `capture-landing-composition.ts` (prep → compose → finalize in one driver run) — commit.
6. `capture.ts --stage composer` of declared-surfaces — commit.
7. `capture.ts repair` of image-slot-assignment — commit.
8. `run-apply-change-proof.ts --case compositions` then `check-apply-change-proof.ts --record` — commit.
9. client-voice chains, one driver invocation each, commit between: `capture-website.ts --case happy+stop+neutral+no-voc+no-voc-approved` (prep-only cases share one consumer run in order); then `rewrite`, `spec-sections`, `unique-pages` each alone; `capture-website.ts` ecommerce variants `good`, `contradict-fact`, `equivalent-fact`, `missing-fact`, `missing-record`, `omit-fact` (each its own invocation — check the driver's `--records`/`--page-variant` flags per variant at implementation); `capture-local.ts` (7-session chain, the longest at ~30+ min by timings) and its sab sibling.
10. Before each shared-consumer capture (steps 1, 8): `pgrep -af 'run-context-acceptance|run-apply-change-proof|record-composition-spine'` must be empty — the three drivers race `.temp/proof-34b/consumer` (the apply-change-rerecord leaf's rule).

Model-facing inputs per recording for the standing-design table: contracts.md + design-create-compositions SKILL.md + subroutine injections (steps 1-8), extract-unit-specs.md + templates.md + write-content kit (step 9); recordings: the fixture trees above; real consumers replaying them: `composition-spine.test.ts`, `family-membership-spine.test.ts`, `receiving-contract-draft.test.ts`, `landing-composition.test.ts`, `apply-change-{proof,recordings,routes}.test.ts`, `context-delivery-recordings.test.ts`, `declared-surfaces.test.ts`, `media-intake-spine.test.ts`, `client-voice-spine.test.ts` and the lane suites (`capture-ecommerce`, `capture-local-staging`, `capture-review`, `landing-writer-voice`, `local-area-facts`, `website-writer-voice`, `website-rewrite`, `check-writing-pages`, `unit-path-authority`, `map-unit-types`). What stays unproven: the semantic quality of re-recorded model output — the replays assert structural contracts only, per the model-choice rule.

### D10 — paid budget

No capture driver accepts a budget parameter (verified: zero `maxBudgetUsd` hits; `AKROGON_SESSIONS`/`AKROGON_SESSION_MINUTES` do not apply — these are not akrogon e2e launches). The grant's own line is the bound: `by: standing` 2026-11-23 answer 3b covers the capture drivers' `claude -p` sessions on the logged-in claude account, counted in sessions; one launch per recording, no second launch after a red until a free reproduction of the cause passes. Session-count estimate: ~4 (spine trio) + 1 + 1 + 3 (landing) + 1 + 1 + 1 (apply-change) + ~5+1+1+1+1 (website chains) + 6×(1-3) (ecommerce) + 7+2 (local) ≈ 35-50 sessions. Timing floor from `issues/timings.jsonl`: spine captures 44-95 s each, apply-change 33-38 s, capture-website-happy ~7-14 min, capture-local chain ~30 min/session-chain, ecommerce ~5-6 min per case. Total capture wall-clock estimate 3-6 hours — a slow-run leaf; restart boundaries are the per-recording commits, so an interrupted capture wave resumes at the next uncommitted recording.

### D11 — waves

W1 holds three disjoint units; every later wave is one capture unit because capture drivers write recordings into the worktree and the next driver's consumer build refuses a dirty tree, so captures serialize globally (the implement wave rule counts waves by unit need; W1's three-way parallelism is genuine file work before any capture). Not serial-solo.

## Read-first

- `brief.md`, `design.md` (corrections 1-6 — the binding decisions verbatim), sibling `canonical-list-binding/plan.md` (merged; the script-side contract this leaf consumes).
- `.claude/skills/design-create-compositions/kit/contracts.md` (Rules 13/16/18/21, schema descriptors :60-200), `kit/quickref.md`, `SKILL.md`, `subroutines/{build/page-composition,build/template-composition,finalize/composition-validator,targeted/missing-slots,targeted/rendered-review}.md`.
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` (`checkBinding` blank-shown/CTA/literal-scan loops), `scripts/{check-candidate-bindings.js,verify-composition-rules-fixtures.js,verify-canonical-section-coherence-fixtures.js}`, `test/aggregation.test.ts`, `test/props-forms.test.ts` (CLI fixture pattern), `kit/fixtures/{composition-rules,canonical-section-coherence}/`.
- `.claude/skills/_shared/libraries/binding-resolution/index.js` (`propBinding` projection kind, `resolvePropValue` no-throw contract).
- `.claude/skills/dev-build-astro/scripts/lib/page-data/{derive.ts,projections.ts}` (the extraction-side projection machinery this leaf mirrors in the contract), `scripts/{extract-template-family.ts,derive-page-data.ts,build-entry.ts}` headers.
- `.claude/skills/dev-build-astro/subroutines/{prep/derive-page-data.md,phases/content-extraction.md,phases/whole-skill-default.md,phases/build-verify.md,phases/post-build-gate.md,targeted/apply-change.md,targeted/apply-site-annotations.md}`.
- `.claude/workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md` (dev-build-astro phase entries) and `technical-seo-fix.md` `apply-approved-fixes`.
- `.claude/skills/write-content/kit/templates.md`, `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Step 2.6c), `.claude/skills/design-create-components/libraries/canonical-sections/service-area-grid.md`, `.claude/docs/canonical-data-sources.md`.
- Recording drivers: `.claude/workflow/scripts/{record-composition-spine.ts,run-apply-change-proof.ts,check-apply-change-proof.ts}`, `.claude/hooks/tests/fixtures/composition-spine/scripts/{capture.ts,capture-finalize.ts,capture-landing-composition.ts}`, `declared-surfaces/scripts/capture.ts`, `image-slot-assignment/scripts/capture.ts`, `client-voice-spine/scripts/capture-{website,local}.ts` usage headers; `.claude/hooks/tests/composition-spine.test.ts` stage 3/6/10 describes.
- `learnings/LESSONS.md` — applied: leaf artifacts live in the registered checkout's issues tree never the worktree (2026-09-13); `bun test` paths need the `./` prefix (2026-09-13); capture-inputs re-derivation (2026-11-20); miniflare/bun async-expect lessons do not apply (no browser promises here).

## Interfaces

- `checkBinding` finding: `<page> <consumerId> binding-invalid <prop> design-create-compositions` (exit 1) for the dual-key refusal; the pass shape exits 0 with no blocking line.
- `validateGeoSurface` halt string unchanged: `GEO_SURFACE_MULTIPLE: <page>, <components>`; the geo filter's third disjunct reads `section.binding.props` values.
- `derive-page-data.ts`/`build-entry.ts` already accept and forward `--page-plan` (canonical-list-binding) — this leaf only teaches callers to pass it.
- Unit specs: `sections: service-area-grid: { headline, subhead, cta? }` (conventional content-section form, replacing `canonical_section_props`).
- `design-create-compositions` inputs lose `unit_specs_path`; blueprint `composition-maps-finalize` entries lose the binding with it.

## Waves

- **W1 U1 — contract + composition machinery** (criteria 1, 2, composition half of 4). Owns: `design-create-compositions/kit/contracts.md`, `kit/quickref.md` (verify-only), `SKILL.md`, `subroutines/{build/page-composition.md,build/template-composition.md,finalize/composition-validator.md,targeted/missing-slots.md,targeted/rendered-review.md}`, `scripts/lib/candidate-binding.js`, `scripts/verify-composition-rules-fixtures.js`, `scripts/verify-canonical-section-coherence-fixtures.js`, `kit/fixtures/composition-rules/{positive.json,geo-surface-multiple-negative.json}`, `kit/fixtures/canonical-section-coherence/**` (deletions + strips), `test/aggregation.test.ts` (Test-Change trailer), `.claude/docs/canonical-data-sources.md`, `design-create-components/libraries/canonical-sections/service-area-grid.md`. No shared test resource with U2/U3.
- **W1 U2 — page-plan passing** (criterion 3). Owns: the seven `dev-build-astro` subroutine files, the four website blueprints. Disjoint with U1/U3. No shared test resource.
- **W1 U3 — writer guidance + fixtures** (writer half of criterion 4, D8). Owns: `write-content/kit/templates.md`, `write-content/subroutines/prep/extract-unit-specs.md`, `hooks/tests/fixtures/apply-change-routes/compositions/composition-maps/custom/homepage.json`, blueprint `composition-maps-finalize` `unit_specs_path` lines — wait: blueprints are U2's. Resolved: the `unit_specs_path` removal from blueprints moves to U2 (it owns blueprints); U3 keeps writer files + the apply-change fixture. Disjoint.
- **W2 U4 — composition-spine capture chain**. Owns `fixtures/composition-spine/recordings/**` writes, stage-10 input re-migration, `composition-spine.test.ts` adjustments if the re-recorded output requires them. Captures: record-composition-spine, stage-2, (stage-10), finalize, landing. One worker; captures serial by construction.
- **W3 U5 — declared-surfaces composer + image-slot repair + apply-change compositions captures**. Owns those three recording trees. Serial inside the unit.
- **W4 U6 — client-voice-spine prep-chain captures**. Owns `fixtures/client-voice-spine/website/**`, `ecommerce/**`, `local/**` recording writes. The longest unit (~2-4 h of sessions); one worker, captures serial.

W2-W4 each depend on all of W1 (the consumer archives HEAD; recording stale or partial text re-records garbage). They cannot overlap each other: the dirty-worktree refusal serializes captures globally, so the implementer runs U4 → U5 → U6 in sequence (or interleaves freely but never concurrently — the wave structure enforces it).

## Criterion → observation map

| # | Boundary before → after | Product failure it catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | `check-candidate-bindings.js` exit: today the pass fixture fails `blank-shown items` and both dual fixtures exit 0; after: pass exits 0 clean, dual-ref and dual-literal exit 1 with `binding-invalid items` naming section+prop | projection-bound props judged as writer copy (blank-shown noise on every geo page); dual-key smuggled past the ref branch | `bun test ./.claude/hooks/tests/projection-binding.test.ts` | seconds | any candidate-binding or binding-resolution edit |
| 2 | `validateGeoSurface` filter: today reads role + dataSource only, the negative fixture passes; after: the page with grid + projection-bound prop halts `GEO_SURFACE_MULTIPLE`, the single-surface page passes | two geo surfaces on one town page (the #818 defect class) | `bun test ./.claude/hooks/tests/geo-surface-projection.test.ts` + `bun run test:composition-rules` | seconds | any verifier or fixture edit |
| 3 | subroutine command blocks carry no `--page-plan`, blueprints bind no `page_plan_path` on derivation/build phases; after: all seven subroutines pass it, all four blueprints bind it | projection-bound pages failing `PROJECTION_PLAN_MISSING` in production runs because the model-facing guidance never passes the plan | `bun test ./.claude/hooks/tests/page-plan-flag-docs.test.ts` | seconds | subroutine/blueprint edit |
| 4 | live text names the three keys in ~20 files today; after: zero hits outside recordings; coherence negatives still refuse | dead guidance teaching a second framing home | `bun test ./.claude/hooks/tests/framing-route-removal.test.ts` + `bun run test:canonical-section-coherence` (covers aggregation) | seconds | any text edit reintroducing the keys |
| 5 | recordings embed pre-change guidance; after: fresh recordings replay green through their consumers on the leaf head | stale recordings replaying dead guidance as if current | `bun test ./.claude/hooks/tests/composition-spine.test.ts ./.claude/hooks/tests/family-membership-spine.test.ts ./.claude/hooks/tests/apply-change-proof.test.ts ./.claude/hooks/tests/apply-change-recordings.test.ts ./.claude/hooks/tests/apply-change-routes.test.ts ./.claude/hooks/tests/context-delivery-recordings.test.ts ./.claude/hooks/tests/declared-surfaces.test.ts ./.claude/hooks/tests/media-intake-spine.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts` plus lane suites | minutes | recording swap or consumer change |
| 5 (paid) | capture launches per D9/D10, each through `akrogon run-check` | guidance that makes the model produce unusable output | per-capture commands in D9, e.g. `akrogon run-check --name ccp-capture-spine -- bun .claude/workflow/scripts/record-composition-spine.ts` | minutes-hours | fresh-run trigger per lifecycle-rules: no recorded green on current model-facing inputs covering the property and the change can reach it |

No `merge_checks` or whole-suite requirement is added beyond what the brief names; the merge gate's own `framework:verify` runs `hooks:selftest` (which picks up the four new test files) and the rest-lane suites (`test:composition-rules`, `test:canonical-section-coherence`).

## Conditions traced (decision vs criterion conditions)

| Condition | Decision | Case or traced reason |
|---|---|---|
| Dual-key refused even though `propBinding`'s ref branch shadows the combination | D2 raw read | `composition-dual-ref` case: at base the ref parses and the run exits 0 — shown red in the planning log; no temporary edit needed since the violating behavior is the base behavior |
| Dual-key refused for `literal` beside `projection` | D2 raw read | `composition-dual-literal` case: at base `propBinding` parses projection-first, blank-shown fires instead of binding-invalid — red output shows the wrong rule firing, proving the refusal is absent |
| Projection-bound prop never judged as writer copy | D2 exemption | pass fixture's `items` in `shown`: red today exactly at `blank-shown items`; a fix that refuses dual-key but forgets the exemption keeps this case red |
| Rule 18 counts the prop binding, not only dataSource | D3 | negative fixture: a validateGeoSurface that still reads only dataSource passes the negative — red today; positive fixture guards an over-counting implementation (counting any binding presence would fail unrelated positive fixtures, which the existing suite pins) |
| Flags passed only when bound; no unconditional pass | D7 | cannot break: the subroutine texts instruct binding-conditional passing, and an unconditional `--page-plan` would halt `INVALID_INPUT` on projects without the file — the blueprint bindings make the input always present on website lanes; recorded as a doc-truthfulness pin, not a runtime case |
| Removal leaves no live reference | D5/D6 | grep scan over live surfaces; self-exclusion by concatenation; exception paths (`recordings/`, `transcript-child.jsonl`) match the brief's carve-out exactly |
| Coherence video/image/variant/links checks survive the deletion | D4 | existing verifier: negative fixtures `images-*`, `variant-unknown-negative`, `links-empty-negative`, `videos-duplicate-slot-negative` stay in the case list and stay red-checked by `test:canonical-section-coherence` — no new case needed, the kept suite is the proof |

## New tests written at planning (red evidence, run through `akrogon run-check`)

All committed on the leaf branch in `aad7c39faf test: composition-contract-by-prop criterion proofs, red before implementation` before any product code.

- `check ccp-red-binding: 1` — `implementation/check-ccp-red-binding-1795627530348-3757437.log`: 3/3 fail. Pass fixture fails `blank-shown items` (projection judged as writer copy); dual-ref exits 0 with no finding (ref branch shadows); dual-literal fires `blank-shown` instead of `binding-invalid` (no refusal exists). Exactly the missing behavior.
- `check ccp-red-geo: 1` — `implementation/check-ccp-red-geo-1795627576994-3779587.log`: 2/2 fail, no `PASS geo-surface-projection-*` lines — the verifier neither lists nor counts the projection fixtures.
- `check ccp-red-planflag: 1` — `implementation/check-ccp-red-planflag-1795627618640-3791570.log`: 24/24 fail — no subroutine mentions `--page-plan`, no blueprint phase binds `page_plan_path`.
- `check ccp-red-removal2: 1` — `implementation/check-ccp-red-removal2-1795628280138-210044.log`: 3/3 fail, hits across contracts.md, the fixtures, composition-validator.md, canonical-data-sources.md, writer guidance, the apply-change fixture. (First run `ccp-red-removal` timed out in the harness wrapper, not the test — the test itself runs in ~0.4 s; the re-run under `ccp-red-removal2` is the record. Scan roots `.claude/guides`/`.claude/agents` added after the first red: no hits there, verified.)

No temporary-edit red cases apply: every condition case is red at base because the behavior itself is missing (canonical-list-binding's plan used the same form).

## Recording fresh-run record

Confirmed by the implementing seat 2026-11-25 against the landed W1 diff (commits up to a10ec9fe35): the contract rewrite touches Rule 13/16/18/21 text plus schema bullets in contracts.md, `unit_specs_path` deletion across the composition skill, the framing-route removal in write-content guidance and canonical-data-sources.md, additive `--page-plan` documentation in seven dev-build-astro subroutines, and blueprint input bindings. Per recording:

- composition-spine `stage-2` — RE-RECORD: contracts.md rewrite is verbatim-embedded in its prompt. Capture: `capture.ts --stage 2`.
- composition-spine `finalize` — RE-RECORD: contracts.md embedded AND its resolver-drafted handoff loses the `unit_specs_path` key the input deletion removes, so the recorded handoff shape no longer matches a fresh draft. Capture: `capture-finalize.ts`.
- composition-spine `landing/prep`, `landing/compose`, `landing/finalize` — RE-RECORD: contracts.md embedded in all three. Capture: `capture-landing-composition.ts` (one driver).
- composition-spine `page-planner`, `design-compose-batch` — RE-RECORD: contracts.md embedded. Capture: `record-composition-spine.ts`.
- composition-spine `write-content` — RE-RECORD: extract-unit-specs.md rewrite is verbatim-embedded in the prep session. Capture: same driver, full run (no `--resume` — stage 0 must re-run).
- composition-spine `write-content/dispatch-1` — NO FRESH RUN of its own: it re-runs inside the driver's full pass because capture granularity is whole-run; the judgment is that nothing in the edit reaches a write-batch's inputs (per-page writer files), so no property change is expected — the re-run is a side effect of the driver's granularity, not a fresh-run requirement.
- composition-spine `stage-10` — JUDGMENT AT CAPTURE: re-capture only if the re-migrated stage-2 inputs differ byte-wise (composition-spine.test.ts stage 6 byte-equality); the prompt carries none of the edited text. Decision and evidence recorded in brief-4's report.
- apply-change-routes `compositions` — RE-RECORD: contracts.md embedded plus the recorded artifact `changed-files.json` embeds the stripped homepage.json fixture bytes. Capture: `run-apply-change-proof.ts --case compositions` + `check-apply-change-proof.ts --record`.
- apply-change-routes `write-content`, `write-content-no-change` — NO FRESH RUN: 0 key hits; templates.md/extract-unit-specs.md bodies never embedded (0-2 line overlap, references only). The edited text is absent from the model-facing input — nothing to go stale.
- context-delivery `new-site` — NO FRESH RUN: the dev-build subroutine edits are additive optional-input documentation (`[--page-plan]` passed only when bound); the evidence pipeline binds no `page_plan_path`, so the flag can never be passed and behavior is unchanged; contracts/composition edits never reach a data-extraction-prep route. Wording-only cannot reach the proven property.
- declared-surfaces `composer` — RE-RECORD: contracts.md embedded verbatim. Capture: `capture.ts --stage composer`.
- declared-surfaces `design-system`, `components` — NO FRESH RUN: ~0 compositions-contract lines embedded (measured 0/141 and 2/141); composer output feeds neither.
- image-slot-assignment `repair` — RE-RECORD: contracts.md embedded in its prompt. Capture: `capture.ts repair`.
- image-slot-assignment `audit` — NO FRESH RUN: 0 contract lines embedded, keys 0, and the session's own tool calls never read contracts.md; its fixtures are image-slot-only and unchanged; the leaf's contract edits concern content binding and geo surfaces, unreachable from slot mechanics. `repair` consumes the committed audit `repairs.json` — consistent.
- client-voice-spine website preps `happy`, `neutral`, `no-voc`, `no-voc-approved`, `stop`, `rewrite`, `spec-sections`, `unique-pages` — reuse. Updated implementation judgment: measured embed overlap is not a reachable behavior change. The seeded business is outpatient physical therapy for all except unique-pages, whose seed replaces it with residential pest control. Neither industry enters Step 2.6c’s unchanged plumbing/HVAC/electrical/roofing predicate. The unchanged client-gallery branch remains reachable. The removed templates heading was only for the same gated service-area grid. `spec-sections` and `unique-pages` prep notes explicitly record not emitting the grid; no unit spec or other consumable artifact in any case carries the removed structure. Earlier whole-case re-record decision mistaken; no paid U6 launch occurred.
- client-voice-spine ecommerce `good`, `contradict-fact`, `equivalent-fact`, `missing-fact`, `missing-record`, `omit-fact` — reuse. Same online camp-kitchen DTC ecommerce seed in each variant. Neither PLB nor SAB, no SERVICE grid branch. Page/record variants change product evidence only.
- client-voice-spine `local/recording`, `local/sab-recording` — reuse. The local seeder copies the same outpatient PT business; SAB replaces it with home-visit PT. They exercise the local pipeline and gallery condition, not an industry on the grid allowlist.
- client-voice-spine `website/refine`, `website/repair` — NO FRESH RUN: the only edited text their sessions can reach is `targeted/apply-change.md` / `apply-site-annotations.md`, and the leaf's edit there is the additive optional `page_plan_path` declaration plus the bracketed flag in the build-entry invocation; the evidence pipeline binds no `page_plan_path`, so no flag is ever passed, no input refuses, and behavior is unchanged. Wording-only, unreachable.
- client-voice-spine landing cases, research cases, review cases, verify case, pitch recordings — NO FRESH RUN: measured 0% embedding of the edited files and 0 key hits in every one of their transcripts.

Capture provenance, commands, timings, and results are in `implementation/report.md` under Capture waves. Stage 10 was re-recorded: the stage-2 JSON changed and the exact migration and re-derivation changed the assembly inputs. The build doc correction at aa8ede47b9 adds the projection form to the binding-emission restatements. Already recaptured spine, stage-2 and landing inputs have no geo prop projections, so this wording correction cannot reach their proof properties.

## Affected docs

- `.claude/docs/canonical-data-sources.md` — loses `## Unit-spec Prop Projections` (U1).
- `design-create-compositions` — contracts.md, quickref (verify), SKILL.md, five subroutine files (U1).
- `design-create-components/libraries/canonical-sections/service-area-grid.md` — binding model rewrite (U1).
- `dev-build-astro` — seven subroutine files (U2); SKILL.md untouched (its route table does not name inputs).
- `.claude/workspaces/website/blueprints/*.md` — four files, page_plan bindings + `unit_specs_path` removal (U2).
- `write-content/kit/templates.md`, `write-content/subroutines/prep/extract-unit-specs.md` (U3).
- Human docs: `docs/` root carries no hits (verified) — no human doc affected.
- `dev-build-astro/SKILL.md`, `arch-create-ia` texts, `shared-data-prepass.md` — verified not affected: the prepass builds no office town list (design correction 3), and no other doc names the removed keys.

## Limitations (open)

- `section-shape-contract.ts`'s `service-area-grid` role still describes the `county-grouped-cities` item shape (`items[].county`/`items[].links`) and writer_pattern "canonical dataSource projection plus markdown table framing". The `dataSource` form of the grid remains legal under Rule 13, so the role text is not wrong — the projection form (writer `items` of `{title, href}`) is a writer-bound prop collection, outside what role fields describe. Noted for review; not changed.
- `context-delivery/new-site` is not re-recorded: its session cats subroutine text at runtime, but the proven property (context delivery machinery) cannot be reached by additive flag documentation. If the implementer's diff-aware judgment disagrees, one additional capture (~10-20 min) joins the wave.
- `website/refine` and `website/repair` client-voice cases are judge-at-implementation rows for the same reason.
- The capture wave is hours of paid sessions; the cost is inherent in the leaf (the brief mandates the re-records), bounded by the standing grant's session counting.
- `specs-hold-no-copies` (open under one-home-copies) also re-records client-voice-spine captures for its own extract-unit-specs edits; whichever leaf lands second replays on the other's recordings under the fresh-call trigger — no coordination needed in this plan beyond the note.

## Operator blockers

None. `akrogon status composition-contract-by-prop` shows `env_names: []` and no `Missing:` lines. The standing grant covers every planned paid launch; no credential is needed by name.

## Implementation notes

2026-11-25:

- D9: The client-voice branch is unreachable on all website, local/SAB, and ecommerce seeds, so existing replay proves those lanes without a fresh session. Decision and fixture trace are above.
- D9: Stage 10 changed with the stage-2 composition migration and re-derived build inputs. Re-record accepted. Old replay strings for stat labels and the landing plan’s extra source-list field were not contract fields. Replays use the actual bound payloads and composition sources instead.
- D9/D10: Apply-change, image repair and declared-surfaces are independent of each other’s outputs. Capture them serially, committing each recording before the next launch. Replay the unchanged apply-change writer cases using their committed evidence to satisfy the checker’s required case set, not by launching additional sessions.
- D9: The fixture repairs are upstream of the captures, not edits to recorded model output. The finalize/spine map and declared-surfaces map need actual role declarations, declared-surfaces needs staged inputs and Props, and image repair needs the scoped pool binding and an unfilled member with a valid canonical assignment. Preflights are cited in the report.
- 2026-11-25 — Criterion 5 requires real consumer replay and a valid Stage 2 capture. Verify the captured structured completion, preflight Gate 4.7 and the staged handoff on the repaired fixture, and repeat the planned Stage 2 capture before judging the freshness of its downstream consumers.
- 2026-11-25 — D9 repair fresh-run decision: Stage 2 capture `5341b8bf-cd5c-44f9-9682-0bfdb9292ba2` returned DONE and changed literal stat values and the service template. Re-record Stage 10 because its generated route consumes the changed composition and page data, and re-record finalize because its staged service template and secondary-unit file changed. The landing capture stages their own composition, and the other recorded proofs do not consume these three recording trees.


2026-11-25, check.fix D7 correction (review B F1/F2):

- D7's exclusion of repair bindings was wrong for site annotations: the local-business `site-client-review` gate is a blueprint phase, and its producer inputs travel into the `site_annotations` batch unit. Bind the stamped IA plan on that gate and forward the key using the existing producer-input copy. Extend the real annotations dispatch/rebuild test with a town projection and verify both the gate binding and rendered links.
- D7's “verbatim” wording omitted the marker-to-filesystem boundary. Keep the handoff value on both CLI chains, then resolve the `/.spec/` marker with the shared repo-path resolver once, where the extractor reads the plan. Native paths and the entry's existing relative-path forwarding stay the same. Update the seven callers' instructions and prove both direct derivation and build-entry on the actual blueprint-bound marker.
- Two independent units in one repair wave: annotation blueprint/batch forwarding (native plan input at the rebuild check), and the extractor marker boundary plus dev-build-astro docs (marker in the build-entry proof). Neither changes the projection or recopies writer content. The proofs are free; existing recordings that do not bind this marker or use the site annotation gate cannot reach these corrections.
- Criterion 3 repair proof: `bun test ./.claude/hooks/tests/page-plan-flag-docs.test.ts ./.claude/hooks/tests/page-data-annotations-dispatch.test.ts ./.claude/hooks/tests/page-data-build-entry.test.ts`. The dispatch suite checks the bound repair input and generated links. The entry suite reads the blueprint binding, passes its marker to both runners, and checks items written for both pages.
- D9 repair reuse: the annotation rebuild has its own free dispatch/build fixture, not a Lens recording. Stage 2, Stage 10 and finalize replay from B's accepted copies in review-B.md; their captures dispatch composer/assembly, not the changed website build instructions with a bound plan. The apply-change recording is the compositions route, not a derived-target build. The marker read cannot change an absent flag or an ordinary file path. The upstream context injection after the final rebase only runs for write-satellite-batch. Reuse the recorded bytes and replay them; do not launch paid captures for the criterion 3 wiring fixes.
- 2026-11-26 — Criterion 5 requires replay through the full consumer set. In addition to the recorded spine suites, run the section-shape membership and extract-template-family spine tests over the refreshed composer and Stage 2 artifacts. Keep the related-links Rule 13 and Gate 8 item 6 proof aligned with the contract named in the brief.
