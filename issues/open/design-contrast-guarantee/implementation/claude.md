# Position

The approved planning brief (`planning/plan.md`) already settles *what* ships: a two-layer contrast contract (structural generation rules for every page, a sampled rendered check on the satellite audit chassis) with a W0 browser-core prerequisite, four halt codes, a shared sampler, and a `tokens.yaml`-bound input carrier. The implementation question is *how to sequence and shape the code* so the one genuinely new capability is de-risked first, the doc contract lands atomically, and every layer gets the test seam planning resolution #8 demands.

My position is a five-stage ordered execution plan with three implementation-shaping calls that planning left open:

1. **Browser-core stays contrast-agnostic.** W0 adds two *generic* render primitives — a `colorScheme` render option and a generic `evaluate` expression option whose value is returned on the render result — not a contrast-specific extraction API. The WCAG-aware DOM walker is an expression string owned by the audit skill and passed in. `normalizeRenderOptions` currently normalizes nine generic options with no color-scheme or evaluation surface (`.claude/browser-core/scripts/render.mjs:103`), and the module's internal `evaluateValue` already wraps `Runtime.evaluate` with exception mapping and `returnByValue` (`.claude/browser-core/scripts/render.mjs:504`) — exposing it through one render option is the smallest extension that serves this issue without teaching browser-core about WCAG.
2. **The pure evaluator lives in a new sibling module `scripts/contrast-core.ts`, not inside `audit-core.ts`.** Planning resolution #8 requires a browser-free pure-evaluator fixture layer separate from the recorded audit-boundary fixtures. `audit-core.ts` is already ~1,160 lines and exposes its test seam through a narrow export line (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:252`); the ratio math, alpha compositing, large-text classification, and the in-page extraction expression are pure and check-specific, so a sibling module imported by `audit-core.ts`'s `checkRenderedContrast` gives run-fixtures a direct import target without doubling the core file. Grounded absence: no color-math or contrast primitive exists under the surfaces consulted this pass — `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` contains no color functions, and the planning-phase repo grep for `contrast` under `.claude/skills/` matched only doc prose (recorded in `planning/plan.md` Findings).
3. **`tokens.yaml` resolution happens inside the check, and `requiredInputPaths` stays untouched.** The per-site preflight required-input list still demands `05-design-system/chosen-ds.json` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:559`); planning scopes carrier normalization to this check path only. Resolving `05-design-system/tokens.yaml` inside `checkRenderedContrast` and throwing `AuditHalt('MISSING_INPUTS', <path>)` when absent honors that scope without editing the stale global list — a `requiredInputPaths` change would be a repo-wide carrier decision this issue explicitly defers.

Sequencing: browser-core capability first (it is the blocking dependency and the only feasibility risk), contract docs second (independent, atomic batch), audit check third, fixtures fourth, verification and rollout last.

# Recommended Direction

**Stage 1 — W0 browser-core capability (first; blocking prerequisite).**

- Add `colorScheme?: 'light' | 'dark'` to `normalizeRenderOptions` (absent = no emulation, preserving current behavior byte-for-byte) (`.claude/browser-core/scripts/render.mjs:103`).
- In `renderHtml`, when `colorScheme` is set, send CDP `Emulation.setEmulatedMedia` with `features: [{ name: 'prefers-color-scheme', value: <scheme> }]` on the attached session *before* navigation, so the first style resolution already sees the forced scheme (`.claude/browser-core/scripts/render.mjs:737`).
- Add `evaluate?: string` to the render options: after load/fonts settle (the same point `computeCaptureClip` already evaluates content size), run the expression through the existing `evaluateValue` helper and return its `returnByValue` result as `evaluatedValue` on the render result (`.claude/browser-core/scripts/render.mjs:504`).
- Tests follow the existing two-layer convention: option-normalization unit tests beside `tests/unit/render.test.mjs`, live-Chrome coverage in the integration suite using `tests/helpers/render-harness.mjs` (`.claude/browser-core/tests/unit/render.test.mjs`).
- Propagation to the installed copies uses the existing installer, not manual copying: `bun run browser-core:install` then `browser-core:install-verify`, per the dev-home/shipped-form model (`.claude/browser-core/README.md`). This is a post-merge rollout step because the installer writes the user-global skill locations.

**Stage 2 — W1 + W2 + W4 contract docs (atomic batch, independent of Stage 1).**

Execute the planning checklist's doc edits exactly as written — §4.1 cross-product rewrite, `theme_mode` atomic-dark-or-light-only semantics, section-derived foreground rule, scrim/worst-case-composite rule, large-text canonicalization across the four surfaces, closed semantic surface-class vocabulary on composition `background`, paired-role constraint on `contentArea.proseClasses`, conditioned dark guidance in `tailwind-integration.md`, `whole-skill-default.md` wording check, and the satellite blueprint Phase Contract row. One commit batch so no doc window exists where the carrier vocabulary and the check's expectations disagree (regression constraint inherited from planning W5).

**Stage 3 — W3 audit check (depends on Stage 1 for the rendered layer).**

- New `scripts/contrast-core.ts`: relative-luminance/ratio math, large-text classification (≥18px normal / ≥14px bold), alpha compositing over an ancestor background chain, worst-case composite handling that returns `unresolved` for image/gradient backdrops without an opaque backing or proven scrim, the in-page extraction expression constant (visible text nodes → fg color, font size/weight, opacity, background chain, stable selector, excerpt), and the layer-1 static carrier validator.
- `checkRenderedContrast(siteRoot, handoff, config)` in `audit-core.ts`, dispatched from `runNamedCheck` and listed in `perSiteCheckIds()` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:322`, `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1123`).
- Layer 1 (every page): parse each `dist/**/*.html` with `node-html-parser` — already a root dependency and already version-labeled by the audit (`package.json:96`) — and validate semantic surface class presence, per-scheme resolution in `tokens.yaml`, and paired-role membership of emitted text/link/heading classes. No cascade simulation.
- Layer 2 (sampled): extract the existing page-kind-first/SHA-extras selector `lighthouseSampleFiles` into one shared `sampledPageFiles` helper with byte-identical selection semantics, used by both `checkLighthouse` and `checkRenderedContrast` and still bounded by `lighthouse_sample_size_per_site` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:603`). Render each sampled page default-scheme; add the forced-dark pass only when `tokens.yaml` declares a dark-capable `theme_mode` *and* the emitted CSS carries a matching `prefers-color-scheme: dark` block; any declaration/emission mismatch halts `CONTRAST_DARK_SCHEME_INVALID`.
- Parse `tokens.yaml` with `js-yaml`, the established repo-wide YAML parser (`.claude/skills/admin-bootstrap-operator-ds/libraries/admin-bootstrap-operator-ds-core.ts:6`); missing carrier → `AuditHalt('MISSING_INPUTS', <path>)`; `requiredInputPaths` unchanged.
- Recorded seam: `contrast_recorded_output` input beside `lighthouse_recorded_output` on the handoff inputs type (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:51`), with recorded-slug drift comparison mirroring the Lighthouse pattern → `CONTRAST_SAMPLE_DRIFT` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:748`).
- Halt codes `CONTRAST_BELOW_AA`, `CONTRAST_BACKGROUND_UNRESOLVED`, `CONTRAST_DARK_SCHEME_INVALID`, `CONTRAST_SAMPLE_DRIFT` join the `AuditHalt` inventory; structured evidence rows carry route, scheme, stable selector, text excerpt, fg, bg, measured ratio, required ratio.
- Registration completeness: thin `scripts/check-rendered-contrast.ts` wrapper following the three-line header convention (purpose / halt codes / fixtures) plus `runCli('check-rendered-contrast')` (`.claude/skills/test-audit-satellite-network/scripts/check-lighthouse.ts:1`); `run-per-site.ts` halt-code header extended (`.claude/skills/test-audit-satellite-network/scripts/run-per-site.ts:4`); `subroutines/validation/check-rendered-contrast.md` mirroring the Lighthouse subroutine shape; `SKILL.md` + `phases/per-site.md` 10→11; `.claude/docs/reference-index.md` audit row 10→11; `data/audit-report.schema.json` updated if check rows are schema-constrained.

**Stage 4 — W5 fixtures (depends on Stage 3).**

- Audit-boundary recorded fixtures in `test/run-fixtures.ts`, mirroring the `lighthouse-recorded.json` write-then-reference pattern (`.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:302`): both observed failure shapes failing, one passing, sample-drift, light-only-no-dark-pass, malformed-dark halting.
- Pure evaluator fixtures import `contrast-core.ts` directly: body-vs-large and bold boundaries, inherited/alpha backgrounds, hidden text, transparent ancestors, unresolved gradients/images.
- Browser-core integration coverage lands in Stage 1, not here.

**Stage 5 — verification and rollout (W6).**

`bun run test:audit-satellite-network`, browser-core unit + integration suites, `bun run hooks:typecheck`, `bun run hooks:verify`; assert `dev-build-astro/verification-gates.json` byte-unchanged; forward-only rollout note plus the client-path deferral recorded in done notes; post-merge `browser-core:install` mirror step.

# Risks

- **Emulation timing (highest technical risk).** `Emulation.setEmulatedMedia` must be in effect before first style resolution; applying it post-navigation would measure the wrong scheme and pass broken pages. Mitigation: send it immediately after session attach, before `Page.navigate`, and add an integration test asserting a `prefers-color-scheme: dark` media query actually matched in the rendered evidence.
- **Evidence payload size.** A long page can produce thousands of text nodes; `returnByValue` serializes the whole array in one CDP message. Mitigation: extract compact rows (no full DOM references), cap excerpt length, and add a large-page fixture; if a real site overflows, chunk the walk inside the expression — but do not silently truncate (no-silent-skip regression constraint).
- **Sampler extraction regression.** Extracting `lighthouseSampleFiles` into a shared helper risks perturbing Lighthouse sample selection. Mitigation: pure mechanical extraction, and the existing recorded Lighthouse drift/floor fixtures must pass unchanged as the proof.
- **False halts from the worst-case composite rule.** Legitimate designs over photos halt as `CONTRAST_BACKGROUND_UNRESOLVED` until they adopt the scrim rule. This is planned behavior (halt-with-scrim-rule pairing), but generation and enforcement must never disagree mid-landing — hence the atomic Stage 2 batch and single-issue landing.
- **`js-yaml` availability at audit runtime.** Usage is repo-wide but I did not confirm it in root `package.json` dependencies this pass; verify before Stage 3 and add it to the root manifest if absent (dependencies belong in project config, not one-off installs).
- **Installed-copy drift.** Browser-core changes are invisible to consumers until `browser-core:install` runs; the rollout step must be explicit in the implementation plan or the audit check will exercise a stale installed copy.

# Simpler Alternative

Ship only the static layer (carrier validation + doc contract) and defer W0 and the rendered pass. This would remove the browser-core dependency and most of the code, but it cannot measure actual rendered ratios, cannot catch compositing/inheritance failures, and contradicts the operator-locked rendered per-element mechanism — planning already rejected static-only and score-aggregated postures as the exact false assurance that shipped the defect. Not recommended; recorded only as the honest smaller option.

# Checklist

- [ ] **Stage 1 — browser-core (W0):**
  - [ ] `colorScheme` option in `normalizeRenderOptions` + `Emulation.setEmulatedMedia` before navigation in `renderHtml` (`render.mjs`).
  - [ ] `evaluate` option running through `evaluateValue` after load/fonts; result on render output as `evaluatedValue`.
  - [ ] Unit tests (option normalization, defaults preserved) + integration tests (dark media query matches; evaluated value round-trips) via `tests/helpers/render-harness.mjs`.
  - [ ] All existing render options/behavior preserved; existing render tests pass.
- [ ] **Stage 2 — contract docs (W1/W2/W4), one batch:**
  - [ ] `design-system-template.md` §4.1 cross-product rewrite; `theme_mode` atomic semantics (frontmatter + §2.3/§2.4 + `pattern-tokens-template.yaml`); section-derived foreground rule; scrim/worst-case-composite rule.
  - [ ] Large-text ≥18px/≥14px-bold canonicalized across `design-system-template.md`, `quickref.md`, `wcag-contrast.md`, `subroutines/tokens/color-system.md`.
  - [ ] Composition `background` → closed semantic surface-class vocabulary (`design-create-compositions/kit/contracts.md`); `contentArea.proseClasses` paired-role constraint (`design-create-components/kit/contracts.md`).
  - [ ] `tailwind-integration.md` dark guidance conditioned; `whole-skill-default.md` wording verified; satellite blueprint Phase Contract row added.
- [ ] **Stage 3 — audit check (W3):**
  - [ ] `scripts/contrast-core.ts`: ratio math, large-text rule, compositing, unresolved handling, extraction expression, static validator.
  - [ ] `checkRenderedContrast` in `audit-core.ts`; id in `perSiteCheckIds()`; branch in `runNamedCheck`.
  - [ ] Shared `sampledPageFiles` extraction; both checks consume it; `lighthouse_sample_size_per_site` unchanged.
  - [ ] `tokens.yaml` in-check resolution via `js-yaml` (verify root dependency); `requiredInputPaths` untouched.
  - [ ] Dark-pass gate (declaration + emitted CSS) with `CONTRAST_DARK_SCHEME_INVALID`; four halt codes in `AuditHalt` inventory; structured evidence rows.
  - [ ] `contrast_recorded_output` input + drift comparison; wrapper script; validation subroutine doc; `run-per-site.ts` header; SKILL.md + `phases/per-site.md` + reference-index 10→11; `audit-report.schema.json` if constrained.
- [ ] **Stage 4 — fixtures (W5):**
  - [ ] Recorded fixtures: dark-desync failing, link-on-dark failing, passing, sample-drift, light-only, malformed-dark.
  - [ ] Pure evaluator fixtures against `contrast-core.ts` exports.
- [ ] **Stage 5 — verification/rollout (W5/W6):**
  - [ ] `bun run test:audit-satellite-network`; browser-core suites; `bun run hooks:typecheck`; `bun run hooks:verify`.
  - [ ] `verification-gates.json` byte-unchanged; deterministic sampling across runs; no silent element skips.
  - [ ] Post-merge `browser-core:install` + `browser-core:install-verify`; forward-only note; client-path deferral in done notes.

## Rebuttal Addendum

Codex's independent position and mine converge on most of the load-bearing shape: a pure `scripts/contrast-core.ts` module owning ratio math and static-carrier validation (both positions derived it independently), one shared sampler extracted from the Lighthouse selector bounded by the existing `lighthouse_sample_size_per_site`, `tokens.yaml` parsed once at one boundary, producer/doc constraints landing before the check activates, and the recorded seam proving audit behavior but never CDP emulation or ratio math. The rebuttal below records two concessions, one adopted sharpening, one maintained pushback on the main fork, and two smaller corrections.

**Concede: plain `AuditHalt` drops the structured evidence — Codex caught a real gap in my plan.** Confirmed live: `runPerSite` catches any `AuditHalt` into `failPerSite`, and `failureChecks` preserves a `CheckResult` row only for `LinkPayloadHalt` — every other halt writes `checks: []` into `deploy-readiness.json` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:465`). My position specified structured per-element evidence rows but wired the four contrast codes as plain `AuditHalt`s, which would silently discard those rows at the failure boundary — exactly the empty-evidence outcome the planning brief forbids. Adopt Codex's fix: generalize the check-carrying halt pattern (a shared halt subclass carrying `checkResult`, with `failureChecks` testing the base) so `CONTRAST_BELOW_AA` and its siblings retain their evidence rows in the failure readiness artifact. This slots into my Stage 3 with no ordering change.

**Concede: my dark-pass gate false-halts dark-only systems; adopt the explicit `light`/`dark`/`both` execution semantics.** My gate required emitted CSS to carry a `prefers-color-scheme: dark` block whenever `tokens.yaml` declares a dark-capable mode. For `theme_mode: "dark"` — a legal declared value (`.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml:21`) — dark is the base rendering with no media block required, so my gate would raise `CONTRAST_DARK_SCHEME_INVALID` on a correct system. Codex's tri-state semantics fix this: `light` = default pass only, dark media output invalid; `dark` = default pass renders the dark base, no duplicate forced pass; `both` = default pass plus forced-dark pass, media block required. Adopt verbatim into Stage 3's pass planning and the Stage 4 fixture matrix (the light-only and malformed-dark fixtures gain a dark-only sibling).

**Adopt: the additive role-map normalization in `pattern-tokens-template.yaml`.** Codex's proposal extends the existing `semantic.colors.<scheme>` carrier and `accessibility.contrast` thresholds rather than adding a second token system — confirmed live: the template already separates light/dark semantic color blocks and carries the AA thresholds (`.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml:118`). This is the concrete shape my Stage 2 left as "theme_mode atomic semantics + template edits"; Codex's version is sharper and inherits planning's strict-parse posture. Adopt, including the parser rejections (missing role references, incomplete dark mappings, unknown surface roles, duplicate wrapper classes, unproven image/gradient surfaces).

**Maintain: generic render primitives, not a dedicated `extract_contrast_evidence` operation.** This is the one real fork. Codex's registration inventory is accurate — and it is the strongest argument *against* the dedicated operation, because that inventory only binds the new-operation path. A canonical operation must join the browser-pack op enum (`.claude/schemas/browser-pack.schema.yaml:100`), the adapter map, the authoring doc's canonical list, the `SKILL.md` operation table and count, self-check/help output, tests, and installed-copy parity. Two generic options on `render_html` ride that operation's existing registration; only its signature string and docs update. Three further points:

1. *Generic evaluation is already canonical vocabulary here; contrast-specific extraction is not.* The op enum and live adapter both carry a generic `eval` operation on the interactive engine (`.claude/browser-core/scripts/browser-core.mjs:91`). An `evaluate` render option is the managed-path analogue of an existing primitive, not a foreign concept — whereas no operation in the registry encodes a domain-specific record schema the way `extract_contrast_evidence` would.
2. *Evidence-shape coupling is the hidden cost Codex's split does not price.* Codex keeps WCAG verdicts in `contrast-core.ts` but moves the record schema — selector, excerpt, compositing inputs, typed unresolved reason — into browser-core. That schema will evolve with the check (text-shadow, blend modes, payload chunking); under Codex's shape every evolution is a browser-core release plus two-location installer propagation (`.claude/browser-core/README.md`), while under audit-owned expressions it is a single-skill change with browser-core untouched.
3. *The "multi-mode" objection does not apply to the proposed shape, and the screenshot is not waste.* `evaluatedValue` is additive — rendering behavior, options, and outputs are unchanged whether or not `evaluate` is passed, so `render_html` gains no mode switch. And the screenshot produced alongside the evidence is directly useful: the check can attach the failing page's rendered image under the failing scheme to the failure row's `evidence_paths`, which a records-only operation cannot do without a second render.

Reconciliation offer for synthesis: if the no-flag separation is judged to matter more than registration cost, the middle that preserves both positions' real concerns is a *generic* managed-path evaluate operation (the render-engine mirror of the interactive `eval`), never a contrast-named one. Browser-core stays contrast-agnostic either way; that property is not negotiable in my position.

**Sharpen Codex's emulation timing bound.** "Before navigation readiness is evaluated" is too late a bound: `Emulation.setEmulatedMedia` must be sent before `Page.navigate` itself, so the *first* style resolution already sees the forced scheme — a post-navigation-pre-readiness application can leave first-paint styles computed under the wrong scheme. My Stage 1 keeps the stricter bound plus the integration test asserting the dark media query actually matched in extracted evidence.

**Minor: Codex checklist item 1 belongs to the lifecycle, not the execution plan.** Rewriting `implementation/plan.md` from the approved synthesis is the implementation-synthesis pass's own job under the consult lifecycle; carrying it as an execution checklist item mixes consult mechanics into the stage plan. Both positions otherwise agree the scaffold must be rebuilt before `I-ready`.

Codex's blueprint Phase Contract item, the 10→11 registration completeness set, and the foreground-role static validation are convergent with my Stages 2–3 and need no arbitration.

## Addendum Log

- 2026-07-21: Scaffold created at seed import.
- 2026-07-22: Independent Claude implementation position written from `implementation/plan.md` + inherited `planning/plan.md`; live grounding over browser-core render surfaces, audit chassis, wrapper/fixture conventions, and repo YAML/HTML-parsing precedents.
- 2026-07-22: Round-1 rebuttal written against Codex's independent implementation position: conceded the `failureChecks` evidence-drop gap and the dark-only false-halt (adopting tri-state scheme semantics and the role-map template shape); maintained generic render primitives over a dedicated contrast operation, with a generic-evaluate-operation reconciliation offered to synthesis.
