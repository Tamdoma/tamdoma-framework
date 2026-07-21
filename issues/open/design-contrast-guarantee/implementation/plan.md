# Implementation Brief: design-contrast-guarantee

## Inherited Intent Snapshot

- **Requested change:** Guarantee WCAG AA contrast for every foreground/background pairing the generated layout can render, across all shipped color schemes and section-background variants.
- **Execution outcome sought:** The approved two-layer contract lands as code and docs: structural generation rules on every producer surface, plus a new `check-rendered-contrast` satellite-audit check that statically validates the semantic carrier on every built page and renders the shared deterministic sample through an extended managed-CDP path, halting below AA with structured evidence.
- **Why this implementation matters now:** Generated satellite sites shipped effectively invisible text (~1.0–1.5:1); the failure is generator-level and recurs on every future dark-scheme or dark-section site.
- **Constraints and exclusions:** WCAG AA stays the threshold; no per-site palette or design-pool restyling; no dist re-patching; forward-only fix; satellite-pipeline enforcement only (`dev-build-astro/verification-gates.json` byte-unchanged).
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Operator approval of this synthesis advances the issue to `I-ready`; `implement-issue` then executes the five stages in order.

## Implementation Scope

Five ordered stages over four surface groups:

1. **Browser-core (`.claude/browser-core/`):** one new bounded managed-render operation, `extract_text_style_evidence`, with color-scheme emulation — fully registered across the canonical operation surfaces.
2. **Design-system + producer contracts (`.claude/skills/design-create-*`, `.claude/skills/dev-build-astro/`, satellite blueprint):** the W1/W2/W4 doc and template batch, landed atomically.
3. **Satellite audit (`.claude/skills/test-audit-satellite-network/`):** new `scripts/contrast-core.ts` pure module plus `checkRenderedContrast` registration as the eleventh per-site check.
4. **Fixtures and verification:** three test layers (pure evaluator, recorded audit-boundary, browser-core integration) plus the full verification run including install parity.

## Non-Goals

Inherited from planning: no palette/pool restyling, no dist patches, no threshold change, no client-path gate, no axe-core, no Playwright, no second sampler or sample-size key, no verification-only DOM attributes, no repo-wide `chosen-ds.json` carrier migration.

## Deliverables

- `.claude/browser-core/scripts/render.mjs`: `extract_text_style_evidence` operation (source arg, `--color-scheme light|dark`, viewport flags) returning compact typed text-style evidence records as structured JSON; `Emulation.setEmulatedMedia` sent before `Page.navigate`.
- Browser-core registration set moving together: `browser-core.mjs` `COMMAND_MAP` entry, self-check/help output, `tests/unit/adapter.test.mjs` canonical-set update, `SKILL.md` Phase D + operation table/count, `.claude/schemas/browser-pack.schema.yaml` op enum, `.claude/docs/browser-pack-authoring.md` canonical operation list, unit + integration tests.
- Producer-contract batch: `design-system-template.md` §4.1 cross-product rewrite; tri-state `theme_mode` semantics; surface-to-foreground role map in `pattern-tokens-template.yaml` (`body`, `heading`, `muted`, `link`, `inverse` per scheme); section-derived foreground rule; scrim/worst-case-composite rule; large-text canonicalization (≥18px normal / ≥14px bold) across the four doc surfaces; closed semantic surface-class vocabulary on composition `background`; paired-role constraint on `contentArea.proseClasses`; conditioned dark guidance in `tailwind-integration.md`; `whole-skill-default.md` wording check; satellite blueprint Phase Contract row.
- `test-audit-satellite-network/scripts/contrast-core.ts`: strict one-boundary token parser (discriminated `light`/`dark`/`both` model), color parsing, alpha compositing, relative luminance, contrast ratio, large-text classification, evidence shaping, static semantic-carrier validator.
- `checkRenderedContrast` in `audit-core.ts` with four halt codes on a generalized check-carrying halt; `contrast_recorded_output` seam; shared `sampledPageFiles` sampler; `05-design-system/tokens.yaml` added to preflight `requiredInputPaths`.
- Registration completeness: `scripts/check-rendered-contrast.ts` wrapper, `subroutines/validation/check-rendered-contrast.md`, `SKILL.md` + `phases/per-site.md` + `.claude/docs/reference-index.md` 10→11, `run-per-site.ts` halt header, `data/audit-report.schema.json` if check rows are schema-constrained.
- Fixture suites across all three layers; full verification run.

## Judge Synthesis

Both consultants converged on the load-bearing shape — the five-stage order, `contrast-core.ts` as a pure sibling module, one shared sampler bounded by `lighthouse_sample_size_per_site`, the atomic producer-contract batch before enforcement activates, the tri-state scheme semantics, the generalized check-carrying halt (Codex's `failureChecks` catch, conceded by Claude), the role-map token normalization, the recorded-seam layering, and full registration completeness. Three forks were resolved on live evidence:

1. **Browser evidence surface — Codex's bounded operation wins over Claude's generic render options.** The framework's own authoring norm says "Use a structured canonical op first. Reach for `eval` only when the browser core does not already expose the action you need in a bounded shape" (`.claude/docs/browser-pack-authoring.md` §When to use eval), and `render_html`'s CLI contract returns image bytes (`--output` or stdout), so grafting a structured `evaluatedValue` onto it would fork one operation's output protocol (`.claude/browser-core/scripts/render.mjs` usage contract). Claude's constraints are folded into the winning shape: the operation is contrast-agnostic (`extract_text_style_evidence`, not a WCAG name — browser-core reports computed style and background-chain evidence with typed unresolved reasons; thresholds and verdicts stay in `contrast-core.ts`), emulation is sent strictly before `Page.navigate` (Claude's tighter bound over "before readiness evaluation"), and oversized results fail with structured context rather than silently truncating.
2. **Preflight — Codex's additive entry wins over Claude's untouched list.** Once `check-rendered-contrast` sits unconditionally in `perSiteCheckIds()`, `05-design-system/tokens.yaml` is a mandatory per-site input; preflight existence checking prevents certifying a site that cannot run its own required check, and it formalizes the carrier the live handoff already passes (`orchestrator-wrapper.ts` `buildDevBuildAstroHandoffInputs`). This is additive, not a migration: `chosen-ds.json` stays for its existing consumers, and schema/semantic parsing still happens exactly once inside the check boundary.
3. **Install parity timing — Codex's pre-sign-off placement wins over Claude's post-merge rollout.** The browser-core README places `install.mjs` + `verify-install.mjs` inside the local dev iteration workflow (`.claude/browser-core/README.md` §Local dev workflow), and the shipped global copies are what consumers actually discover — so `browser-core:install` + `browser-core:install-verify` run as Stage 5 verification, before the issue reaches `C-ready`.

Codex also closed Claude's open dependency question: `js-yaml` and `@types/js-yaml` are already declared in the root manifest (`package.json`), so Stage 3 uses them with no dependency task. Claude's dark-only false-halt concession is encoded in the scheme-pass table below; Codex's lifecycle-item (rewrite this brief) is satisfied by this synthesis itself.

## Ordered Execution Structure

- [x] **Stage 1 — Browser-core operation (W0; blocking prerequisite, first):**
  - [x] Implement `extract_text_style_evidence <html-file|url|-> [--color-scheme light|dark] [viewport flags]` in `render.mjs`, reusing the existing render-session lifecycle and `evaluateValue` plumbing.
  - [x] Send `Emulation.setEmulatedMedia` with `features: [{ name: 'prefers-color-scheme', value: <scheme> }]` after session attach and before `Page.navigate`; omit emulation entirely when the flag is absent.
  - [x] After load/fonts readiness, evaluate visible text elements into compact typed records: stable selector, text excerpt (capped), computed foreground, font size, font weight, opacity, background/compositing input chain, typed unresolved reason. No WCAG thresholds or verdicts in browser-core.
  - [x] Structured JSON result protocol (stdout, `--output` optional); if the result cannot be returned, fail with structured context — never silently cap the element set.
  - [x] Registration set in one batch: `COMMAND_MAP` entry + self-check/help, `adapter.test.mjs` canonical set, `SKILL.md` Phase D/operation table/count, browser-pack schema op enum, `browser-pack-authoring.md` canonical list.
  - [x] Unit tests (flag normalization, defaults) + integration tests via `tests/helpers/render-harness.mjs`: forced-dark media query actually matches in extracted evidence; evidence round-trips; all existing render operations unchanged.
- [x] **Stage 2 — Producer contracts (W1/W2/W4; atomic batch, independent of Stage 1):**
  - [x] `design-system-template.md`: §4.1 four-pairing matrix → reachable rendered cross-product rule (per-system matrix becomes generated coverage output); tri-state `theme_mode` binding in frontmatter + §2.3/§2.4; section-derived foreground rule; deterministic-background/scrim rule with worst-case-composite proof.
  - [x] `pattern-tokens-template.yaml`: additive surface-to-foreground role map under the existing `semantic.colors.<scheme>` blocks; strict-parse expectations documented (reject missing role references, incomplete dark mappings, unknown surface roles, duplicate wrapper classes, unproven image/gradient surfaces).
  - [x] Large-text ≥18px normal / ≥14px bold canonicalized across `design-system-template.md`, `quickref.md`, `wcag-contrast.md`, `subroutines/tokens/color-system.md`.
  - [x] `design-create-compositions/kit/contracts.md`: composition `background` → closed semantic surface-class vocabulary, one role-bearing class per text-bearing wrapper. `design-create-components/kit/contracts.md`: `contentArea.proseClasses` constrained to the surface's paired role set.
  - [x] `dev-build-astro/libraries/tailwind-integration.md` dark guidance conditioned on the token-driven precondition; `dev-build-astro/subroutines/phases/whole-skill-default.md` consumption wording verified against the constrained vocabulary.
  - [x] `.claude/workspaces/seo/blueprints/satellite-network.md`: Phase Contract row `per-site-design-system → per-site-build → per-site-audit` naming the semantic surface carrier and `check-rendered-contrast` as enforcement owner.
- [x] **Stage 3 — Audit check (W3; depends on Stage 1 for the rendered layer):**
  - [x] `scripts/contrast-core.ts` with the pure functions and the strict one-boundary token parser producing the discriminated `light`/`dark`/`both` model; static and rendered layers consume the parsed model, never re-read YAML.
  - [x] `checkRenderedContrast` in `audit-core.ts`; id in `perSiteCheckIds()`; `runNamedCheck` branch; `tokens.yaml` parsed with `js-yaml` (declared root dependency).
  - [x] Add `05-design-system/tokens.yaml` to `requiredInputPaths` (existence-only preflight); `chosen-ds.json` retained for existing consumers.
  - [x] Layer 1 (every `dist/**/*.html` page, `node-html-parser`): every non-empty rendered-text region inherits exactly one closed semantic surface class; identity resolves in the parsed model for every declared scheme; explicit text/link/heading color classes belong to that surface's allowed role set. No cascade simulation.
  - [x] Layer 2 (sampled): extract `lighthouseSampleFiles` into shared `sampledPageFiles` with byte-identical selection semantics; both checks consume it; `lighthouse_sample_size_per_site` is the only bound.
  - [x] Scheme-pass table: `light` = one default pass, any dark media output → `CONTRAST_DARK_SCHEME_INVALID`; `dark` = one default pass rendering the dark base, no duplicate forced pass; `both` = default pass + forced-dark pass, matching `prefers-color-scheme: dark` block required; any declaration/emission mismatch halts.
  - [x] Invoke `extract_text_style_evidence` per sampled page × applicable scheme; evaluate every returned record in `contrast-core.ts`; halt on first invalid category while retaining all findings for that page.
  - [x] Generalize the check-carrying halt: shared halt subclass carrying a `CheckResult`, `failureChecks` testing the base; `LinkPayloadHalt` migrates onto it; `CONTRAST_BELOW_AA`, `CONTRAST_BACKGROUND_UNRESOLVED`, `CONTRAST_DARK_SCHEME_INVALID`, `CONTRAST_SAMPLE_DRIFT` join the inventory with evidence rows (route, scheme, selector, excerpt, foreground, background, measured ratio, required ratio, unresolved reason).
  - [x] `contrast_recorded_output` input beside `lighthouse_recorded_output`; JSON shape validated once; recorded routes/schemes compared to the live shared sample → `CONTRAST_SAMPLE_DRIFT` on drift.
  - [x] Registration completeness: thin `check-rendered-contrast.ts` wrapper (three-line header convention + `runCli`); `subroutines/validation/check-rendered-contrast.md`; `SKILL.md` + `phases/per-site.md` + reference-index 10→11; `run-per-site.ts` halt header; `audit-report.schema.json` if constrained.
- [x] **Stage 4 — Fixtures (W5; depends on Stage 3):**
  - [x] Recorded audit-boundary fixtures in `test/run-fixtures.ts` (mirroring the `lighthouse-recorded.json` pattern): dark-desync failing, link-on-dark failing, passing, sample-drift, light-only (proves no dark pass), dark-only (proves single dark pass, no duplicate), malformed-dark structural halt.
  - [x] Pure evaluator fixtures importing `contrast-core.ts`: body-vs-large and bold boundaries, inherited/alpha backgrounds, hidden text, transparent ancestors, unresolved gradients/images.
  - [x] Browser-core integration coverage lands in Stage 1, not here; recorded fixtures are never treated as proof of emulation, extraction, compositing, or ratio math.
- [x] **Stage 5 — Verification and rollout (W5/W6):**
  - [x] `bun run test:audit-satellite-network`; browser-core unit + integration suites; `bun run hooks:typecheck`; `bun run hooks:verify`.
  - [x] `bun run browser-core:install` + `bun run browser-core:install-verify` as pre-sign-off verification — the shipped global copies must be verified before `C-ready`.
  - [x] `dev-build-astro/verification-gates.json` byte-unchanged; sample selection deterministic across runs; no silent element skips; existing Lighthouse recorded fixtures pass unchanged (sampler-extraction proof).
  - [x] Forward-only rollout; live networks not re-processed; client-path enforcement deferral recorded in done notes.

## Risks

1. **Emulation timing (highest technical risk):** post-navigation emulation would measure the wrong scheme and pass broken pages. Mitigated by the before-`Page.navigate` requirement plus the integration test asserting the dark media query matched in extracted evidence.
2. **Evidence payload size:** long pages produce many records serialized in one CDP message. Mitigated by compact rows and capped excerpts; overflow fails with structured context, never silent truncation.
3. **Sampler extraction regression:** perturbing Lighthouse selection. Mitigated by mechanical extraction proven by unchanged existing Lighthouse fixtures.
4. **False structural confidence:** a surface class alone is insufficient if arbitrary color utilities remain legal beneath it; the static layer validates foreground roles as well as wrapper provenance.
5. **False halts mid-landing:** generation and enforcement must never disagree; the Stage 2 batch is atomic and the whole issue lands as one unit.
6. **Registration drift:** a partially registered operation or check creates immediate index/runtime drift; both registration sets (browser-core operation, eleventh check) move as complete batches.
7. **Installed-copy drift:** consumers discover the shipped global copies; Stage 5's install + install-verify requirement closes this before sign-off.

## Review Addendum

The required additional QA-agent tool is unavailable in this environment, so this pass used the documented degraded self-QA lane. The review checked the implementation against every ordered stage, the changed-file inventory, registration counts, host naming/placement conventions, and the regression checklist. It found one concrete boundary defect: the browser CLI silently ignored an invalid `--color-scheme`; the implementation now forwards any supplied value to the strict normalizer and includes a CLI regression test proving `invalid_options` before browser launch. No unresolved implementation defect remained after the fix and rerun.

Verification limitations are pre-existing rather than issue regressions: the browser-core aggregate `npm test` path includes a parity fixture hard-coded to an issue path absent from managed worktrees, and its aggregate `npm run typecheck` path has existing malformed-jsconfig/imported-PNG errors. The issue-relevant browser unit/integration set, strict focused TypeScript check, satellite fixture suite, full hook verification, and installed-copy parity all pass.

### Quality Self-Check

The changed-file inventory used two Tier-2 bands. The TypeScript/JavaScript band covers `.claude/browser-core/scripts/{browser-core,render}.mjs`, browser unit/integration tests, `.claude/skills/test-audit-satellite-network/scripts/{audit-core,audit-rules,check-rendered-contrast,contrast-core,run-per-site}.ts`, and `test/run-fixtures.ts`. The Agent Markdown/YAML/JSON/snapshot band covers the browser skill/schema/authoring/index surfaces; design-system, component, composition, Tailwind, and whole-skill contracts; satellite skill/subroutine/blueprint/count inventories; cross-leaf fixture inventory; and the legacy full-injection snapshot. Direct dependency relationships are `COMMAND_MAP → extractTextStyleEvidence → checkRenderedContrast`, `contrast-core.ts → audit-core.ts and fixture tests`, `surface_foreground tokens → producer classes and the strict parser`, and the Tailwind source → the byte-mirrored legacy injection snapshot. No new package dependency was added.

Measurements used a temporary TypeScript Compiler API AST walk over every changed-function line intersection, counting `if`, loop, `catch`, `case`, ternary, `&&`, and `||` decisions, plus manual changed-file and clone/dependency inspection. AQ-COMPLEXITY-01 is high: `checkRenderedContrast` measured cyclomatic complexity 17 against the Tier-2 threshold 15; the smallest optional remedy is extraction of token/emission, static, and sampled-render phases. AQ-COMPLEXITY-02 is high: pre-existing `render.mjs` `main` measured 22 against 15 and this diff adds one dispatch branch; the smallest optional remedy is a command-handler table. AQ-COMPLEXITY-03 is medium: `contrastRecordedOutput` measured 12 and `parseColor` 11 against 10; the smallest optional remedies are named record/background predicates and separate hex/RGB parsers.

AQ-SIZE-01 is low: `checkRenderedContrast` measured 71 lines against 60, existing `render.mjs` `main` measured 95, and the pre-existing fixture `run` monolith measured 364 after extension; phase extraction is the smallest optional remedy. AQ-NESTING-01 is medium: the AST walk reported depth 7 for `contrastRecordedOutput` against 4 because its compound shape guard expands nested logical operators; named predicates are the smallest remedy. AQ-SIGNATURE-01 is low: `writeContrastFixture` and the extended `perSiteHandoff` each take four parameters against the preferred maximum three; an options object is the smallest remedy. These measured exceedances remain advisory and were not promoted into implementation scope.

AQ-COGNITIVE-01 and AQ-MAINTAINABILITY-01 were not measured because no cognitive-complexity or maintainability-index analyzer is installed; the smallest optional analyzers are ESLint SonarJS and a TypeScript-compatible MI tool. AQ-DRY-01 was not measured mechanically because no token-clone analyzer is installed; manual inspection found no newly copied 100-token implementation clone, and the intentionally mirrored snapshot is machine-validated. AQ-DEADCODE-01 found zero unregistered new exports or operations by registration grep, canonical-op tests, and full hook scans. AQ-EXECUTION-01 is low because no performance budget is declared; the satellite suite completed successfully and the browser target suite completed 27 tests in about 15.3 seconds, with no new unbounded pure recomputation observed. Agent Markdown changes add bounded contract text without new heading-shape violations; full context-loading, mojibake, library-injection, and hook verification passed.

## Regression Checklist

- [x] The two observed failure shapes (dark-mode foreground/background desync; fixed link color on dark section) fail the gate as fixtures.
- [x] All existing browser-core render operations and their tests unchanged.
- [x] Existing Lighthouse sampling, floors, and recorded fixtures pass unchanged after sampler extraction.
- [x] `chosen-ds.json` consumers unaffected by the additive preflight entry.
- [x] `dev-build-astro/verification-gates.json` byte-identical.

## Rollout Notes

Forward-only; live networks are not re-processed. Satellite pipeline only; the client-site build path inherits the sharpened generation contract with no new gate. Client-path enforcement is recorded as a deferred follow-up in done notes. Browser-core changes propagate to both installed global copies via the installer as part of Stage 5 verification.

## Done Means

All five stages complete and verified: the bounded evidence operation ships fully registered, the producer contracts state the cross-product rule atomically, `check-rendered-contrast` runs as the eleventh per-site check with all four halt codes carrying structured evidence, all three fixture layers pass, install parity is verified, and `verification-gates.json` is unchanged.

## Grounding Anchors

- `.claude/browser-core/scripts/render.mjs` - render options, `evaluateValue`/`Runtime.evaluate` plumbing, CLI output contract the new operation must not fork.
- `.claude/browser-core/scripts/browser-core.mjs` - `COMMAND_MAP` managed render registry and the generic `eval` operation precedent.
- `.claude/browser-core/README.md` - dev-home/shipped model and local dev workflow placing install + verify in iteration.
- `.claude/browser-core/tests/unit/render.test.mjs`, `tests/helpers/render-harness.mjs`, `tests/unit/adapter.test.mjs` - two-layer test convention and canonical-operation-set test.
- `.claude/schemas/browser-pack.schema.yaml` - op enum the new operation joins.
- `.claude/docs/browser-pack-authoring.md` - "structured canonical op first" norm deciding the bounded-operation fork.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - dispatch, sampling, preflight, recorded-seam, and halt/failure-writer implementation (`failureChecks`/`LinkPayloadHalt`).
- `.claude/skills/test-audit-satellite-network/scripts/check-lighthouse.ts` - thin-wrapper convention.
- `.claude/skills/test-audit-satellite-network/scripts/run-per-site.ts` - halt-code header extension target.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` - recorded-fixture write-then-reference pattern.
- `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` - `meta.theme_mode`, `semantic.colors` scheme blocks, `accessibility.contrast` thresholds the role map extends.
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` - live `tokens.yaml` handoff carrier the preflight entry formalizes.
- `package.json` - `js-yaml` + `@types/js-yaml` declared; `node-html-parser` dependency; `browser-core:install`/`browser-core:install-verify` lanes.
- Planning-phase anchors inherited via `planning/plan.md` for the Stage 2 doc surfaces.

## Doc/Code Tensions

- `render_html`'s CLI contract returns image bytes (file or stdout); a structured-evidence result would fork its output protocol — resolved by the dedicated bounded operation, per the authoring norm "use a structured canonical op first" (`browser-pack-authoring.md`).
- `requiredInputPaths` still demands `05-design-system/chosen-ds.json` while the live handoff carries `tokens.yaml` (inherited tension) — resolved additively: `tokens.yaml` joins preflight for the new mandatory check; `chosen-ds.json` stays for existing consumers; no migration.
- `.claude/docs/reference-index.md` satellite-audit row says "10 quality-gate checks" — accurate today; named 10→11 update target in Stage 3.
- Large-text vocabulary conflict (`wcag-contrast.md` px/bold vs `color-system.md` "18pt+") — inherited; resolved by Stage 2 canonicalization before fixtures freeze.
- Claude's planning-inherited dark-pass gate ("dark-capable mode requires an emitted dark media block") false-halts legal `theme_mode: "dark"` systems whose dark rendering is the base with no media block — resolved by the tri-state scheme-pass table.

## Addendum Log

- 2026-07-21: Scaffold created at seed import; awaiting planning approval.
- 2026-07-22: Implementation synthesis — merged both independent positions and both round-1 rebuttals into this execution brief. Forks resolved on live evidence: bounded contrast-agnostic browser operation (Codex, with Claude's timing/no-truncation constraints), additive `tokens.yaml` preflight entry (Codex), pre-sign-off install parity (Codex); five-stage order and `contrast-core.ts` placement (Claude, accepted by Codex); tri-state scheme semantics and check-carrying halt generalization (Codex, conceded by Claude). Awaiting operator approval for `I-ready`.
- 2026-07-22: Implementation and degraded self-QA completed; fixed strict CLI color-scheme validation, refreshed the Quality Self-Check, and verified all issue-specific suites, full hooks, and browser-core install parity.
