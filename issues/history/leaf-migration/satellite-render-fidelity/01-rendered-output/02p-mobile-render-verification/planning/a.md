# Position

Interview scan: scope, decision triggers, acceptance criteria, non-goals, risk/rollout posture — material fuzz: none. The brief names its edit surfaces, states the decision trigger this pass answers, carries acceptance criteria and exclusions, and the addendum records the grill-locked posture (smallest_safe_change_bias, decline_new_stores, park_on_doubt). The open thresholds below are judgments this pass owes, not operator questions.

Bounded judgment child: this pane has no installed tier-only spawn API (`subagent_spawn`/`subagent_wait`), and the dispatch carries no `subagent-seat` line, so `lanes/position.md` `## Bounded Judgment Child` step 5 applies: authored in this pane, no ledger row.

### C1 — No bounding-box primitive exists on the hermetic render path

- Recommendation: add one new render-path operation that returns element geometry; do not attempt the check without it.
- Evidence: `.claude/browser-core/scripts/render.mjs:TEXT_STYLE_EXPRESSION` calls `getBoundingClientRect` only as a visibility predicate and emits `{selector, excerpt, foreground, fontSizePx, fontWeight, opacity, backgrounds, unresolvedReason}` — no rect, no scroll metrics. The geometry-capable operations `set_viewport`, `emulate_device`, and `eval` are all `engine: 'cdp'` in `.claude/browser-core/scripts/browser-core.mjs:COMMAND_MAP`, requiring a daemon-attached live tab; the audit only ever uses the managed render path (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:liveContrastEvidence`).
- Smallest safe change: `extract_layout_geometry <source> [--width N] [--height N] [--dpr N] [--mobile]`, returning viewport-relative rects for a fixed selector set plus `documentElement.scrollWidth` and the emulated viewport width.
- Verify: `node .claude/browser-core/scripts/browser-core.mjs --self-check` lists the op in `commands`, and `bun run browser-core:test` passes.

### C2 — Widening the contrast evidence op is the wrong reuse

- Recommendation: keep the new extraction separate from `extract_text_style_evidence`.
- Evidence: the record shape is validated at the audit boundary by `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:validTextStyleEvidenceRecord` and typed in `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:TextStyleEvidence`; widening it invalidates every recorded fixture. It is also insufficient: the walker in `render.mjs:TEXT_STYLE_EXPRESSION` starts from `NodeFilter.SHOW_TEXT`, so an icon-only hamburger toggle never produces a record at all.
- Smallest safe change: a distinct op with its own `schemaVersion`, leaving the contrast contract byte-unchanged.
- Verify: `.claude/browser-core/tests/integration/render.contrast-evidence.test.mjs` passes unmodified.

### C3 — A new browser-core op costs eight declared surfaces, none of them in this leaf's scope

- Recommendation: name every surface in the leaf scope before implementation starts, or the executor cannot legally touch them.
- Evidence: `browser-core.mjs:COMMAND_MAP`, `browser-core.mjs` module header op list, `render.mjs` dispatch pairs (`['extract_text_style_evidence', runTextStyleCommand]`), the two `commands:` arrays in `render.mjs:buildSelfCheckPayload`, `render.mjs` usage text, `.claude/browser-core/SKILL.md` operation table, the ops enum in `.claude/schemas/browser-pack.schema.yaml`, `.claude/docs/browser-pack-authoring.md`, plus `.claude/browser-core/tests/unit/adapter.test.mjs` and `tests/unit/render.test.mjs` which both assert the command list.
- Smallest safe change: extend `## Scope Of The Leaf` in `planning/plan.md` with those paths during synthesis.
- Verify: `bun run browser-core:test` passes and `bun run docs:audit-drift` reports no new drift.

### C4 — The verification lands in the audit core as a twelfth per-site check, not a new blueprint phase

- Recommendation: answer the brief's decision trigger with audit-core.
- Evidence: the extension point already exists — `audit-core.ts:perSiteCheckIds` (11 ids), `audit-core.ts:runNamedCheck` dispatch, the `CheckResult` shape, a six-line wrapper (`scripts/check-rendered-contrast.ts`), a `subroutines/validation/*.md` contract, and a `SKILL.md` `## Subroutines` row. The blueprint-phase alternative instead requires a new skill plus edits to `.claude/workflow/scripts/test-satellite-network-blueprint.ts:expectedPhases` and the phase lock in `test-satellite-network-blueprint.ts:validateHandoff`, which pins the fixture handoff phase array byte-for-byte.
- Smallest safe change: check id `check-mobile-render`, appended to `perSiteCheckIds` after `check-rendered-contrast`.
- Verify: `bun run test:audit-satellite-network && bun run test:satellite-network-blueprint`.

### C5 — Determinism requires a recorded-output injection point mirroring contrast

- Recommendation: copy the contrast determinism pattern exactly rather than inventing one.
- Evidence: `audit-core.ts:AuditHandoff` carries `contrast_recorded_output`, `audit-core.ts:loadContrastPages` falls back to live managed-CDP evidence only when that path is empty, and `audit-core.ts:assertContrastSample` halts on any sample mismatch; the fixture writer is `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:writeContrastFixture`.
- Smallest safe change: `mobile_layout_recorded_output` on `AuditHandoff.inputs`, an env twin matching `CONTRAST_TEST_RECORDED_OUTPUT`, a boundary validator matching `validTextStyleEvidenceRecord`, and a sample-drift halt.
- Verify: a `run-fixtures.ts` case injecting a recorded mobile-layout file produces a `pass` check row with no browser launch.

### C6 — Per-site mode has no flag-but-pass path, so the verdict must be a halt

- Recommendation: read the brief's "fails or is prominently flagged" as a hard halt; do not build an advisory tier.
- Evidence: `audit-core.ts:runPerSiteStrict` sets `overall_status: 'pass'` unconditionally, so a `CheckResult` with `status: 'fail'` cannot influence the readiness verdict; every failing check instead throws, and `audit-core.ts:failPerSite` quarantines the audit directory to `08-audit.failed.event-<N>` and re-throws. Adding a third outcome would be new machinery under a grill-locked `decline_new_stores` posture.
- Smallest safe change: throw `CheckResultHalt` with codes `MOBILE_TOGGLE_OFFSCREEN`, `MOBILE_HEADER_OVERLAP`, `MOBILE_TOGGLE_ASPECT_INVALID`, `MOBILE_HORIZONTAL_OVERFLOW`, `MOBILE_LAYOUT_SAMPLE_DRIFT`.
- Verify: a `run-fixtures.ts` `expectCheckResultHalt` case per code, matching the existing contrast halt cases.

### C7 — Mobile Lighthouse breaks the existing sample-drift equality unless rows are keyed by form factor

- Recommendation: add a `form_factor` field to the recorded page row and compare per form factor; leave the existing floors gating desktop only.
- Evidence: `audit-core.ts:checkLighthouse` compares `recorded.pages.map(page => page.path).join(',')` against the slugs from `audit-core.ts:sampledPageFiles` and halts `LIGHTHOUSE_SAMPLE_DRIFT` on any difference, so a second pass over the same slugs fails immediately. `LighthouseRecordedOutput.pages[]` carries only `path` and `scores`, `AuditConfig.lighthouse_floors` is a flat `Record<string, number>` with no form-factor dimension, and `audit-core.ts:runLighthouse` passes fixed `--chrome-flags=--headless` with no form-factor flag.
- Smallest safe change: `form_factor: 'desktop' | 'mobile'` on the recorded row, drift compared per form factor, and mobile scores recorded but not floor-checked.
- Verify: the existing `test/fixtures/LIGHTHOUSE_SAMPLE_DRIFT` fixture still halts, and a new mobile-row case passes without adding a config key.

### C8 — The contract row belongs in the Blocking table under the skill-gate-script precedent

- Recommendation: declare one Blocking row, not a handoff-schema row.
- Evidence: `.claude/workspaces/seo/blueprints/satellite-network.md` `## Phase Contracts` already carries the exact analogue — `satellite-design-contrast-carrier`, `enforced_by: skill-gate-script`, `blocks_at_target: check-rendered-contrast`, `failure_code: DCC-SAT-001`, evidence pointing at the wrapper script. The `PCC-SAT-0NN` series is reserved for `handoff-schema` rows in that same table. `.claude/docs/llm-context.md` `## Key Rules` requires every cross-phase promise to be declared there and owned by an existing enforcement layer.
- Smallest safe change: one row, `produced_by: per-site-build`, `consumed_by: per-site-audit`, `blocks_at_target: check-mobile-render`, `failure_code: MRV-SAT-001`, evidence the new wrapper script.
- Verify: `bun run contracts:verify`.

### C9 — The brief's test-coverage deliverable names the wrong file

- Recommendation: put check coverage in the audit fixture runner; touch the blueprint test only if a phase is added, which C4 says it is not.
- Evidence: `.claude/workflow/scripts/test-satellite-network-blueprint.ts` validates frontmatter phases, the handoff phase lock, the coordination registry, and fixture behavior; it never parses the `## Phase Contracts` tables, and `check-rendered-contrast` has zero assertions there. Check-level coverage lives in `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, which asserts contrast check rows, halts, and report details, and the audit `SKILL.md` `## Validation Checklist` binds `bun run test:audit-satellite-network` to cover every halt code.
- Smallest safe change: record this as a `## Doc/Code Tensions` row and retarget deliverable 6 during synthesis.
- Verify: `bun run test:audit-satellite-network` fails when any new halt code has no fixture case.

### C10 — Registering a twelfth check has a fixed, enumerable surface list

- Recommendation: enumerate all of it at authoring time so no packet derives its own edit set.
- Evidence: `audit-core.ts:perSiteCheckIds`, `audit-core.ts:runNamedCheck`, a wrapper at `scripts/check-mobile-render.ts` matching `scripts/check-rendered-contrast.ts`, `subroutines/validation/check-mobile-render.md`, the `## Subroutines` row in the audit `SKILL.md`, and two `.claude/docs/reference-index.md` rows — the wrapper/subroutine row plus the `test-audit-satellite-network` row, which states "11 quality-gate checks" and goes stale on the twelfth.
- Smallest safe change: all seven paths named in the execution packet checklist.
- Verify: `bun run skills:scan && bun run docs:audit-drift`.

### C11 — One viewport, five falsifiable invariants

- Recommendation: a single 390x844 dpr-3 mobile-emulated pass over the same page sample the other checks use, asserting five invariants.
- Evidence: `audit-core.ts:sampledPageFiles` is the shared per-kind sample the Lighthouse and contrast checks already share, so a mobile pass over it needs no new sampling rule and no new config key; `audit-core.ts:expectedContrastPages` shows the fan-out shape to copy. The five invariants map one-to-one onto the symptoms recorded in this phase's brief: toggle rect fully inside the viewport with a minimum 8px edge gap; pairwise non-overlap of the brand, CTA, and toggle rects; header height within one row band derived from the tallest header child rect; toggle aspect ratio within 0.8 to 1.25; `documentElement.scrollWidth` no more than viewport width plus 1px.
- Smallest safe change: thresholds as named constants in the check module, not config keys.
- Verify: a fixture site with an off-screen toggle halts `MOBILE_TOGGLE_OFFSCREEN` and the passing fixture emits a `pass` row.

# Recommended Direction

Add `check-mobile-render` as the twelfth per-site audit check, backed by one new `extract_layout_geometry` browser-core render operation that emulates a 390x844 mobile viewport and returns element rects plus scroll metrics. Fail hard through `CheckResultHalt`, mirror the contrast recorded-output pattern for determinism, and declare the gate as one `skill-gate-script` Blocking row with `MRV-SAT-001`. Record mobile Lighthouse scores with a `form_factor` key but keep the geometry invariants as the only gate.

# Simpler Alternative

Reusing `extract_text_style_evidence` at `--width 390` needs no browser-core change and is the smallest possible diff. Rejected: its records carry no geometry and its walker only visits text-bearing elements, so the icon-only toggle that caused the observed breakage produces no record to assert on (C1, C2). The alternative that avoids browser-core entirely — static CSS analysis of the emitted stylesheets — is rejected because the brief requires real element bounding boxes, and `audit-core.ts:emittedCss` shows the static path already in use for the scheme-emission assertion cannot resolve computed layout.

# Checklist

- Ground first: `audit-core.ts:perSiteCheckIds`, `audit-core.ts:runNamedCheck`, `audit-core.ts:checkRenderedContrast`, `audit-core.ts:checkLighthouse`, `render.mjs:extractTextStyleEvidence`, `browser-core.mjs:COMMAND_MAP`, `run-fixtures.ts` contrast cases, the blueprint `## Phase Contracts` Blocking table.
- Add `extract_layout_geometry` to the render engine and adapter, with `mobile: true` device metrics. Basis: C1, C2.
- Name all eight browser-core surfaces in the packet checklist before dispatch. Basis: C3.
- Add `check-mobile-render` to the check id list, dispatch, wrapper, subroutine, SKILL row, index rows. Basis: C4, C10.
- Add `mobile_layout_recorded_output` plus its env twin and boundary validator. Basis: C5.
- Throw `CheckResultHalt` per invariant with a stable code. Basis: C6, C11.
- Key Lighthouse recorded rows by `form_factor`; do not add a floors key. Basis: C7.
- Add one Blocking contract row with `MRV-SAT-001`. Basis: C8.
- Put every halt-code case in `run-fixtures.ts`; leave the blueprint test alone. Basis: C9.

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
| --- | --- | --- | --- | --- | --- |
| F1 | Where the verification lands | A twelfth per-site check in the audit core | The check id list, dispatch, wrapper, subroutine and report emission already exist as an extension point | If made a blueprint phase, `expectedPhases` and the fixture handoff phase lock both break and a new skill must pass the shape contract | C4, C10 |
| F2 | How element geometry is obtained | One new `extract_layout_geometry` render operation | The render path is the only hermetic browser the audit uses and it emits no rects today | If `extract_text_style_evidence` is widened instead, every recorded contrast fixture breaks and the icon-only toggle still yields no record | C1, C2, C3 |
| F3 | Verdict severity | Hard `CheckResultHalt` per invariant | Per-site mode sets `overall_status: 'pass'` unconditionally, so a non-halting fail row changes nothing | If emitted as a passing advisory row, a broken site still reaches the human gate with a green readiness verdict | C6 |
| F4 | Determinism strategy | Recorded-output injection twinning `contrast_recorded_output` | The audit is byte-deterministic and its fixture runner never launches a browser | If the check always renders live, `test:audit-satellite-network` becomes non-hermetic and byte-identical assertions fail | C5 |
| F5 | Mobile Lighthouse shape | `form_factor` on recorded rows, desktop floors stay the only gate | `LIGHTHOUSE_SAMPLE_DRIFT` compares a flat slug join that a second pass would break | If mobile rows are appended without a form-factor key, every site halts on sample drift; if desktop floors are applied to mobile scores, every site halts on performance | C7 |
| F6 | Contract declaration | One Blocking row, `skill-gate-script`, `MRV-SAT-001` | `satellite-design-contrast-carrier` is the exact precedent for a check-enforced gate | If filed as a `handoff-schema` `PCC-SAT` row, the declared enforcer cannot see the failure and `contracts:verify` misreports ownership | C8 |
| F7 | Where test coverage lands | `test/run-fixtures.ts`, not the blueprint test | The blueprint test asserts phases and fixtures, never check rows or contract tables | If coverage is written into the blueprint test as the brief states, the halt codes stay uncovered and the audit SKILL validation checklist is violated | C9 |
| F8 | Viewport and thresholds | Single 390x844 dpr-3 pass, five named-constant invariants | The shared page sample and the recorded symptoms already fix both the scope and the invariant set | If thresholds become config keys, the grill-locked `decline_new_stores` posture is violated and each network can silently weaken the gate | C11 |

## Outside Frame

The eight browser-core surfaces in C3 and the two `reference-index.md` rows in C10 sit outside the four paths `planning/plan.md` `## Scope Of The Leaf` declares. That is an edit-authority problem, not a decision: the synthesis must widen the scope list or the implementer cannot legally touch them.

Deliverable 6 of the brief points at `.claude/workflow/scripts/test-satellite-network-blueprint.ts` for check-level coverage that file has no machinery to express. Recorded as a tension in C9 rather than a fork, because no evidence supports the brief's target.

## Grounding Anchors

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - check registration, dispatch, halt semantics, Lighthouse and contrast check bodies, per-site readiness emission.
- `.claude/skills/test-audit-satellite-network/scripts/check-rendered-contrast.ts` - the thin wrapper shape a new check must copy.
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` - the evidence type the contrast boundary validates against.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` - where check-level and halt-code coverage actually lives.
- `.claude/skills/test-audit-satellite-network/SKILL.md` - subroutine table and the every-halt-code validation requirement.
- `.claude/skills/test-audit-satellite-network/data/audit-report.schema.json` - the check row shape findings must fit.
- `.claude/browser-core/scripts/browser-core.mjs` - the canonical operation map and the cdp/render engine split.
- `.claude/browser-core/scripts/render.mjs` - managed-CDP session, device metrics override, and the text-style evidence expression.
- `.claude/schemas/browser-pack.schema.yaml` - the ops enum that pins the canonical operation set.
- `.claude/workspaces/seo/blueprints/satellite-network.md` - phase list and the Phase Contracts Blocking table precedent.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` - what the blueprint test actually asserts.
- `.claude/docs/llm-context.md` - cross-phase promise declaration rule and framework vocabulary.
- `.claude/docs/reference-index.md` - index rows for the audit skill, its wrappers, and browser-core.

## Doc/Code Tensions

- `planning/plan.md` deliverable 6 assigns check and report coverage to `.claude/workflow/scripts/test-satellite-network-blueprint.ts`. That file asserts blueprint frontmatter, the handoff phase lock, registry rows, and fixture behavior only; `check-rendered-contrast` has no assertion there. Live code wins: coverage belongs in `test/run-fixtures.ts`.
- `.claude/docs/reference-index.md` describes `.claude/skills/test-audit-satellite-network/` as running "11 quality-gate checks", matching `audit-core.ts:perSiteCheckIds` today. Adding the twelfth diverges the row, so the row is an edit target.
- `.claude/schemas/browser-pack.schema.yaml` is described in the reference index as defining "the canonical set of 29 browser-core operations", which matches the 25 cdp plus 4 render entries in `browser-core.mjs:COMMAND_MAP`. A new operation makes that description stale.

## Rebuttal Addendum

### Rebuttal Round 1

**b-F2 / C2 — retained disagreement.** C2's operation evidence is accurate: `open_tab`, `set_viewport <target> <width> <height> [dpr] [mobile]`, and `eval` are all real `engine: 'cdp'` entries (`.claude/browser-core/scripts/browser-core.mjs:COMMAND_MAP`). What it omits is the connection model. The cdp engine attaches to an already-running Chrome through a port file and starts one long-lived per-tab daemon per target, failing with `cannot connect to Chrome` when nothing is listening (`.claude/browser-core/scripts/cdp-core.mjs:runDaemon`, `getWsUrl`). The render engine launches its own `--headless=new` Chrome under a private user-data dir per invocation (`.claude/browser-core/scripts/render.mjs:launchChromeSession`, `buildChromeLaunchArgs`), which is why the single browser call the audit already makes is a render one-shot against a `file://` URL (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:liveContrastEvidence`). Adopting C2 makes this the only check that needs an operator's live browser session. C2's own stated risk — "persistent-tab lifecycle must be managed deterministically" — is the objection: no deterministic tab lifecycle exists for a headless network run. F2 stands. Two corrections: C2's paths `.claude/browser-core/render.mjs` and `.claude/browser-core/cdp-core.mjs` do not exist, both files live under `scripts/`; and the id `mobile_render_verification` diverges from the kebab `check-*` form every entry in `audit-core.ts:perSiteCheckIds` uses.

**b-F1 / C1 — right observation, wrong remedy (`contest`).** Confirmed against live templates: neither `.claude/skills/dev-build-astro/kit/typed-header-template.astro` nor `typed-mobile-nav-template.astro` emits any toggle marker, and the typed mobile nav carries no toggle button at all — it is a `<details>`/`<summary>` list. A search of `.claude/skills/dev-build-astro/kit/` for `data-testid`, `mobile-menu`, `nav-toggle`, and `hamburger` returns nothing; `header.site-header` and `nav.site-nav` do exist (`pattern-layout-template.astro:167-168`). But requiring `[data-testid="mobile-menu-button"]` before this leaf may be implemented is a header-markup change, which `planning/plan.md` `## Scope Of The Leaf` assigns to `brand-identity-wiring` and forbids here, and it converts a verification leaf into a blocked one. Smaller change that keeps the leaf self-contained: an unresolvable toggle is one of the check's own failure conditions under its stable failure code, not a precondition on a sibling. A site whose toggle cannot be located is exactly the site the human gate must not silently pass, and the marker then lands in the leaf that already owns header markup.

**b-F4 / C4 — `adopt`, with one insufficiency.** The row shape is right: `.claude/skills/test-audit-satellite-network/data/audit-report.schema.json` requires exactly `id`, `name`, `status`, `severity`, `details`, `evidence_paths` per check row and accepts an additional one, so reusing `deploy-readiness.json` plus the embedded `audit-report.md` avoids a parallel report format. The insufficiency is that a `fail` row changes no verdict: `audit-core.ts:runPerSite` writes `overall_status: 'pass'` as a literal. C4 delivers the evidence; it does not deliver the gate, which is why C6 of my own position keeps the halt.

**b-F6 / C6 — partial concession.** My F7 overstated the blueprint test's limits. `.claude/workflow/scripts/test-satellite-network-blueprint.ts:validateCoordinationRegistry` already reads `audit-core.ts` as text and probes it with `includesAll` for a coordination-registry row, so a declaration-level assertion of the new step and its failure code does have existing machinery there. Execution-level coverage of check rows, halt codes, and report bytes still cannot live in that file — it never invokes audit-core. C6's split matches the machinery as it actually is, so I withdraw F7's exclusion of the blueprint test and keep only its claim that check and halt-code coverage belongs in `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`.

**b Outside Frame — `adopt`.** Its exclusions are mine: no header markup, no per-site CSS, no rerun of approved networks, no aesthetic checks, no second browser adapter. One correction — it lists `.claude/docs/architecture.md` among grounding sources as if settled while calling `.claude/docs/operations.md` absent; `architecture.md` does exist, so only the `operations.md` half is an absence claim.

### Rebuttal Round 2

Answering `planning/plan.md` `## Frozen Fork Brief - b-F1`.

**b-F1 / C1 — the blocking branch cannot deliver what it promises.** New evidence not in either round-1 position: the canonical layout emits no header content at all. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:167-180` renders `<header class="site-header">` wrapping `<nav class="site-nav">` whose entire body is `<slot name="nav">` with a placeholder default and the comment "replace with Header component". The toggle therefore lives in each site's own `Header.astro`, which `## Scope Of The Leaf` names as the surface owned by `brand-identity-wiring`. Adding `[data-testid="mobile-menu-button"]` to the kit reaches no site that is already built, so the blocking branch buys a guaranteed selector only for sites built after both leaves land — while the sites that produced the observed symptom stay unverifiable for exactly as long as this leaf waits. That inverts the leaf's stated outcome.

**The audit already has the pattern for absent structure.** Two per-site checks halt on missing structure or unresolvable evidence rather than deferring to an upstream producer: `checkImageSlotsAndExif` throws `IMAGE_SLOT_MISSING` when a manifest slot's file is absent (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:741`), and the contrast check throws `CONTRAST_BACKGROUND_UNRESOLVED` when the render path yields no usable evidence (`audit-core.ts:823`, `audit-core.ts:942`). Neither makes the audit skill wait on a build-kit change. An unresolvable toggle is the same shape, and treating it otherwise would be the only exception in the check set.

**Amendment to my position.** F1's choice is unchanged. I amend C6's halt semantics to answer the brief's second open question: the check carries two distinct halt reasons under its stable code — one for an unresolvable toggle, one for a geometry invariant violation — so a report distinguishes "this site has no identifiable toggle" from "this site's toggle is off-screen". Same code, separate reasons, matching how `checkImageSlotsAndExif` separates `IMAGE_SLOT_MISSING` from `IMAGE_EXIF_NOT_STRIPPED` within one check.

**Concession retained.** b-C1's marker is worth having. I record it as a recommendation carried to `brand-identity-wiring`, not a precondition here: once the marker exists the toggle-resolution halt becomes unreachable for conformant sites and the geometry invariants gain a guaranteed selector. That is a later improvement to this gate, not a gate on this leaf.
