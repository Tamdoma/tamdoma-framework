# Position

The planning synthesis is implementation-ready, but the current implementation brief is still its original scaffold. Implementation synthesis must therefore rebuild `implementation/plan.md` from the approved W0-W6 decision rather than treating its pending sections as an execution contract.

The lowest-risk implementation is a narrow three-part system:

1. a typed contrast contract normalized once from `tokens.yaml` and reused by static and rendered checks;
2. one dedicated managed-CDP operation that extracts rendered text/background evidence without owning WCAG policy; and
3. one satellite-audit module that owns sampling, static carrier validation, ratio evaluation, halt mapping, and report evidence.

This division follows the existing ownership boundaries. Composition maps own wrapper backgrounds, component maps own prose color classes, and Astro preserves those values into rendered output, so the semantic carrier must be constrained at those existing producers rather than introduced as a parallel DOM field. `.claude/skills/design-create-compositions/kit/contracts.md` (`background` and Wrapper/Child Ownership Contract); `.claude/skills/design-create-components/kit/contracts.md` (`contentArea.proseClasses`); `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (composition authority and content-area hard rules)

The audit should not grow into a generic accessibility engine. No executable luminance or contrast-ratio primitive exists in the bounded design-system, satellite-audit, or browser-core implementation surfaces, so one focused `contrast-core.ts` module is justified; broader extraction or a new dependency is not. `.claude/skills/design-create-design-system/`; `.claude/skills/test-audit-satellite-network/scripts/`; `.claude/browser-core/scripts/`

# Recommended Direction

## 1. Freeze one normalized contract before changing runtime code

Extend the existing semantic-token model rather than replacing it. Keep `semantic.colors.<scheme>.surface` and `text`, add the smallest explicit surface-to-foreground role map needed for `body`, `heading`, `muted`, `link`, and `inverse`, and derive the closed wrapper/foreground class vocabulary from those role names. The current template already separates light/dark semantic surfaces and text and carries AA thresholds under `accessibility`, so this is an additive normalization rather than a second token system. `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` (`semantic.colors` and `accessibility`)

Parse that contrast subset at one boundary into a strict discriminated model for `light`, `dark`, and `both`. The parser must reject missing role references, incomplete dark mappings, unknown surface roles, duplicate semantic wrapper classes, and unproven image/gradient surfaces. Static HTML validation and rendered ratio evaluation must consume the parsed model, not re-read or reinterpret YAML independently.

Define scheme execution explicitly:

- `light`: default light pass; dark media output is invalid.
- `dark`: default dark pass; do not run a duplicate forced-dark pass.
- `both`: default light pass plus forced `prefers-color-scheme: dark` pass.

This removes a latent ambiguity in the planning prose while preserving its atomic-switch requirement.

## 2. Add a dedicated browser evidence operation

Add one managed-render operation such as `extract_contrast_evidence <html-file|url|-> --color-scheme light|dark`. Do not turn `render_html` into a flag-driven screenshot/evidence multi-mode operation. The render module already owns an isolated CDP session and a reusable `Runtime.evaluate` helper, but its public managed path currently returns screenshots/PDF only and exposes no color-scheme emulation. `.claude/browser-core/scripts/render.mjs` (`evaluateValue`, `renderHtml`, and command dispatch); `.claude/browser-core/scripts/browser-core.mjs` (managed render operation registry)

The new operation should:

- apply viewport settings through the existing render-session path;
- call `Emulation.setEmulatedMedia` before navigation readiness is evaluated;
- evaluate visible text elements after document/fonts readiness;
- return stable records containing selector, text excerpt, computed foreground, font size, font weight, opacity, resolved background/compositing inputs, and a typed unresolved reason;
- leave WCAG thresholds and ratio verdicts to `contrast-core.ts`.

Because the unified adapter is a documented canonical operation set, adding an operation also requires its adapter map, self-check/help output, unit/integration tests, `SKILL.md` operation table/count, browser-pack operation schema/docs, and installed-copy parity to move together. `.claude/browser-core/SKILL.md` (Phase D and operation table); `.claude/browser-core/tests/unit/adapter.test.mjs`; `.claude/schemas/browser-pack.schema.yaml` (operation enum); `.claude/docs/browser-pack-authoring.md` (canonical operation list); `.claude/browser-core/package.json` (test and install-verification lanes)

## 3. Keep contrast policy in a focused audit module

Create `scripts/contrast-core.ts` under `test-audit-satellite-network` with pure functions for color parsing, alpha compositing, relative luminance, contrast ratio, large-text classification, stable evidence shaping, token normalization, and static semantic-carrier validation. `audit-core.ts` should remain the dispatcher and halt owner; it should call one exported `checkRenderedContrast(...)` function instead of absorbing the evaluator implementation.

Extract the current page-kind-first/SHA-extra selector into a neutral shared helper and have Lighthouse and contrast call the same function with the existing `lighthouse_sample_size_per_site`. The current sampler already reads `03-ia/sitemap.json`, requires home plus the first page per page kind, and fills remaining slots in SHA-256 order. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`pageKindEntries`, `lighthouseSampleFiles`, and `checkLighthouse`)

Implement the check in this order:

1. Parse and validate `05-design-system/tokens.yaml` once.
2. Scan every `dist/**/*.html` file with the existing HTML parser.
3. Require every non-empty rendered-text region to inherit exactly one closed semantic surface class; inherited body text is valid, while explicit text/link/heading color classes must belong to that surface's allowed role set.
4. Compare the recorded or live page list to the shared sample and halt on drift.
5. For each sampled page and applicable scheme, invoke the managed-CDP evidence operation and evaluate every returned record.
6. Halt on the first invalid category while retaining all findings for that page in stable structured evidence.

The live audit already has deterministic check dispatch, a thin-wrapper convention, recorded Lighthouse evidence, and first-failure readiness writing, so the new check should reuse those extension points. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`runNamedCheck`, `runPerSiteStrict`, `checkLighthouse`, and `perSiteCheckIds`); `.claude/skills/test-audit-satellite-network/scripts/check-lighthouse.ts`; `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`

Add `contrast_recorded_output` only at the audit boundary. Validate its JSON shape once, verify its sampled routes/schemes against the live shared sample, and use it for audit dispatch, report, and halt-code fixtures. Do not use recorded output as proof of CDP emulation or DOM extraction.

For structured failure rows, generalize the existing check-carrying halt pattern just enough for link-payload and contrast failures to retain a `CheckResult`; a plain `AuditHalt` currently causes `failPerSite` to emit an empty `checks` array. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`LinkPayloadHalt`, `failPerSite`, and `failureChecks`)

## 4. Land producer constraints before activating enforcement

Update the design-system template, token color subroutine, composition contract, component contract, and Astro consumption guidance first. Only then register `check-rendered-contrast`. This prevents the audit from rejecting every existing generated shape before producers can emit the required semantic carrier.

The design-system documentation currently promises AA while its matrix lists only four nominal pairs, and its large-text library uses 18px/14px-bold while the color subroutine uses different wording. Those four documentation surfaces must land atomically with the token-template change. `.claude/skills/design-create-design-system/kit/design-system-template.md` (§4.1); `.claude/skills/design-create-design-system/libraries/wcag-contrast.md` (`What Counts as Large Text?`); `.claude/skills/design-create-design-system/kit/quickref.md` (`Key Rules`); `.claude/skills/design-create-design-system/subroutines/tokens/color-system.md`

## 5. Complete registration and phase ownership

Register the eleventh check through `perSiteCheckIds()`, `runNamedCheck()`, `scripts/check-rendered-contrast.ts`, a validation subroutine, `SKILL.md`, `phases/per-site.md`, halt headers, report schema where needed, and the reference-index count. The current code and docs consistently describe ten checks, so partial registration would create immediate index/runtime drift. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`perSiteCheckIds`); `.claude/skills/test-audit-satellite-network/subroutines/phases/per-site.md` (ten-check process); `.claude/docs/reference-index.md` (satellite-audit row)

Add the blocking design-system → build → audit promise to the satellite blueprint's existing `## Phase Contracts` table, naming the semantic token/carrier artifact and `check-rendered-contrast` as enforcement owner. Cross-phase promises are required to name an enforcement layer, and this blueprint already uses that table for build/audit contracts. `.claude/docs/llm-context.md` (`Key Rules`); `.claude/docs/framework-overview.md` (`Verification`); `.claude/workspaces/seo/blueprints/satellite-network.md` (`Phase Contracts`)

# Risks

1. **The implementation brief is not yet executable.** It still says planning is pending, has no concrete deliverables, and does not carry the approved dependencies. Implementation synthesis must repair it before `I-ready`.
2. **Browser operation drift.** Updating only `render.mjs` would leave the adapter, operation schema, docs, tests, and installed copies inconsistent.
3. **False structural confidence.** A surface class alone is insufficient if arbitrary `text-*` or `prose-*` color utilities remain legal beneath it. The static pass must validate foreground roles as well as wrapper provenance.
4. **Incorrect image compositing.** A translucent tokenized scrim is not proof. Image/gradient text must resolve to an opaque backing or a bounded worst-case composite; unresolved evidence must halt.
5. **Empty failure evidence.** Reusing plain `AuditHalt` would satisfy the halt code but violate the structured evidence requirement because the current failure writer preserves a check row only for `LinkPayloadHalt`. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`failureChecks`)
6. **Scheme duplication or omission.** `dark` and `both` need distinct pass planning so dark-only output is not tested twice and dual-mode output is not tested only in its default scheme.
7. **Fixture overclaim.** `contrast_recorded_output` can prove audit behavior but cannot prove CDP media emulation, DOM visibility filtering, compositing, or ratio math.

# Simpler Alternative

Do not create a generic accessibility package, install axe-core, add a second browser stack, add a second sampler, or add verification-only DOM attributes. Keep one new pure audit module, one new managed-CDP evidence operation, and additive constraints on the existing token/composition/component carriers. This is the smallest architecture that still satisfies the approved structural-everywhere plus rendered-sample contract.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the approved planning synthesis before implementation approval.
- [ ] Freeze the normalized contrast token model and explicit `light`/`dark`/`both` execution semantics.
- [ ] Update the four design-system contract surfaces and `pattern-tokens-template.yaml` atomically.
- [ ] Constrain composition `background` and component prose/foreground classes to the closed semantic role vocabulary.
- [ ] Add and fully register the dedicated managed-CDP contrast-evidence operation.
- [ ] Add `contrast-core.ts` with pure evaluator and static-carrier functions.
- [ ] Extract one shared page sampler and retain `lighthouse_sample_size_per_site` as its only limit.
- [ ] Add `check-rendered-contrast` dispatch, wrapper, subroutine, halt codes, report evidence, and 10→11 documentation updates.
- [ ] Add `contrast_recorded_output` as a strictly parsed audit-boundary fixture seam.
- [ ] Add browser integration, pure evaluator, static scan, recorded audit, sample drift, and both observed regression fixtures.
- [ ] Add the satellite blueprint Phase Contract and verify its enforcement reference.
- [ ] Verify `dev-build-astro/verification-gates.json` remains unchanged.
- [ ] Run browser-core unit/integration/typecheck/install-parity verification, `bun run test:audit-satellite-network`, `bun run hooks:typecheck`, and `bun run hooks:verify`.

## Rebuttal Addendum

Claude's five-stage sequence is sound, and I accept its placement of `contrast-core.ts`, shared sampler extraction, atomic producer-contract batch, three-layer fixtures, and browser-core-first feasibility work. I also confirm the dependency question Claude left open: `js-yaml` and `@types/js-yaml` are already declared in the root manifest, so Stage 3 must use them without adding a dependency task. `package.json` (`dependencies` and `devDependencies`)

I disagree with three implementation-shaping details.

1. **Do not expose arbitrary evaluation as a `render_html` option. Use a bounded evidence operation.** `render_html` currently has one result shape and one CLI contract: it returns screenshot bytes, writes those bytes when `--output` is present, and otherwise writes the raw buffer to stdout. Adding `evaluate`/`evaluatedValue` makes that operation multi-mode and leaves the no-output CLI unable to return both image bytes and structured evidence cleanly. `.claude/browser-core/scripts/render.mjs` (`RenderOptions`, `renderHtml`, `flagsToOptions`, and CLI `render_html` branch)

   The framework's own browser-pack guidance says to prefer a structured canonical operation and use arbitrary `eval` only when no bounded operation exists. Here the required shape is known, so the browser extension should be a dedicated managed-render operation such as `extract_text_style_evidence`, accepting source plus `--color-scheme light|dark` and returning compact typed rows. It remains contrast-agnostic: browser-core reports computed style and background-chain evidence, while `contrast-core.ts` owns compositing policy, thresholds, and verdicts. `.claude/docs/browser-pack-authoring.md` (`## When to use eval`); `.claude/browser-core/scripts/browser-core.mjs` (`COMMAND_MAP` managed render path)

   This does require the canonical operation registry, adapter test, `SKILL.md` count/table, browser-pack enum, and authoring docs to move together; that is preferable to hiding a materially new output protocol behind screenshot flags. The live adapter test enumerates the canonical operation set and the browser-pack schema constrains the same names. `.claude/browser-core/tests/unit/adapter.test.mjs` (`COMMAND_MAP covers the canonical framework contract`); `.claude/schemas/browser-pack.schema.yaml` (`ops.items.properties.op.enum`); `.claude/browser-core/SKILL.md` (`Phase D` and operation table)

2. **Add `tokens.yaml` to preflight while retaining check-local parsing.** Claude is right not to replace `chosen-ds.json` globally, but leaving `requiredInputPaths` untouched is not required by that scope decision. Once `check-rendered-contrast` is unconditionally present in `perSiteCheckIds()`, `05-design-system/tokens.yaml` is a required per-site audit input. Its existence belongs in the existing preflight list so a missing carrier halts before expensive checks; its schema and semantic content should still be parsed exactly once inside the contrast-check boundary. Keep `chosen-ds.json` for the other current consumers rather than treating this as a migration. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`resolvePreflight`, `requiredInputPaths`, `runPerSiteStrict`, and `perSiteCheckIds`)

   This also matches the live producer handoff, which already passes `05-design-system/tokens.yaml` to the Astro build. The contrast path should formalize that existing carrier instead of allowing preflight to certify a site that cannot run its newly mandatory check. `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` (`buildDevBuildAstroHandoffInputs`)

3. **Install parity is a pre-sign-off verification step, not post-merge rollout.** The browser-core dev-home contract explicitly puts install and install verification in the local iteration workflow, and the root manifest exposes both commands. Because the shipped global copies are what framework consumers discover, implementation verification must run `browser-core:install` and `browser-core:install-verify` before the issue becomes `C-ready`; post-merge-only propagation would leave the implementation unverified in its actual shipped form. `.claude/browser-core/README.md` (`Shipped vs dev-home files` and `Local dev workflow`); `package.json` (`browser-core:install` and `browser-core:install-verify`)

One ambiguity in Claude's rendered-pass wording also needs to be closed during synthesis. “Default plus forced dark for dark-capable mode” is correct for `both`, but it can duplicate or mis-test `dark`. Preserve the explicit execution table from my position: `light` gets one default-light pass, `dark` gets one default-dark pass, and `both` gets default-light plus forced-dark. The token template exposes all three `theme_mode` values as distinct states, so tests must cover them distinctly. `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` (`meta.theme_mode` and `semantic.colors`)

Finally, Claude's generic evidence-payload warning is valid and should survive synthesis: compact excerpts and rows are appropriate, but truncation is not. The bounded operation should fail with structured context if its result cannot be returned, never silently cap the element set.

## Addendum Log

- 2026-07-21: Scaffold created at seed import.
- 2026-07-22: Added Codex's independent implementation position from the approved planning synthesis and live producer, browser-core, audit, and blueprint extension surfaces.
- 2026-07-22: Added Codex round-1 implementation rebuttal; accepted Claude's execution sequence and corrected the browser evidence surface, required-input preflight, installed-copy verification timing, and scheme-pass table.
