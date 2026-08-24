# Position

Interview scan: material fuzz: none

The audit should add one geometry-based mobile check inside the existing per-site audit phase. Implementation must wait for a stable mobile-toggle selector contract because the canonical templates do not currently provide one.

### C1 — Require a stable mobile-toggle contract

Recommendation: Treat the missing mobile-toggle marker as a prerequisite contract gap. Use the existing header, brand, and CTA selectors, but require one canonical `[data-testid="mobile-menu-button"]` toggle containing exactly one SVG glyph before implementing this leaf.

Evidence: `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:header.site-header/nav.site-nav`, `typed-header-template.astro:.typed-nav__brand/.typed-nav__cta`, and `typed-mobile-nav-template.astro:.typed-mobile-nav__cta` provide stable selectors, while the canonical templates do not emit the documented mobile-toggle marker.

Smallest safe change: Record a predecessor requirement for the marker contract. Do not change header markup in this leaf and do not infer the toggle from arbitrary buttons.

Verify: Build a canonical fixture and non-interactively assert that each required selector resolves to one visible element and the toggle contains one SVG with a viewBox.

### C2 — Add one deterministic geometry check

Recommendation: Add `mobile_render_verification` to `audit-core.ts:perSiteCheckIds()` and evaluate each site at a fixed 390×844 CSS-pixel viewport through browser-core `open_tab`, `set_viewport`, and `eval`.

Evidence: `.claude/browser-core/SKILL.md:open_tab/set_viewport/eval` exposes the required CDP operations, while `.claude/browser-core/render.mjs:evaluateValue` and `.claude/browser-core/cdp-core.mjs` confirm viewport and document-dimension support without another browser implementation.

Smallest safe change: Return `mobile-render-evidence.json` containing element bounds, viewport dimensions, document scroll width, and named invariant verdicts. Require positive toggle edge padding, no pairwise brand/CTA/toggle intersection, one shared control row, SVG rendered aspect within 5% of its viewBox aspect, and `scrollWidth <= innerWidth`.

Verify: Run fixture cases for pass and for each individual invariant failure, then assert the evidence JSON values and final verdict.

### C3 — Make the check a stable blocking contract

Recommendation: Use `mobile_render_verification` as both the readiness check id and stable blueprint failure code within the existing `per-site-audit` phase.

Evidence: `audit-core.ts:runPerSiteStrict` executes `perSiteCheckIds()`, writes readiness artifacts, and routes `AuditHalt` through `failPerSite`; `.claude/workspaces/seo/blueprints/satellite-network.md:per-site-audit` already owns the blocking contract table.

Smallest safe change: Add the check without adding a phase. Halt before the human gate when selectors, evidence collection, or any geometry invariant fails.

Verify: Execute a failing fixture and assert the halt code, failed audit directory, and readiness check id are all `mobile_render_verification`.

### C4 — Report structured mobile findings

Recommendation: Add the mobile check row and its evidence path to the existing readiness document so the embedded `audit-report.md` contains the per-invariant verdicts.

Evidence: `audit-core.ts:runPerSiteStrict` writes `deploy-readiness.json` and `audit-report.md`; the per-site audit schema accepts arbitrary rows with `id`, `name`, `status`, `severity`, `details`, and `evidence_paths`.

Smallest safe change: Populate one additional schema-compliant row referencing `mobile-render-evidence.json`. Do not add a parallel report format.

Verify: Parse both readiness JSON and the JSON embedded in `audit-report.md`, then assert identical mobile status, details, and evidence paths.

### C5 — Record both Lighthouse form factors without replacing geometry

Recommendation: Run Lighthouse once for desktop and once for mobile per sampled path, encode form factor explicitly, preserve existing desktop floors, and treat mobile scores as report findings rather than the mobile layout gate.

Evidence: `audit-core.ts:runLighthouse` currently performs one invocation per path, while `audit-core.ts:checkLighthouse` validates sampled paths and applies `lighthouse_floors` to `LighthouseRecordedOutput`.

Smallest safe change: Extend each recorded page entry with `form_factor`, require one desktop and one mobile entry per sampled path, and report mobile scores without applying new mobile score floors.

Verify: Use recorded dual-form-factor fixtures to assert complete path/form-factor pairs, unchanged desktop-floor halts, and no halt caused solely by a low mobile score.

### C6 — Expand both required test surfaces

Recommendation: Update the existing audit fixtures as a required edit surface and keep blueprint tests focused on phase wiring and declared output rather than invoking audit-core directly.

Evidence: `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` records desktop Lighthouse data and asserts exactly 11 checks; `.claude/workflow/scripts/test-satellite-network-blueprint.ts` validates blueprint behavior with `fixtureBrowserSnapshot` but does not invoke audit-core.

Smallest safe change: Update audit fixtures for 12 checks, dual Lighthouse records, geometry evidence, and halt cases. Extend the blueprint fixture to assert the stable failure code and required report/evidence outputs within `per-site-audit`.

Verify: Run `bun run hooks:typecheck`, the audit fixture runner, `test-satellite-network-blueprint.ts`, and `bun run hooks:verify` non-interactively.

# Recommended Direction

Add one geometry check to the existing per-site audit, backed by browser-core and structured evidence.
Resolve the mobile-toggle marker prerequisite first, then add dual-form-factor Lighthouse reporting and both test-surface updates.

# Simpler Alternative

Smaller option: infer the toggle from `header button`, use Lighthouse mobile output, or rely on screenshots. Rejected because selectors would be ambiguous and neither scores nor images provide the required machine-checkable geometry verdict.

# Checklist

- [ ] Establish the canonical toggle and SVG selector contract outside this leaf. Basis: C1
- [ ] Add the fixed-viewport geometry evaluator and evidence artifact. Basis: C2
- [ ] Register the blocking check and blueprint failure code. Basis: C3
- [ ] Embed structured findings in the existing report. Basis: C4
- [ ] Record desktop and mobile Lighthouse results without a new mobile score gate. Basis: C5
- [ ] Update audit fixtures and blueprint contract tests. Basis: C6

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
|---|---|---|---|---|---|
| F1 | Toggle selection | Require canonical test marker | No current selector identifies the toggle safely | Implementation is blocked until its predecessor lands | C1 |
| F2 | Browser execution | Use browser-core control operations | They already expose exact viewport and evaluation support | Persistent-tab lifecycle must be managed deterministically | C2 |
| F3 | Phase placement | Extend `per-site-audit` | It already owns per-site readiness and halt handling | Adding a phase would widen the blueprint contract | C3 |
| F4 | Evidence format | Add one JSON artifact and readiness row | Existing reporting accepts the required structured data | Divergent report copies could become inconsistent | C4 |
| F5 | Lighthouse policy | Dual form factors, existing desktop floors only | Geometry remains the mobile layout gate | Mobile score regressions remain informational | C5 |
| F6 | Test ownership | Audit fixtures test production; blueprint fixtures test wiring | Preserves current boundaries while covering both outputs | Omitting either surface would leave a regression gap | C6 |

## Outside Frame

No header markup or per-site CSS changes belong in this leaf. Do not rerun approved networks, add aesthetic checks, create another browser adapter, or create the absent `.claude/docs/operations.md`. Grounding remains `.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, and `.claude/docs/reference-index.md`.

## Rebuttal Addendum

### Rebuttal Round 1

- **A2 delta, a-F2 against b-F2:** Adopt a-F2 and amend b-C2. `browser-core.mjs:COMMAND_MAP` marks `open_tab`, `set_viewport`, and `eval` as CDP controls, while `audit-core.ts:checkRenderedContrast` uses a managed render operation. Add `render.mjs:extract_layout_geometry` using its existing device-metrics, geometry, and scroll-metrics internals. This preserves the hermetic path and avoids a prohibited parallel browser adapter.
- **A4 delta, a-F7 against b-F6:** Adopt a-F7 and narrow b-C6. Put check-row, halt, and recorded-output coverage in `test/run-fixtures.ts`, which owns the current 11-check expectation and contrast/Lighthouse fixtures. Do not add mobile check assertions to `test-satellite-network-blueprint.ts`, which neither invokes `audit-core.ts` nor parses contract rows.

- **B amendment:** b-C2 now requires one managed `extract_layout_geometry` operation at 390x844 DPR 3 rather than CDP control commands. b-C6 now limits check-level coverage to `test/run-fixtures.ts`; blueprint testing changes only if its existing phase or fixture behavior changes.

A5: response: adopt — a-F3 matches `audit-core.ts:runPerSiteStrict`, where a non-halting failed row cannot change `overall_status: pass`.
A6: response: adopt — a-F4 matches `audit-core.ts:loadContrastPages` and recorded-output fixtures, preserving hermetic verification without a browser launch.
A7: response: adopt — a-F6 gives each failed geometry invariant a specific `CheckResultHalt` code instead of hiding distinct failures behind one generic id.
A8: response: adopt — a-F8 uses one deterministic 390x844 DPR-3 render and fixed invariant constants, avoiding unnecessary configuration and reruns.
A9: response: adopt — the outside-frame browser-core paths must enter scope because real geometry cannot be implemented through the four paths currently named in `planning/plan.md`.

### Rebuttal Round 2

**D1 — Choose `fail-on-unresolvable-toggle`.** This ships the required machine-checkable verdict now without changing header markup or adding another browser path. Waiting would leave network runs ungated and block this leaf on `brand-identity-wiring`.

**D2 — Use distinct detail code `MOBILE_TOGGLE_NOT_FOUND`.** It remains under the single blocking `MRV-SAT-001` contract. Selector-resolution failures are diagnostically different from geometry violations but still route through `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:runPerSiteStrict` as `AuditHalt` and recorded failed output.

| Condition | Result |
|---|---|
| Toggle selector unresolved | Halt with `MRV-SAT-001` / `MOBILE_TOGGLE_NOT_FOUND` |
| Toggle resolved but geometry invalid | Halt with `MRV-SAT-001` / geometry detail code |
| All mobile invariants pass | Continue to the human gate |

Checklist consequences:

- Add an absent-toggle fixture to `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` asserting hard halt and recorded failed output.
- Retain declaration-only assertions for `.claude/workspaces/seo/blueprints/satellite-network.md`.
- Verify non-interactively with `bun run .claude/skills/test-audit-satellite-network/test/run-fixtures.ts`.

**Amended b-C1:** Ship the gate in this leaf without a marker predecessor. The managed `.claude/browser-core/scripts/render.mjs:extract_layout_geometry` request must target only `[data-testid="mobile-menu-button"]`; unresolved selection must produce `MRV-SAT-001` with detail `MOBILE_TOGGLE_NOT_FOUND` and halt the audit. Do not infer the toggle from arbitrary buttons, and do not modify either typed header template.

## Addendum Log

Initial independent unified planning position from slot B.
