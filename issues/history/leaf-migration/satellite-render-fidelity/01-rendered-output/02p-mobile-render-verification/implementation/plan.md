# Implementation Brief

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

### D3 — Packet scheduling follows live producer-consumer boundaries

Use five packets with `P2 after P1`, `P3 after P2`, `P4 after P2`, and final reconciliation `P5 after P1, P2, P3, P4`. This resolves b-F1/b-C1: `P2` and `P3` both edit `audit-core.ts` and `perSiteHandoff`, while `P5` verifies the completed count and documentation join. Losing option: omit P3 ordering or treat shared-file edits as safely parallel.

### D4 — Browser-core measures geometry through operation-specific mobile plumbing

Implement one policy-free `extract_layout_geometry` render operation with `LayoutGeometryOptions`, `normalizeLayoutGeometryOptions`, `flagsToLayoutGeometryOptions`, `extractLayoutGeometry`, and `runLayoutGeometryCommand`. `--mobile` affects only this operation’s `Emulation.setDeviceMetricsOverride`; existing render and text-style paths remain unchanged. Its versioned output contains viewport metrics, document scroll width, and semantic header element records with finite rectangles and SVG glyph metadata. This resolves b-F2/b-C2, a-F7/a-C7, a-F8/a-C8, and b-F5/b-C6. Losing option: put satellite thresholds in browser-core, alter `TEXT_STYLE_EXPRESSION`, or add a CDP adapter.

### D5 — The audit registers the check and fixtures inject complete recorded geometry

Add `check-mobile-render` to `perSiteCheckIds` and `runNamedCheck`, then wire valid `mobile_layout_recorded_output` through both `perSiteHandoff` and `canonicalPerSiteHandoff`. The check identifies the toggle only by `[data-testid="mobile-menu-button"]`; brand and CTA candidates come from measured header anchors using the canonical typed-nav classes, the root-link brand, and telephone CTA semantics. This resolves a-F1/a-C1, a-F6/a-C6, and the fixture half of b-F4/b-C4. Losing option: rely on `genericCheckResult` or let fixtures invoke Chrome.

### D6 — Mobile evidence is validated once, persisted before policy, and mapped deterministically

Validate the exact versioned geometry boundary, finite rectangles, fixed 390x844 DPR-3 mobile viewport, and expected home route before policy. Malformed evidence halts `MOBILE_LAYOUT_SAMPLE_DRIFT`; subsequent first-failure order is overflow, brand/CTA overlap or invalid control-row count, toggle absence, toggle bounds, toggle overlap, then glyph aspect. Header structure and toggle overlap use `MOBILE_HEADER_OVERLAP`; edge failures use `MOBILE_TOGGLE_OFFSCREEN`. Write normalized `mobile-render-evidence.json` before selecting the halt and store `mobile-render-evidence.json` as a readiness-relative evidence path so it survives the failed-directory rename. This resolves b-F3/b-C3 and b-F4/b-C4. Losing option: default malformed evidence, add new halt codes, or record an absolute pre-rename path.

### D7 — Lighthouse identity is the exact ordered `(path, form_factor)` set

Parse recorded Lighthouse JSON once through a boundary validator. Require one `desktop` row followed by one `mobile` row per sampled path, rejecting missing, duplicate, reordered, unknown, or malformed rows as `LIGHTHOUSE_SAMPLE_DRIFT`. Run desktop with Lighthouse's `--preset=desktop`, run mobile with `--emulated-form-factor=mobile`, apply floors only to desktop rows, and return an explicit `check-lighthouse` result whose details persist both rows. Derive contrast fixture paths from desktop rows only. This resolves a-F2/a-C2, a-F3/a-C3, and b-F4/b-C5. Losing option: infer a legacy default, compare path-only joins, or leave live dual rows in memory without report evidence.

### D8 — P4 owns one standalone stable-source declaration probe

Add the Blocking row to `satellite-network.md`. Add a standalone `Result` validator to the blueprint test’s top-level result list, probing `audit-core.ts` for `check-mobile-render` and the blueprint for `MRV-SAT-001` and `check-mobile-render`. This resolves a-F4/a-C4, a-F5/a-C5, and b-F5/b-C7. Losing option: place the probe in `validateCoordinationRegistry`, require `MRV-SAT-001` in audit-core, or read `issues/open/**`.

### D9 — P5 reconciles every existing documentation surface that becomes stale

Update the reference-index check and operation counts, add rows for the wrapper and validation subroutine, and add all six mobile halt-code fixtures to `kit/quickref.md`. This resolves a-F8/a-C9 and the documentation part of b-F5/b-C6. Losing option: update counts and the wrapper row only, leaving the canonical subroutine and executable halt-code references incomplete.

### D10 — P2 remains one packet

Keep dispatch, policy, evidence persistence, wrapper, subroutine contract, skill registration, and fixtures under one audit-suite gate. The round-2 verification-boundary evidence shows that registering the check immediately changes the sole pass-case count assertion and causes every per-site case to consume the new recorded input; splitting after registration leaves no independently green boundary, while splitting before registration ships inert code. This resolves frozen a-F9/a-C10 against b-F1/b-C1 and the recorded b-C10/b-F1 position. Losing option: split P2 into P2a/P2b at file or checklist size boundaries.

## Execution Packets

### Packet P1 — Add the managed layout-geometry operation

grade: contract  
Basis: D4

#### Context

Browser-core already owns managed Chrome launch, source loading, viewport emulation, evaluation, operation dispatch, and self-check publication. Add one measurement operation without changing existing render behavior.

#### Ground first

- [ ] Read `.claude/browser-core/scripts/render.mjs` symbols `normalizeRenderOptions`, `withRenderSession`, `TEXT_STYLE_EXPRESSION`, `flagsToTextStyleOptions`, `runTextStyleCommand`, `sourceCommandHandlers`, and `buildSelfCheckPayload`. (Basis: D4)
- [ ] Read `.claude/browser-core/scripts/browser-core.mjs` symbols `COMMAND_MAP` and `buildUsage`. (Basis: D4)
- [ ] Read `.claude/browser-core/tests/unit/adapter.test.mjs` and `.claude/browser-core/tests/unit/render.test.mjs` command-list and normalizer assertions. (Basis: D4)

#### Checklist

- [ ] In `.claude/browser-core/scripts/render.mjs`, add `LayoutGeometryOptions` and `normalizeLayoutGeometryOptions`. Reuse normalized width, height, DPR, wait, timeout, and channel values, add a boolean `mobile`, and leave `normalizeRenderOptions`, `renderHtml`, `normalizeTextStyleOptions`, and their two existing `mobile: false` metrics calls unchanged. (Basis: D4)
- [ ] In `.claude/browser-core/scripts/render.mjs`, add a private `LAYOUT_GEOMETRY_EXPRESSION` returning `schemaVersion: '1.0.0'`, `{ width, height, deviceScaleFactor, mobile }`, `documentScrollWidth`, and `headerElements`. Each element record must include tag, class names, test id, href, aria label, finite `{ x, y, width, height, right, bottom }`, and descendant SVG records with finite rects plus positive `viewBoxAspect` when defined. (Basis: D4)
- [ ] In `.claude/browser-core/scripts/render.mjs`, add `extractLayoutGeometry` beside `extractTextStyleEvidence`. Use one `withRenderSession`, one device-metrics override, and one evaluation. `--mobile` must set `mobile: true`; do not add touch emulation or verdict logic. (Basis: D4)
- [ ] In `.claude/browser-core/scripts/render.mjs`, add `flagsToLayoutGeometryOptions`, `runLayoutGeometryCommand`, the `sourceCommandHandlers` entry, `USAGE` operation line, and `extract_layout_geometry` in both `buildSelfCheckPayload` command arrays. (Basis: D4)
- [ ] In `.claude/browser-core/scripts/browser-core.mjs`, add `extract_layout_geometry` to the module operation list and `COMMAND_MAP` with engine `render` and signature `<html-file|url|-> [--output path] [--width N] [--height N] [--dpr N] [--mobile]`. (Basis: D4)
- [ ] In `.claude/browser-core/SKILL.md`, add the canonical operation row with the same signature and policy-free measurement purpose. (Basis: D4)
- [ ] In `.claude/schemas/browser-pack.schema.yaml`, add only `extract_layout_geometry` to the canonical `op` enum. (Basis: D4)
- [ ] In `.claude/docs/browser-pack-authoring.md`, add `extract_layout_geometry` to the canonical operation list. Preserve the existing Agent Markdown heading and table structure. (Basis: D4)
- [ ] In `.claude/browser-core/tests/unit/adapter.test.mjs`, add the operation to the complete command list, render-engine list, help assertion, and self-check assertion. (Basis: D4)
- [ ] In `.claude/browser-core/tests/unit/render.test.mjs`, cover geometry option defaults, explicit mobile mode, invalid viewport/DPR rejection, and render self-check publication. (Basis: D4)

#### Constraints

- Preserve `TEXT_STYLE_EXPRESSION` and `extract_text_style_evidence` behavior byte-for-byte. (Basis: D4)
- Do not add satellite thresholds, halt codes, selector policy, a CDP operation, or another adapter. (Basis: D4)
- Apply Advisory Tier 1 complexity, readability, nesting, function-size, DRY, dead-code, and simple-design checks to changed JavaScript functions. These remain advisory unless they expose a contract regression. (Basis: D4)
- Keep the unit-suite gate. Do not substitute `bun run browser-core:test`; its integration parity test is pre-existing red. (Basis: D4)

#### Acceptance

- Clause 1: the operation, option normalizer, and existing render regressions are covered. (Basis: D4)
  - Synthesis probe: `cd .claude/browser-core && node --test --test-concurrency=1 "tests/unit/**/*.test.mjs"`
  - Gate: `cd .claude/browser-core && node --test --test-concurrency=1 "tests/unit/**/*.test.mjs"`
- Clause 2: both adapter and render self-checks publish the operation. (Basis: D4)
  - Synthesis probe: `node .claude/browser-core/scripts/browser-core.mjs --self-check`
  - Gate: `node .claude/browser-core/scripts/browser-core.mjs --self-check`
  - The resulting adapter and nested render command lists must contain `extract_layout_geometry`.

#### Done

`extract_layout_geometry` is registered on every canonical browser-core surface, its geometry-only mobile plumbing is covered by the unit suite, and existing render operations are unchanged.

### Packet P2 — Add the twelfth per-site mobile-render check

grade: contract  
Basis: D1, D4, D5, D6, D10  
after: P1

#### Context

The audit must register, execute, persist, and fixture the check as one unit. Its recorded-output path keeps fixtures browser-free, and its relative evidence path must remain valid after `08-audit` is renamed on failure.

#### Ground first

- [ ] Read `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` symbols `AuditHandoff`, `CheckResultHalt`, `runNamedCheck`, `runPerSiteStrict`, `failPerSite`, `failureChecks`, `checkRenderedContrast`, `loadContrastPages`, `perSiteCheckIds`, and `renderReport`. (Basis: D1, D5, D6)
- [ ] Read `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` symbols `writeContrastFixture`, `perSiteHandoff`, `canonicalPerSiteHandoff`, pass-case count assertion, and failure-directory fixtures. (Basis: D5, D6, D10)
- [ ] Read `.claude/skills/test-audit-satellite-network/data/audit-report.schema.json` required check-row fields. This file remains read-only unless those fields cannot represent the row. (Basis: D1)
- [ ] Read `.claude/skills/test-audit-satellite-network/scripts/check-rendered-contrast.ts` and `subroutines/validation/check-rendered-contrast.md` for wrapper and subroutine shapes. (Basis: D5)

#### Checklist

- [ ] In `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, add named constants for viewport 390x844, DPR 3, edge padding 8px, glyph-aspect tolerance 0.05, and expected header control-row count 1. Add no config fields. (Basis: D1, D6)
- [ ] In `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, define the exact versioned mobile geometry and normalized evidence types. Add specific validators requiring finite rectangles, positive dimensions and glyph aspect where present, the fixed mobile viewport, and valid header-element arrays. Parse recorded JSON once at this boundary. (Basis: D4, D6)
- [ ] In `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, add `mobile_layout_recorded_output?: string` to `AuditHandoff.inputs` and support `MOBILE_LAYOUT_TEST_RECORDED_OUTPUT` as its environment twin. Missing input invokes browser-core once against `dist/index.html` with `extract_layout_geometry --width 390 --height 844 --dpr 3 --mobile`; malformed or mismatched output halts `MOBILE_LAYOUT_SAMPLE_DRIFT`. (Basis: D4, D5, D6)
- [ ] In `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, resolve brand candidates from `.typed-nav__brand` then the root-link header anchor, CTA candidates from `.typed-nav__cta` and `tel:` header links, and the toggle only from test id `mobile-menu-button`. Never select an arbitrary button as the toggle. (Basis: D5)
- [ ] In `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, evaluate five invariant verdicts: document overflow, header-element overlap, brand/CTA control-row count, toggle edge padding, and toggle glyph aspect. Evaluate overflow, brand/CTA overlap, and row count before toggle resolution. After resolving the test-id toggle, evaluate toggle-inclusive overlap, edge padding, and glyph aspect. Record toggle-dependent verdicts as `not_evaluated` when the toggle is absent, while the missing marker remains `MOBILE_TOGGLE_NOT_FOUND`, not an advisory outcome. (Basis: D1, D5, D6)
- [ ] In `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, map first failures in this order: `MOBILE_LAYOUT_SAMPLE_DRIFT`, `MOBILE_HORIZONTAL_OVERFLOW`, `MOBILE_HEADER_OVERLAP` for brand/CTA overlap or control-row count, `MOBILE_TOGGLE_NOT_FOUND`, `MOBILE_TOGGLE_OFFSCREEN`, `MOBILE_HEADER_OVERLAP` for toggle overlap, and `MOBILE_TOGGLE_ASPECT_INVALID`. Throw `CheckResultHalt` for every policy failure. (Basis: D1, D6)
- [ ] In `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, write normalized `mobile-render-evidence.json` under `site_audit_dir` before selecting the policy halt. Include route, viewport, measured geometry, all five verdicts, and the selected detail code. Use `mobile-render-evidence.json` as the check row’s relative `evidence_paths` entry. (Basis: D6)
- [ ] In `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, append `check-mobile-render` after `check-rendered-contrast` in `perSiteCheckIds` and return `checkMobileRender(...)` from `runNamedCheck` before the generic fallback. (Basis: D1, D5, D10)
- [ ] Create `.claude/skills/test-audit-satellite-network/scripts/check-mobile-render.ts` as the same thin `runCli` wrapper shape as `check-rendered-contrast.ts`. (Basis: D1, D5)
- [ ] Create `.claude/skills/test-audit-satellite-network/subroutines/validation/check-mobile-render.md` with purpose, inputs, output evidence, fixed viewport, five invariants, and all six settled halt codes. (Basis: D1, D5, D6)
- [ ] In `.claude/skills/test-audit-satellite-network/SKILL.md`, add the validation subroutine row and name the six mobile halt codes in the executable-coverage checklist. Preserve Agent Markdown table and heading structure. (Basis: D1, D5, D6)
- [ ] In `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, add `writeMobileLayoutFixture` and wire its path through both `perSiteHandoff` and `canonicalPerSiteHandoff` by default. (Basis: D5, D10)
- [ ] In `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, change the sole successful per-site count assertion from 11 to 12 and assert that the twelfth row is `check-mobile-render` with `mobile-render-evidence.json`. (Basis: D1, D5, D10)
- [ ] In `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, add one passing case, malformed/non-finite evidence cases, and independent cases for all six halt codes. Assert one schema-compliant failing row and the fixed precedence when multiple defects coexist. (Basis: D5, D6, D10)
- [ ] In `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, add pass and failure assertions resolving the evidence path relative to both `08-audit/deploy-readiness.json` and `08-audit.failed.event-0/deploy-readiness.json`. (Basis: D6)

#### Constraints

- No advisory or non-halting audit tier, threshold config, fallback selector for the toggle, header/CSS edit, or build-kit layout edit. (Basis: D1, D5, D6)
- Keep `.claude/skills/test-audit-satellite-network/data/audit-report.schema.json` unchanged when the existing row shape validates. (Basis: D1)
- Apply Advisory Tier 1 standards to changed TypeScript functions and Agent Markdown standards to the skill and subroutine. Prefer small pure geometry and verdict helpers inside the authorized file over one high-complexity check function. (Basis: D5, D6)

#### Acceptance

- Clause 1: dispatch, the twelve-check pass path, recorded-output injection, and every halt code are covered. (Basis: D1, D5, D10)
  - Synthesis probe: `bun run test:audit-satellite-network`
  - Gate: `bun run test:audit-satellite-network`
  - The suite must assert twelve rows, explicit `runNamedCheck` behavior, and non-empty recorded mobile input in both fixture handoff builders.
- Clause 2: normalized evidence remains resolvable after success and failure serialization. (Basis: D6)
  - Synthesis probe: `bun run test:audit-satellite-network`
  - Gate: `bun run test:audit-satellite-network`
  - The suite must resolve `mobile-render-evidence.json` from both readiness-directory shapes and validate its five verdict entries.

#### Done

The twelfth check runs through explicit dispatch, fixtures remain browser-free, every settled halt has coverage, and mobile evidence survives both readiness paths.

### Packet P3 — Record and validate dual-form-factor Lighthouse rows

grade: contract  
Basis: D2, D3, D7  
after: P2

#### Context

Lighthouse and contrast fixtures share `perSiteHandoff`. Dual Lighthouse rows therefore require exact form-factor identity and desktop-only contrast sample derivation in the same packet.

#### Ground first

- [ ] Read `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` symbols `LighthouseRecordedOutput`, `checkLighthouse`, `runLighthouse`, `sampledPageFiles`, `runNamedCheck`, and `score`. (Basis: D2, D7)
- [ ] Read `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` symbols `writeLighthouseFixture`, `lighthouseRecorded`, `perSiteHandoff`, `writeContrastFixture`, and current Lighthouse fixtures. (Basis: D3, D7)

#### Checklist

- [ ] In `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, add required `form_factor: 'desktop' | 'mobile'` to each `LighthouseRecordedOutput` page row. (Basis: D2, D7)
- [ ] In `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, add a recorded-output boundary parser validating the pages array, path, form factor, and finite score fields. Read recorded JSON as an object, parse once, and reject missing or unknown form factors without a default. (Basis: D7)
- [ ] In `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, construct expected identity as `sampled paths × [desktop, mobile]` in path order and compare the exact ordered `(path, form_factor)` sequence. Reject duplicate, missing, reordered, and extra pairs as `LIGHTHOUSE_SAMPLE_DRIFT`. (Basis: D2, D7)
- [ ] In `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, change `runLighthouse` to emit a desktop row using Lighthouse's `--preset=desktop` and a mobile row using `--emulated-form-factor=mobile` for each sampled path, in that order. (Basis: D2, D7)
- [ ] In `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, apply `lighthouse_floors` only to rows whose form factor is `desktop`. Return an explicit passing `check-lighthouse` row whose stable JSON details include both validated form-factor rows, and return it from `runNamedCheck`. (Basis: D2, D7)
- [ ] In `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, update `writeLighthouseFixture` and `lighthouseRecorded` to write explicit desktop/mobile pairs. Backfill all authored fixtures; add no runtime legacy default. (Basis: D7)
- [ ] In `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, derive `samplePaths` for `writeContrastFixture` from desktop rows only. (Basis: D3, D7)
- [ ] In `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, add cases for exact dual-row acceptance, missing `form_factor`, duplicate pair, missing pair, reordered pair, unknown form factor, desktop floor failure, and below-floor mobile success. Assert the passing readiness row records both form factors. (Basis: D2, D7)

#### Constraints

- Add no mobile floor or other config key. Mobile scores are informational and geometry remains the mobile layout gate. (Basis: D2)
- Do not default legacy rows to desktop or infer form factor from row position. (Basis: D7)
- Apply Advisory Web Performance measurements only as reported information; do not convert its Lighthouse baseline into a new blocking threshold. Apply Advisory Tier 1 standards to changed TypeScript. (Basis: D2, D7)

#### Acceptance

- Clause 1: exact pair identity, boundary rejection, score persistence, and desktop-only floors are covered. (Basis: D2, D7)
  - Synthesis probe: `bun run test:audit-satellite-network`
  - Gate: `bun run test:audit-satellite-network`
- Clause 2: the serialized P2/P3 fixture join preserves contrast sampling. (Basis: D3, D7)
  - Synthesis probe: `bun run test:audit-satellite-network`
  - Gate: `bun run test:audit-satellite-network`
  - Existing contrast pass and drift fixtures must remain green with desktop-only `samplePaths`.

#### Done

Every sampled path has validated desktop and mobile rows, only desktop scores gate, both rows appear in readiness details, and contrast fixtures retain one path per slug.

### Packet P4 — Declare and probe the Blocking contract

grade: contract  
Basis: D1, D8  
after: P2

#### Context

The blueprint owns the contract code. Audit-core owns the executable check id. The blueprint test must verify both stable sources without using the coordination registry or mutable issue state.

#### Ground first

- [ ] Read `.claude/workspaces/seo/blueprints/satellite-network.md` `Phase Contracts` Blocking table and `satellite-design-contrast-carrier`. (Basis: D1, D8)
- [ ] Read `.claude/workflow/scripts/test-satellite-network-blueprint.ts` symbols `includesAll`, `assertResult`, `validateCoordinationRegistry`, `run`, and the top-level results array. (Basis: D8)

#### Checklist

- [ ] In `.claude/workspaces/seo/blueprints/satellite-network.md`, add one Blocking row: id `satellite-mobile-render-verification`, produced by `per-site-build`, consumed by `per-site-audit`, enforcer and block kind `skill-gate-script`, target `check-mobile-render`, failure code `MRV-SAT-001`, and evidence `.claude/skills/test-audit-satellite-network/scripts/check-mobile-render.ts`. (Basis: D1, D8)
- [ ] In `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, add standalone `validateMobileRenderContract(): Result`. Read `audit-core.ts` and `satellite-network.md` separately; require `check-mobile-render` in audit-core and require `satellite-mobile-render-verification`, `check-mobile-render`, and `MRV-SAT-001` in the blueprint. (Basis: D8)
- [ ] In `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, add `validateMobileRenderContract()` to `run`’s top-level results array so it prints its own PASS/FAIL line. Do not add a `validateCoordinationRegistry` branch. (Basis: D8)

#### Constraints

- Do not add a blueprint phase, touch `expectedPhases`, change the fixture handoff phase lock, or create a `PCC-SAT` handoff-schema row. (Basis: D1)
- Do not add `MRV-SAT-001` to audit-core or make the test read `issues/open/**`. (Basis: D8)
- Preserve Agent Markdown table structure and machine-parsed contract wording. (Basis: D8)

#### Acceptance

- Clause 1: the Blocking row and standalone stable-source probe both validate. (Basis: D1, D8)
  - Synthesis probe: `bun run test:satellite-network-blueprint && bun run contracts:verify`
  - Gate: `bun run test:satellite-network-blueprint && bun run contracts:verify`
  - The blueprint test must print a dedicated PASS line for the mobile-render contract.

#### Done

`MRV-SAT-001` is declared at `per-site-audit`, independently probed from stable framework sources, and both verification commands pass.

### Packet P5 — Reconcile index and quick-reference surfaces

grade: contract  
Basis: D3, D9  
after: P1, P2, P3, P4

#### Context

The completed implementation changes the canonical browser operation count, per-site check count, validation inventory, wrapper inventory, and executable halt-code list.

#### Ground first

- [ ] Read `.claude/docs/reference-index.md` rows for the audit skill, browser-pack schema, `check-rendered-contrast.ts`, and its validation subroutine. (Basis: D9)
- [ ] Read `.claude/skills/test-audit-satellite-network/kit/quickref.md` `Test Harness` halt-code table. (Basis: D9)

#### Checklist

- [ ] In `.claude/docs/reference-index.md`, change the audit skill count from 11 to 12 and the canonical browser-core operation count from 29 to 30. (Basis: D9)
- [ ] In `.claude/docs/reference-index.md`, add a row for `.claude/skills/test-audit-satellite-network/scripts/check-mobile-render.ts` identifying it as the twelfth per-site quality-gate wrapper. (Basis: D9)
- [ ] In `.claude/docs/reference-index.md`, add a row for `.claude/skills/test-audit-satellite-network/subroutines/validation/check-mobile-render.md` and link it to the wrapper and browser-core. (Basis: D9)
- [ ] In `.claude/skills/test-audit-satellite-network/kit/quickref.md`, add executable fixture rows for `MOBILE_HORIZONTAL_OVERFLOW`, `MOBILE_HEADER_OVERLAP`, `MOBILE_TOGGLE_NOT_FOUND`, `MOBILE_TOGGLE_OFFSCREEN`, `MOBILE_TOGGLE_ASPECT_INVALID`, and `MOBILE_LAYOUT_SAMPLE_DRIFT`. (Basis: D9)

#### Constraints

- Edit only these two documentation paths in P5. Do not create `.claude/docs/operations.md` or duplicate operation documentation from P1. (Basis: D9)
- Apply Agent Markdown standards: preserve one H1, heading order, table shape, machine-parsed wording, and authoritative cross-links. (Basis: D9)
- Run the diff-scoped maintainer quality gate after all prerequisite packets; advisory findings do not override the implementation contract unless they expose a regression. (Basis: D3)

#### Acceptance

- Clause 1: the index and quick reference introduce no documentation drift. (Basis: D9)
  - Synthesis probe: `bun run docs:audit-drift`
  - Gate: `bun run docs:audit-drift`
- Clause 2: the completed five-packet diff passes the repository’s scoped maintainer gate. (Basis: D3)
  - Synthesis probe: `bun run quality:maintainer:diff`
  - Gate: `bun run quality:maintainer:diff`

#### Done

The index states 12 checks and 30 operations, both new audit surfaces are indexed, all six mobile halt fixtures are listed, and the documentation and diff-scoped gates pass.

## Addendum Log

- 2026-08-24: D3 resolved b-F1/b-C1 by serializing actual producer-consumer surfaces. `after:` records consumption, not a general shared-file mutex.
- 2026-08-24: D4 resolved b-F2/b-C2, a-F7/a-C7, a-F8/a-C8, and b-F5/b-C6 with operation-specific mobile plumbing and a versioned policy-free geometry boundary.
- 2026-08-24: D5 resolved a-F1/a-C1, a-F6/a-C6, and b-F4/b-C4 by requiring explicit audit dispatch and recorded geometry in both fixture handoff builders.
- 2026-08-24: D6 resolved b-F3/b-C3 and b-F4/b-C4 with fixed failure precedence, six-code reuse, strict finite-shape validation, pre-policy evidence persistence, and readiness-relative evidence paths.
- 2026-08-24: D7 resolved a-F2/a-C2, a-F3/a-C3, and b-F4/b-C5 with exact ordered `(path, form_factor)` identity, no legacy default, desktop-only floors, desktop-only contrast derivation, and persisted dual-row details.
- 2026-08-24: D8 resolved a-F4/a-C4, a-F5/a-C5, and b-F5/b-C7 with a standalone top-level blueprint validator split across the audit and blueprint source owners.
- 2026-08-24: D9 resolved a-F8/a-C9 and the documentation part of b-F5/b-C6 by admitting the subroutine index and quick-reference halt rows alongside the count and wrapper updates.
- 2026-08-24: temporary frozen fork a-F9/a-C10 versus b-F1/b-C1 and recorded b-C10/b-F1 disposed by D10. P2 remains one packet because the audit suite exposes one natural green boundary; the temporary `Frozen Fork Brief - a-F9` is removed during synthesis.
- 2026-08-24: planning’s grill-locked `smallest_safe_change_bias` and `decline_new_stores` defaults governed the no-new-adapter, no-new-config, and no-advisory-tier rulings. `issues/precedents.md` remains absent, so the precedent-book step used its fail-closed default and added no obligation.
- 2026-08-24: applicable advisory standards were incorporated as named packet constraints: Tier 1 for changed JavaScript/TypeScript, Agent Markdown for skill/docs/subroutine surfaces, and Web Performance as informational-only for mobile Lighthouse scores.
- 2026-08-24: mechanically fenced the two P2/P3 checklist paths required by the packet codec; no execution decision or packet scope changed.
- 2026-08-25: implementation execution completed P1 through P5 in order; packet acceptance, affected verification, and the scoped maintainer check passed.

### Quality Self-Check

The assessed revision contains the 16 implementation files in the execution footprint: browser-core operation and tests, satellite audit engine, fixtures, wrapper, subroutine, blueprint contract and probe, reference index, and quick reference. No dependency, generated payload, issue worktree, or unrelated application surface changed.

Tier 1 was applied to changed JavaScript and TypeScript. The changed browser-core operation has a 50-line function body, the new mobile audit helpers remain below the 50-line function band, the maximum new declared parameter count is three, and the hand-swept new control-flow nesting stays at four or less. Agent Markdown files remain within the skill and always-loaded context limits, preserve one H1 and heading order, and retain machine-parsed identifiers and tables. YAML and JSON edits remain contract-enum and documentation-count changes only.

The host duplication and dead-code analyzers completed on this revision as V-17 and V-19. The direct architecture analyzer invocation V-18 could not start because the pre-existing `.dependency-cruiser-known-violations.json` baseline is absent from the implementation root; no architecture finding is inferred from that refusal. The final maintainer gate remains the required source of the complete architecture result.

- AQ-FUNCTIONSIZE-01 — medium — Function size — the fixture runner's required Lighthouse and mobile registrations were moved into dedicated case-group helpers and spread into `run` in their original order. The remaining `run` size is pre-existing aggregator structure, with no new registration block retained in that function.

No other measured Tier 1 complexity, duplication, dead-code, dependency-shape, documentation-structure, or execution-time exceedance was identified in the changed surfaces.

## Review Addendum

### Bounded QA Review

#### Verified checklist

- [x] Re-read the active plan and changed implementation surfaces from disk. Browser-core unit tests and self-check, satellite audit fixtures, blueprint and contract checks, documentation drift, browser-pack schema validation, and diff whitespace checks were reproduced.
- [x] Scope exclusion verified: `.claude/hooks/infrastructure/pack-manifest-shared.ts:CANONICAL_BROWSER_OPS` and `.claude/skills/_shared/subroutines/connectors/browser-automation.md` remain unchanged as required by `implementation/a.md:128`; their rejection of `extract_layout_geometry` is a declared pre-existing host boundary outside P1, not a finding for this packet.
- [x] Host convention checked: `.claude/docs/browser-default.md:44-50` is a connector-facing subset that already omits `extract_text_style_evidence`, so it is not an exhaustive browser-core operation registry and does not require a geometry row under P1.
- [x] Post-repair bounded QA passed. The unit suite (121 tests), browser-core self-check, hidden-descendant geometry reproduction, satellite audit fixtures, blueprint and contracts checks, documentation drift, and diff whitespace checks were reproduced.

#### Repaired findings

- [x] BQ-MRV-001 — Filter hidden or zero-size header descendants and SVG records in `.claude/browser-core/scripts/render.mjs` before emitting geometry. The hidden-descendant browser-core reproduction emits no non-positive records and `bun run test:audit-satellite-network` passes.
- [x] BQ-MRV-002 — Require `route: 'index'` for recorded geometry and inject that known route only for live `dist/index.html` browser-core output. The route-omission fixture halts with `MOBILE_LAYOUT_SAMPLE_DRIFT` and the audit suite passes.
- [x] AQ-FUNCTIONSIZE-01 — Move the Lighthouse and mobile registrations into `lighthouseCases()` and `mobileRenderCases()`, then spread both helper results into `run` at their original positions. The audit suite passes and `run` contains no duplicate registration blocks or recursive helper calls.

## Synthesis Context

Series: issues/open/satellite-render-fidelity/SERIES.md
Phase: 01-rendered-output
Issue root: issues/open/satellite-render-fidelity/01-rendered-output/02p-mobile-render-verification/
Active slot: b
Action: implementation.synthesize

### Inherited Intent

- No blueprint stage renders a built satellite site below desktop width, so mobile layout breakage reaches the human gate undetected.
- The implementation must add one deterministic 390x844 DPR3 mobile geometry sample to per-site-audit, persist normalized evidence, and halt with settled stable codes.
- No new blueprint phase, site header or CSS change, mobile Lighthouse blocking floor, toggle fallback selector, second adapter, or threshold configuration is in scope.

### Grounding Anchors

- Issue artifacts: planning/plan.md, planning/alignment.yaml, implementation/a.md, implementation/b.md, and pair.yaml.
- Audit surfaces: audit-core.ts, check-rendered-contrast.ts, run-fixtures.ts, audit-report.schema.json, SKILL.md, the contrast validation subroutine, and kit/quickref.md.
- Browser surfaces: render.mjs, browser-core.mjs, browser-core SKILL.md, adapter and render unit tests, browser-pack.schema.yaml, and browser-pack-authoring.md.
- Blueprint surfaces: satellite-network.md and test-satellite-network-blueprint.ts.
- Framework surfaces: reference-index.md, llm-context.md, framework-overview.md, advisory-quality-standards.md, orchestrator.md, issues/config.yaml, and lifecycle.ts.

### Verification Baseline

- Browser-core unit tests passed 118 tests.
- Browser-core self-check passed with the existing four render operations and Chrome discovery.
- Satellite audit fixtures passed.
- Blueprint tests and contracts verification passed. Contracts emitted existing malformed outputs_written warnings and ended with contracts: ok.
- Reference-index drift self-test passed.
- The maintainer diff command fell back to the full gate because the working-tree payload stamp was not attributable. No pass is claimed for that pre-implementation run. P5 owns the final run.

### Exit Criteria

- implementation/plan.md contains five executable packets, each with active decision basis, exact edit surfaces, and a probe plus gate.
- Packet order is P1, P2, P3 and P4, then P5 after all four prerequisites. P2 remains one packet.
- The lifecycle record for implementation.synthesize is complete and advances the leaf to I-ready with next step implementation.execute.
- This synthesis pass changes no code, blueprint, pair file, or issue state besides this plan and the completion record.
