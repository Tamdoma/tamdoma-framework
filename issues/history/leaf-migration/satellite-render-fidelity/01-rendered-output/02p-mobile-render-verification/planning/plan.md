# Planning Brief

Series: `issues/open/satellite-render-fidelity/SERIES.md` - parent intent, observed gap, series-wide acceptance, series-wide constraints, split rationale, and every sibling leaf. Read there; this brief never restates it.
Phase: `01-rendered-output`
Issue root: `issues/open/satellite-render-fidelity/01-rendered-output/02p-mobile-render-verification/`

## User Intent Snapshot

- Requested change: No blueprint stage renders a built satellite site below desktop width, so mobile-viewport layout breakage reaches the phase-14 human gate undetected.
- Outcome sought: Every network run records a machine-checkable mobile-viewport layout verdict per site, before the human approval gate sees it.
- Why this matters now: see `SERIES.md` `## Series Context`
- Constraints and exclusions: see `## Constraints And Exclusions` below
- Decision trigger: Which layout invariants are machine-checkable from real element bounding boxes, and whether the check lands in the audit core or as a distinct blueprint phase step. Answered by D1.

## Observed Symptom

Sites that passed the full automated audit were visibly broken at a 390px viewport with hamburger toggles pinned flush to the screen edge, header phone CTAs wrapping to two rows, deformed hamburger glyphs, brand wordmarks overlapping the toggle, and horizontal overflow from an unbreakable in-content URL.

## Expected Behavior

The blueprint renders each built site at a mobile viewport and verifies the nav toggle sits inside the viewport with breathing room, brand and CTA and toggle do not overlap or wrap pathologically, the toggle glyph has its intended shape, and there is no horizontal overflow, halting before the human gate.

## Scope Of The Leaf

Audit surfaces:
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - the audit entry point that currently renders desktop-only. Primary edit surface.
- `.claude/skills/test-audit-satellite-network/scripts/check-mobile-render.ts` - new thin wrapper, twinning `check-rendered-contrast.ts`.
- `.claude/skills/test-audit-satellite-network/SKILL.md` - subroutine table row and halt-code validation checklist.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` - check-level, halt-code, and recorded-output coverage.
- `.claude/skills/test-audit-satellite-network/data/audit-report.schema.json` - the check row shape the verdict occupies (read-only unless the row needs a new field).

Browser-core surfaces, admitted by D11:
- `.claude/browser-core/scripts/render.mjs` - the managed-CDP engine that gains the new operation.
- `.claude/browser-core/scripts/browser-core.mjs` - `COMMAND_MAP`, module header op list, usage text.
- `.claude/browser-core/SKILL.md` - operation table.
- `.claude/schemas/browser-pack.schema.yaml` - the `op` enum that pins the canonical operation set.
- `.claude/docs/browser-pack-authoring.md` - authoring doc listing the operations.
- `.claude/browser-core/tests/unit/adapter.test.mjs`, `.claude/browser-core/tests/unit/render.test.mjs` - both assert the command list.

Blueprint and index surfaces:
- `.claude/workspaces/seo/blueprints/satellite-network.md` - the phase contract this step is declared in.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` - declaration-level probe of the new step.
- `.claude/docs/reference-index.md` - the audit-skill and browser-core rows that state check and operation counts.

Sibling boundaries:
- A satellite site `Header.astro` is where the observed breakage appears, and is shared with `brand-identity-wiring`, which is sequential behind this leaf. This leaf changes no header markup; it only asserts about rendered geometry.
- Do not change build-kit layout structure; that is `satellite-layout-uniformity`.

## Non-Goals

- No aesthetic or visual-design judgment in the gate.
- No per-site CSS correction.
- No re-run of previously approved networks.
- No second browser adapter and no advisory (non-halting) check tier.

## Inputs Reviewed

`planning/a.md` (C1-C11, rebuttal rounds 1 and 2), `planning/b.md` (C1-C6, rebuttal rounds 1 and 2), `planning/alignment.yaml` (12 rows: 2 agree, 2 conflict, 8 unmatched, escalation `split`), and the live surfaces listed under `## Grounding Anchors`.

## Deliverables

1. One new managed render operation returning element geometry.
2. A twelfth per-site audit check asserting five layout invariants from real bounding boxes.
3. A declared Blocking phase contract with the stable failure code `MRV-SAT-001`.
4. Mobile form-factor Lighthouse rows alongside the existing desktop rows.
5. Mobile-viewport findings in the per-site audit report.
6. Fixture coverage for every halt code plus a blueprint declaration probe.

## Decisions

### D1 — Where the verification lands

| Source | Decision | Choice | Why | Risk |
| --- | --- | --- | --- | --- |
| a-F1 | Where the verification lands | A twelfth per-site check in the audit core | The check id list, dispatch, wrapper, subroutine and report emission already exist as an extension point | If made a blueprint phase, `expectedPhases` and the fixture handoff phase lock both break and a new skill must pass the shape contract |
| b-F3 | Phase placement | Extend `per-site-audit` | It already owns per-site readiness and halt handling | Adding a phase would widen the blueprint contract |

### D2 — Mobile Lighthouse shape

| Source | Decision | Choice | Why | Risk |
| --- | --- | --- | --- | --- |
| a-F5 | Mobile Lighthouse shape | `form_factor` on recorded rows, desktop floors stay the only gate | `LIGHTHOUSE_SAMPLE_DRIFT` compares a flat slug join that a second pass would break | If mobile rows are appended without a form-factor key, every site halts on sample drift; if desktop floors are applied to mobile scores, every site halts on performance |
| b-F5 | Lighthouse policy | Dual form factors, existing desktop floors only | Geometry remains the mobile layout gate | Mobile score regressions remain informational |

### D3 — Geometry is obtained through one new managed render operation

Ruling on alignment row A2 (a-F2 against b-F2). Add `extract_layout_geometry` to the managed render engine; do not drive the check through the cdp control operations. Evidence: a-C1, a-C2, and slot B's own round-1 concession. The cdp engine attaches to an already-running Chrome through a port file and starts a per-tab daemon, so a check built on it cannot run in a headless network run; the render engine launches its own Chrome per invocation and is the only browser path the audit already uses. Losing option: `open_tab` / `set_viewport` / `eval` through the cdp path, withdrawn by slot B in round 1.

### D4 — Check coverage lives in the audit fixtures; the blueprint test gets a declaration probe

Ruling on alignment row A4 (a-F7 against b-F6). Check rows, halt codes, and recorded-output behavior are covered in `test/run-fixtures.ts`. `test-satellite-network-blueprint.ts` gets a declaration-level assertion only, in the shape its `validateCoordinationRegistry` already uses to probe `audit-core.ts` source. Evidence: a-C9, b-C6, and slot A's round-1 concession that the blueprint test does carry a source-probe pattern. Losing options: executing check assertions inside the blueprint test, and excluding the blueprint test entirely.

### D5 — The leaf ships now; an unresolvable toggle is this check's own halt

Ruling on alignment row A10 (b-F1, contested). The check does not wait on a mobile-toggle marker. It resolves the toggle only through `[data-testid="mobile-menu-button"]` and never infers it from arbitrary buttons; an unresolved selector halts with `MOBILE_TOGGLE_NOT_FOUND`. Evidence: a round-2 finding that `pattern-layout-template.astro` emits no header content at all — its `<nav class="site-nav">` body is `<slot name="nav">` with a placeholder default — so the toggle lives in each site's own `Header.astro` and a kit-level marker reaches no already-built site; plus `checkImageSlotsAndExif` and the contrast check, which both halt on absent structure rather than deferring to an upstream producer. Losing option: b-C1's original predecessor requirement, withdrawn by slot B in round 2. The marker itself is carried to `brand-identity-wiring` as a recommendation, not a precondition.

### D6 — Invariants are ordered so toggle-independent ones still verify today

Cross-row ruling, from the interaction between D5 and D6's halt semantics. D5 as written would halt every currently built site on `MOBILE_TOGGLE_NOT_FOUND` before any other invariant ran, which relocates the blocking branch instead of removing it and leaves the overflow and overlap symptoms unverified. The check therefore evaluates in two stages: first the toggle-independent invariants (document horizontal overflow, brand/CTA pairwise overlap, header control-row count), halting on their violations; then toggle resolution, halting `MOBILE_TOGGLE_NOT_FOUND` when it fails; then the toggle-specific invariants. Neither position stated this ordering; it is the judge's ruling, resting on `## Expected Behavior` listing overflow and overlap independently of toggle placement.

### D7 — The verdict is a hard halt

Adopted from a-F3 (alignment row A5, response `adopt`). `runPerSite` writes `overall_status: 'pass'` as a literal, so a `CheckResult` with `status: 'fail'` cannot influence readiness. Every failing invariant throws `CheckResultHalt`. No third advisory outcome is built; that would be new machinery under a grill-locked `decline_new_stores` posture.

### D8 — Determinism through recorded-output injection

Adopted from a-F4 (alignment row A6, response `adopt`). `mobile_layout_recorded_output` on `AuditHandoff.inputs` with an env twin, a boundary validator, and a sample-drift halt, twinning `contrast_recorded_output` exactly. The fixture runner never launches a browser.

### D9 — One Blocking contract row, code `MRV-SAT-001`

Adopted from a-F6 (alignment row A7, response `adopt`). One Blocking row in the blueprint's Phase Contracts table, enforcer `skill-gate-script`, under the `satellite-design-contrast-carrier` precedent. Not a `handoff-schema` row: the declared enforcer must be able to see the failure.

### D10 — One viewport, five named-constant invariants

Adopted from a-F8 (alignment row A8, response `adopt`). A single 390x844 DPR-3 mobile-emulated pass. Invariants: toggle edge padding at or above `MOBILE_TOGGLE_EDGE_PADDING_MIN_PX` (8); no pairwise intersection among brand, CTA, and toggle rects; header control row count of exactly 1; toggle glyph rendered aspect within 5% of its `viewBox` aspect; `document.documentElement.scrollWidth` at or below the emulated viewport width. Thresholds are named constants in source, never config keys.

### D11 — Evidence format and scope admission

Adopted from b-F4 and both Outside Frames (alignment rows A11, A9, A12, all `adopt`). One `mobile-render-evidence.json` artifact carrying element bounds, viewport dimensions, document scroll width, and per-invariant verdicts, plus one schema-compliant row in `deploy-readiness.json` and the embedded `audit-report.md` referencing it. No parallel report format. The browser-core and reference-index surfaces D3 requires are admitted into `## Scope Of The Leaf` above, because the executor cannot legally touch a path the scope does not name.

## Ground First

- [ ] `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - `perSiteCheckIds`, `runNamedCheck`, `runPerSite`, `checkRenderedContrast`, `loadContrastPages`, `assertContrastSample`, `liveContrastEvidence`, `checkLighthouse`, `failPerSite`. The dispatch, determinism, halt, and report contracts this work extends.
- [ ] `.claude/skills/test-audit-satellite-network/scripts/check-rendered-contrast.ts` - the wrapper shape the new check copies.
- [ ] `.claude/browser-core/scripts/render.mjs` - `launchChromeSession`, `buildChromeLaunchArgs`, `TEXT_STYLE_EXPRESSION`, `buildSelfCheckPayload`, the dispatch pair table. Where the new operation attaches.
- [ ] `.claude/browser-core/scripts/browser-core.mjs` - `COMMAND_MAP` and `buildUsage`. Every operation needs exactly one entry plus the header list.
- [ ] `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` - the existing contrast and Lighthouse fixture writers and the 11-check expectation the work changes to 12.
- [ ] `.claude/workflow/scripts/test-satellite-network-blueprint.ts` - `validateCoordinationRegistry`, for the source-probe pattern the declaration assertion copies.

Cited symbol names are snapshot-relative. Live reality wins; report the difference.

## Execution Packets

### Packet P1 — Add the `extract_layout_geometry` render operation

grade: contract
Basis: D3, D10

#### Context

The audit's only browser path is the managed render engine, which launches its own headless Chrome per invocation. It emits computed text styles today and no element geometry. This packet adds the geometry operation and every declared surface that pins the operation set.

#### Ground first

- [ ] `.claude/browser-core/scripts/render.mjs` - `TEXT_STYLE_EXPRESSION` and its dispatch pair, for the expression and command shape to twin.
- [ ] `.claude/browser-core/scripts/browser-core.mjs` - `COMMAND_MAP` render-engine block.

#### Checklist

- [ ] Add `extract_layout_geometry` to `COMMAND_MAP` in `.claude/browser-core/scripts/browser-core.mjs` with `engine: 'render'` and signature `<html-file|url|-> [--output path] [--width N] [--height N] [--dpr N] [--mobile]`.
- [ ] Add the operation to the module header op list and the usage text in `.claude/browser-core/scripts/browser-core.mjs`.
- [ ] Add the geometry expression and its dispatch pair in `.claude/browser-core/scripts/render.mjs`, returning per-selector viewport-relative rects plus `document.documentElement.scrollWidth`, the emulated viewport width, and the toggle SVG `viewBox` aspect. Before shape: one exported expression constant plus one `['<op>', runner]` dispatch entry per operation. After shape: the same two forms for the new operation, with its own `schemaVersion`, leaving `TEXT_STYLE_EXPRESSION` byte-unchanged.
- [ ] Add the operation to both `commands:` arrays in `.claude/browser-core/scripts/render.mjs` `buildSelfCheckPayload`.
- [ ] Add the operation row to `.claude/browser-core/SKILL.md`.
- [ ] Add the operation to the `op` enum in `.claude/schemas/browser-pack.schema.yaml`.
- [ ] Add the operation to the operation list in `.claude/docs/browser-pack-authoring.md`.
- [ ] Update the asserted command lists in `.claude/browser-core/tests/unit/adapter.test.mjs` and `.claude/browser-core/tests/unit/render.test.mjs`.

#### Constraints

- Do not widen `extract_text_style_evidence`; the contrast boundary validator and every recorded contrast fixture depend on its current record shape.
- Do not add a cdp-path operation and do not introduce a second browser adapter.
- Thresholds do not belong here; this operation reports geometry and takes no verdict.

#### Acceptance

- Clause 1: the operation is registered on every declared surface and the unit suites still pass.
  - Synthesis probe: `cd .claude/browser-core && node --test --test-concurrency=1 "tests/unit/**/*.test.mjs"` — executes today, 118 pass.
  - Gate: the same command, run after the edit.
- Clause 2: the operation self-reports.
  - Synthesis probe: `node .claude/browser-core/scripts/browser-core.mjs --self-check`
  - Gate: the same command; `commands` must list `extract_layout_geometry`.
- Reader-judged clause, leaving this packet `llm-reviewed`: whether the returned record shape is the right API for the check in P2, and whether the operation name matches browser-core's naming convention.

#### Done

`extract_layout_geometry` is a declared render operation on all eight surfaces, the browser-core unit suite is green, and the contrast evidence contract is byte-unchanged.

### Packet P2 — Add the `check-mobile-render` per-site check

grade: contract
Basis: D1, D5, D6, D7, D8, D10, D11
after: P1

#### Context

The per-site audit runs eleven checks through one id list and one dispatch, each throwing on failure because `runPerSite` writes `overall_status: 'pass'` unconditionally. This packet adds the twelfth, with the contrast check's determinism pattern and the two-stage invariant order D6 requires.

#### Ground first

- [ ] `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - `perSiteCheckIds`, `runNamedCheck`, `checkRenderedContrast`, `loadContrastPages`, `assertContrastSample`, `liveContrastEvidence`.
- [ ] `.claude/skills/test-audit-satellite-network/data/audit-report.schema.json` - the required check-row fields.

#### Checklist

- [ ] Append `check-mobile-render` to `perSiteCheckIds` in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, after `check-rendered-contrast`.
- [ ] Add the check body in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` evaluating stage one (document horizontal overflow, brand/CTA pairwise overlap, header control-row count), then toggle resolution through `[data-testid="mobile-menu-button"]` only, then stage two (toggle edge padding, toggle pairwise overlap, glyph aspect).
- [ ] Add the named threshold constants in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: viewport 390x844, DPR 3, `MOBILE_TOGGLE_EDGE_PADDING_MIN_PX` 8, glyph aspect tolerance 0.05, header control row count 1.
- [ ] Add `mobile_layout_recorded_output` to `AuditHandoff.inputs` in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` with an env twin matching `CONTRAST_TEST_RECORDED_OUTPUT`, a boundary validator matching `validTextStyleEvidenceRecord`, and a `MOBILE_LAYOUT_SAMPLE_DRIFT` halt.
- [ ] Add the halt codes `MOBILE_HORIZONTAL_OVERFLOW`, `MOBILE_HEADER_OVERLAP`, `MOBILE_TOGGLE_NOT_FOUND`, `MOBILE_TOGGLE_OFFSCREEN`, `MOBILE_TOGGLE_ASPECT_INVALID`, `MOBILE_LAYOUT_SAMPLE_DRIFT` in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`.
- [ ] Emit `mobile-render-evidence.json` and one schema-compliant check row referencing it, from `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`.
- [ ] Create `.claude/skills/test-audit-satellite-network/scripts/check-mobile-render.ts` as a thin wrapper copying `check-rendered-contrast.ts`.
- [ ] Add the subroutine row and the halt codes to the validation checklist in `.claude/skills/test-audit-satellite-network/SKILL.md`.
- [ ] Add pass, per-halt-code, and recorded-output fixture cases in `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, including the 11-to-12 check-count expectation and an absent-toggle case asserting a hard halt.

#### Constraints

- Never infer the toggle from an arbitrary button; only `[data-testid="mobile-menu-button"]` resolves it.
- No advisory or non-halting outcome tier.
- No config keys for any threshold.
- No header markup and no per-site CSS edits.

#### Acceptance

- Clause 1: every halt code and the recorded-output path are covered and the suite is green.
  - Synthesis probe: `bun run test:audit-satellite-network` — executes today, exit 0.
  - Gate: the same command, run after the edit.
- Clause 2: the fixture run launches no browser.
  - Synthesis probe: `bun run test:audit-satellite-network` — the existing contrast fixtures already prove the recorded-output path is browser-free.
  - Gate: the same command; the recorded-output case must pass with no Chrome process.
- Reader-judged clause, leaving this packet `llm-reviewed`: whether the stage-one/stage-two split matches D6, and whether the evidence JSON field names match the report row.

#### Done

`check-mobile-render` is the twelfth per-site check, every halt code has a fixture, and `bun run test:audit-satellite-network` is green.

### Packet P3 — Mobile form-factor Lighthouse rows

grade: contract
Basis: D2

#### Context

`checkLighthouse` compares a flat slug join against the sampled page files and halts `LIGHTHOUSE_SAMPLE_DRIFT` on any difference, so a second pass over the same slugs fails immediately unless recorded rows carry a form factor.

#### Ground first

- [ ] `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - `checkLighthouse`, `runLighthouse`, `sampledPageFiles`, `LighthouseRecordedOutput`.

#### Checklist

- [ ] Add `form_factor: 'desktop' | 'mobile'` to `LighthouseRecordedOutput['pages'][number]` in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`.
- [ ] Compare sample drift per form factor in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `checkLighthouse`. Before shape: one flat slug join compared against the sample. After shape: one join per form factor, each compared against the same sample.
- [ ] Run the mobile form-factor pass in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `runLighthouse` alongside the existing desktop pass.
- [ ] Apply `lighthouse_floors` to desktop rows only in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`; record mobile scores without floor-checking them.
- [ ] Add a dual-form-factor fixture and keep the existing `LIGHTHOUSE_SAMPLE_DRIFT` fixture halting, in `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`.

#### Constraints

- No new config key for mobile floors.
- Mobile scores stay informational; geometry is the gate.

#### Acceptance

- Clause 1: dual form factors record without drift and the existing drift fixture still halts.
  - Synthesis probe: `bun run test:audit-satellite-network` — executes today, exit 0.
  - Gate: the same command, run after the edit.
- Reader-judged clause, leaving this packet `llm-reviewed`: whether recorded fixtures written before this change need a `form_factor` backfill or a default.

#### Done

Both form factors record, drift is compared per form factor, desktop floors are unchanged, and the suite is green.

### Packet P4 — Declare the phase contract and its blueprint probe

grade: contract
Basis: D4, D9
after: P2

#### Context

The blueprint's Phase Contracts Blocking table is where a check-enforced gate is declared; `satellite-design-contrast-carrier` is the precedent. The blueprint test probes `audit-core.ts` source through `validateCoordinationRegistry` and never invokes it.

#### Ground first

- [ ] `.claude/workspaces/seo/blueprints/satellite-network.md` - the Phase Contracts Blocking table and the `satellite-design-contrast-carrier` row.
- [ ] `.claude/workflow/scripts/test-satellite-network-blueprint.ts` - `validateCoordinationRegistry` and its `includesAll` probe form.

#### Checklist

- [ ] Add one Blocking row with failure code `MRV-SAT-001`, enforcer `skill-gate-script`, phase `per-site-audit`, in `.claude/workspaces/seo/blueprints/satellite-network.md`.
- [ ] Add a declaration-level assertion in `.claude/workflow/scripts/test-satellite-network-blueprint.ts` probing `audit-core.ts` source for `check-mobile-render` and `MRV-SAT-001`, in the `includesAll` form the file already uses.

#### Constraints

- Do not add a blueprint phase, do not touch `expectedPhases`, and do not touch the fixture handoff phase lock.
- Do not add executing check assertions to the blueprint test.
- Do not file this as a `handoff-schema` `PCC-SAT` row.

#### Acceptance

- Clause 1: the blueprint test and the contract verifier both pass with the new row declared.
  - Synthesis probe: `bun run test:satellite-network-blueprint && bun run contracts:verify` — both execute today, exit 0.
  - Gate: the same command, run after the edit.
- Reader-judged clause, leaving this packet `llm-reviewed`: whether the row's wording matches the Blocking table's existing column conventions.

#### Done

`MRV-SAT-001` is a declared Blocking contract, the blueprint test asserts the step and the code, and both commands are green.

### Packet P5 — Reconcile the reference index

grade: contract
Basis: D11
after: P1, P2

#### Context

The reference index states the audit skill runs 11 quality-gate checks and that the browser-pack schema defines the canonical set of 29 browser-core operations. P1 and P2 make both counts stale.

#### Ground first

- [ ] `.claude/docs/reference-index.md` - the audit-skill row and the browser-pack schema row.

#### Checklist

- [ ] Update the audit-skill check count in `.claude/docs/reference-index.md` from 11 to 12.
- [ ] Update the browser-core operation count in `.claude/docs/reference-index.md` from 29 to 30.
- [ ] Add the `check-mobile-render.ts` wrapper row to `.claude/docs/reference-index.md`, in the form the `check-rendered-contrast.ts` row uses.

#### Constraints

- Index rows only; no other doc is in scope for this packet.

#### Acceptance

- Clause 1: the drift audit reports no new drift.
  - Synthesis probe: `bun run docs:audit-drift` — executes today, exit 0.
  - Gate: the same command, run after the edit.
- Reader-judged clause, leaving this packet `llm-reviewed`: whether the new wrapper row's description matches the index's row conventions.

#### Done

The index states 12 checks and 30 operations, carries the new wrapper row, and `bun run docs:audit-drift` is green.

## Constraints And Exclusions

Do not scope this to the header only, do not encode aesthetic or visual-design judgment into the gate, do not fix it by hand-correcting per-site CSS, and do not retroactively re-run previously approved networks. Do not change header markup — the mobile-toggle marker belongs to `brand-identity-wiring`. Do not change build-kit layout structure — that is `satellite-layout-uniformity`. Do not create `.claude/docs/operations.md`.

## Verification

- `bun run test:audit-satellite-network` — check rows, halt codes, recorded-output determinism, Lighthouse form factors.
- `bun run test:satellite-network-blueprint` — the phase-contract declaration probe.
- `cd .claude/browser-core && node --test --test-concurrency=1 "tests/unit/**/*.test.mjs"` — the operation registration.
- `bun run contracts:verify` and `bun run docs:audit-drift` — contract ownership and index drift.
- `bun run quality:maintainer:diff` mid-cycle, at the scope the changed surfaces owe.
- Walk-through: run the per-site audit against a fixture site whose header has a toggle 0px from the viewport edge; expect a halt carrying `MRV-SAT-001` / `MOBILE_TOGGLE_OFFSCREEN` and a `mobile-render-evidence.json` recording the toggle rect and the violated invariant.

## Acceptance Criteria

A full network run renders each site at 390x844 DPR 3 and records a machine-checkable layout verdict in the per-site audit report. A site with horizontal overflow, header overlap, a pathological control-row count, an off-screen toggle, or a deformed toggle glyph halts with `MRV-SAT-001` and its specific detail code before the human gate. A site with no resolvable `[data-testid="mobile-menu-button"]` halts with `MOBILE_TOGGLE_NOT_FOUND` only after the toggle-independent invariants have been evaluated. The verification is a declared Blocking phase contract. Lighthouse records both form factors with desktop floors unchanged. Fixtures cover every halt code and the blueprint test asserts the declaration.

## Done Means

All five packets are complete, the five verification commands above are green, and the reference index carries no new drift.

## Risks And Open Questions

- R1: `bun run browser-core:test` currently fails in its integration suite on a pre-existing key-order assertion in `tests/integration/render.parity.test.mjs`, unrelated to this leaf. P1 therefore gates on the unit suite. If the integration suite is repaired first, promote it into P1's gate.
- R2: Until `brand-identity-wiring` lands the toggle marker, every site halts on `MOBILE_TOGGLE_NOT_FOUND` after its toggle-independent invariants are checked. That is the intended signal, not a defect, but it means the toggle-specific invariants get no production exercise until that leaf ships.
- R3: Recorded Lighthouse fixtures written before P3 carry no `form_factor`. P3 must decide backfill versus default; the packet names it as its reader-judged clause.

## Grounding Anchors

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - check registration, dispatch, halt semantics, `overall_status` literal, contrast determinism, Lighthouse drift comparison.
- `.claude/skills/test-audit-satellite-network/scripts/check-rendered-contrast.ts` - the wrapper shape the new check copies.
- `.claude/skills/test-audit-satellite-network/data/audit-report.schema.json` - required check-row fields.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` - where check-level and halt-code coverage lives.
- `.claude/browser-core/scripts/browser-core.mjs` - `COMMAND_MAP` and the cdp/render engine split.
- `.claude/browser-core/scripts/cdp-core.mjs` - attach-to-running-Chrome connection model.
- `.claude/browser-core/scripts/render.mjs` - managed headless Chrome launch and the text-style evidence expression.
- `.claude/schemas/browser-pack.schema.yaml` - the `op` enum pinning the operation set.
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` - the header slot that emits no nav content.
- `.claude/skills/dev-build-astro/kit/typed-header-template.astro`, `typed-mobile-nav-template.astro` - searched for a toggle marker; none present.
- `.claude/workspaces/seo/blueprints/satellite-network.md` - phase list and the Phase Contracts Blocking table.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` - `validateCoordinationRegistry` source-probe pattern.
- `.claude/docs/reference-index.md` - the audit-skill and browser-pack schema rows.

## Doc/Code Tensions

- `.claude/docs/reference-index.md` states the audit skill runs 11 quality-gate checks and the browser-pack schema defines 29 browser-core operations. Both match live code today and both go stale with this work; P5 owns the reconciliation.
- The original `## Deliverables` item 6 assigned check and report coverage to `test-satellite-network-blueprint.ts`. That file probes `audit-core.ts` source but never invokes it. Live code won: D4 splits declaration coverage there from execution coverage in `test/run-fixtures.ts`.
- `.claude/browser-core/tests/integration/render.parity.test.mjs` fails on a key-order assertion in the current tree, independent of this leaf. Recorded as R1.
- `issues/precedents.md` is absent, so the precedent-book tiebreak step carries no obligation and no precedent entry was written for D3, D5, or D6.

## Addendum Log

- 2026-08-24: materialized as leaf `mobile-render-verification` of series `satellite-render-fidelity` from consolidated seed `issues/open/mobile-render-verification.md`; grill resolved with strict defaults (smallest_safe_change_bias yes, decline_new_stores yes, park_on_doubt yes).
- 2026-08-24: alignment matcher classified 12 rows (2 agree, 2 conflict, 8 unmatched) and recorded escalation `split`, moving the leaf from the unified lane to the split planning lane at rebuttal round 1.
- 2026-08-24: fork `b-F1` — "require a canonical `[data-testid=\"mobile-menu-button\"]` toggle containing exactly one SVG glyph before implementing this leaf", against slot A's "an unresolvable toggle is one of the check's own failure conditions". Consequence: blocking would leave every already-built site unverified, because `pattern-layout-template.astro` emits no header content and a kit-level marker reaches no built site. Disposition: resolved in round 2 by D5; slot B withdrew the predecessor requirement and both slots adopted the halt. The temporary `## Frozen Fork Brief - b-F1` section is replaced by this entry.
- 2026-08-24: planning synthesis. Tiebreak chain applied in order — grill-locked answers governed D7 and D10 (`decline_new_stores` refused an advisory tier and threshold config keys); `issues/precedents.md` is absent, so that step carried its fail-closed default and no precedent entry was appended. D6 is a judge ruling on a cross-row interaction neither position stated. `## Scope Of The Leaf` widened per D11 to admit the browser-core and reference-index surfaces D3 requires.
