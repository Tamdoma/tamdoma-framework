# Planning Brief: design-contrast-guarantee

## User Intent Snapshot

- **Requested change:** Make the generated design-system + Astro build pipeline guarantee readable contrast on every rendered section, so no generated site ships foreground/background pairings below the design system's stated WCAG AA threshold.
- **Outcome sought:** Every foreground color the generated layout can place on a section contrasts with that section's actual rendered background — across all color schemes the design system ships and all section-background variants it emits.
- **Why this matters now:** A generated satellite network shipped multiple sites with primary content at ~1.0–1.5:1 contrast (effectively invisible): light text on white sections under OS dark preference, dark "inverse" text on dark heroes, and link text in the same color family as its section background. The failure is generator-level and will reproduce on every future site with a dark scheme or dark sections.
- **Constraints and exclusions:** Keep WCAG AA as the threshold (4.5:1 body, 3:1 large text). Do not restyle per-site brand palettes or the design pool. The one-off dist patches already applied to the live network are out of scope; the fix is forward-looking generator/design-system behavior. Enforcement mounts only in the satellite-network pipeline for now; the client-site build path inherits the sharpened generation contract but no new gate (operator-locked).
- **Decision trigger:** The four planning forks (enforcement locus, dark-scheme posture, check mechanism, coverage scope) were settled by the operator in the grill round; both consultants confirmed them through independent positions plus two rebuttal rounds, and this synthesis records the merged direction. Planning completes when the operator approves this brief for implementation planning.

## Observed Symptom

Across the generated network, built pages shipped foreground/background pairings around 1.0–1.5:1 contrast in two recurring shapes:

- Under an OS `prefers-color-scheme: dark` preference, a design-system `@media (prefers-color-scheme: dark)` block recolored base text/tokens (base `html` color, `--color-text-inverse`, surface tokens) but left section backgrounds at their light-mode values. Result: light base text on hardcoded-white content sections, and dark "inverse" text on dark hero sections — on the same page.
- Independently of color scheme, section-scoped foreground colors keyed to a light background (the default link color, a heading accent) were rendered inside sections with dark or strongly-colored backgrounds (e.g. citation links inside a dark "sources" band), producing same-family-on-same-family text.

## Expected Behavior

Every foreground color the generated layout can place on a section must contrast with that section's actual rendered background — across all color schemes the design system ships and all section-background variants it emits — at the design system's own stated WCAG AA threshold. A design system that ships a dark color scheme must flip section backgrounds and foregrounds together (or not ship that scheme); a fixed link/heading color must never be emitted onto a section background it does not contrast against.

## Violated Intent And Broken Contract

The design-system skill's contract explicitly promises accessible contrast: `design-system-template.md` §4.1 ships a "Color Contrast Matrix", §2.4 carries dark-mode token tables with a Contrast column, `quickref.md` states "WCAG AA contrast: 4.5:1 body, 3:1 large text", and `libraries/wcag-contrast.md` is a full WCAG reference. But the guarantee is scoped to a small fixed matrix of token pairings (`text-primary`/`text-secondary` on `surface-base`, `text-inverse` on `brand-primary`, `brand-accent` on `surface-base`), while the rendered layout produces a far larger cross-product: (every foreground token) × (every section-background variant) × (each color scheme). The dark-mode media block widens the gap by flipping foreground tokens independently of section backgrounds. Nothing verifies the rendered cross-product, so the matrix gives false assurance while emitted pages fall to ~1.1:1.

## Scope

- The dark-mode media block recolors `:root`/html tokens (base text, inverse text, surfaces) but section backgrounds set via inline style or non-token classes do not participate, so foreground and background desynchronize under an OS dark preference.
- Section-scoped foreground colors (default anchor color, heading accent) are emitted onto sections whose background is dark or strongly colored, with no contrast check for that specific pairing.
- The design-system contrast matrix enumerates a handful of nominal token pairs and omits both the dark-mode cross-product and the link-on-colored-section case.
- No generation or audit step re-checks contrast against the actually-rendered background per element; contrast is asserted against the matrix, not against what ships. (The satellite audit's Lighthouse accessibility floor exists but did not block these pages; see Findings.)
- The current composition `background` and component `contentArea.proseClasses` contracts accept free Tailwind strings and the layout-plan schema carries no semantic surface role, so nothing structurally prevents an arbitrary background beside a fixed foreground.

## Non-Goals

- No changes to per-site brand palettes or the curated design pool.
- No re-patching of already-built dist artifacts; the prior network-wide dist remediation stays a one-off.
- No change to the WCAG AA threshold itself; the defect is coverage and enforcement, not the number.
- No enforcement mount in the client-site build path (`dev-build-astro/verification-gates.json` unchanged); client sites inherit the sharpened generation contract only. Deferred, not rejected — operator-locked in the grill round.
- No full-sweep rendering of every page; the enforced check samples deterministically. Every-page safety comes from the structural generation rules, not from exhaustive rendering.
- No Playwright or parallel browser engine; the dark-pass capability extends the existing managed-CDP path.
- No `data-surface-token` (or any new verification-only DOM attribute); surface identity rides the existing composition `background` carrier.
- No axe-core; the binding engine is a focused computed-style evaluator on the managed CDP session.
- No second sampling algorithm or second sample-size setting; both Lighthouse and contrast use one extracted sampler and the existing `lighthouse_sample_size_per_site` value.

## Deliverables

Planning-phase deliverables (this folder) — all present:

- This synthesized decision brief settling enforcement locus, dark-scheme posture, check mechanism, coverage scope, and every implementation-shaping question the consultant passes surfaced.
- Consultant positions and rebuttals from Claude and Codex (two rebuttal rounds, operator-authorized).
- The execution-grade checklist below, to be inherited by `implementation/plan.md`.

## Inputs Reviewed

- Seed report: `issues/open/design-contrast-guarantee.md` (imported; also recorded as lifecycle `seed_path`).
- Grounding pass over the design-system contract, Astro build gates, satellite audit surfaces, and browser-core render surfaces (see `## Grounding Anchors`).
- `planning/claude.md` and `planning/codex.md`: independent positions, round-1 rebuttals, and round-2 rebuttals.

## Findings

- `design-create-design-system/kit/design-system-template.md` §4.1 "Color Contrast Matrix" enumerates exactly four pairings; §2.3/§2.4 define light/dark surface and text token tables (with a Contrast column), and frontmatter carries `theme-mode: [dark|light|both]` — the template structurally invites dark schemes without a cross-product guarantee.
- `design-create-design-system/kit/quickref.md` states the AA rule (4.5:1 body, 3:1 large) as a key rule; `libraries/wcag-contrast.md` provides full ratio tables including dark-surface guidance.
- `dev-build-astro/libraries/tailwind-integration.md` documents `darkMode: 'class' // or 'media'`, `dark:` utility usage, and a `prefers-color-scheme`-keyed toggle script — a documented origin for dark-scheme emission in built sites.
- `dev-build-astro/verification-gates.json` registers ~13 blocking build gates — an established extension point, deliberately left unchanged per the operator-locked enforcement locus. No existing gate checks contrast (grounded absence: repo-wide grep for `contrast` under `.claude/skills/` matches no `dev-build-astro/scripts/verify-*` file).
- `test-audit-satellite-network` runs Lighthouse with a required `accessibility` score floor over a deterministic sample (home + first page per page kind + SHA-256-ordered extras, bounded by `lighthouse_sample_size_per_site`). The floor's sampled, default-scheme, score-aggregated coverage did not block the shipped failures — the existing audit primitive under-covers the cross-product.
- The satellite audit chassis provides the complete skeleton for a new check: per-site checks are a deterministic id list dispatched by name (`perSiteCheckIds()` → `runNamedCheck()`), halt codes are owned in `audit-core.ts`, each check ships a thin `runCli` wrapper script plus a validation subroutine doc, and evidence-heavy checks support a recorded-output fixture channel (`lighthouse_recorded_output`).
- The live blueprint/build handoff carries `05-design-system/tokens.yaml` (`orchestrator-wrapper.ts` `buildDevBuildAstroHandoffInputs`), while the audit engine's `requiredInputPaths` demands `05-design-system/chosen-ds.json` and `check-lighthouse.md` names `layout-plan.json` — a carrier drift the contrast check must not inherit.
- The browser-core render engine is CDP-only (Playwright path removed in issue `06-unify-render-engine`); `normalizeRenderOptions` exposes no color-scheme option and `renderHtml` exposes no evaluated-DOM output, but the module already owns `Runtime.evaluate` internally via `evaluateValue` — so the dark pass and evidence extraction are an operation-surface extension, not a new browser stack.
- `libraries/wcag-contrast.md` defines large text as ≥18px normal or ≥14px bold while `tokens/color-system.md` says "18pt+" — a threshold-vocabulary conflict that would change pass/fail results at the 3:1 boundary.
- `pattern-tokens-template.yaml`'s photo treatment is a translucent RGBA overlay, so token provenance alone does not make text-over-image contrast deterministic; the composite still depends on image pixels.
- `_shared/libraries/impeccable-design-contract/reference/color-and-contrast.md` and `test-audit-deliverable/libraries/rules/design.md` carry contrast prose guidance — advisory, not enforced against rendered output.

## Judge Synthesis

Both consultants confirmed the operator-locked forks and converged on the same load-bearing architecture: structural generation rules carry the every-page guarantee, a sampled rendered check on the existing audit chassis is the binding enforcement, one shared deterministic sampler serves both Lighthouse and contrast, the design-system contract sharpening applies to all consumers, and no client-path gate mounts. The rebuttal rounds resolved every disagreement on evidence; no fork remains for the operator.

Resolutions, with the winning argument:

1. **Surface-identity carrier — closed semantic background-class vocabulary on the existing composition `background` field (converged round 2).** Codex's original `data-surface-token` attribute would have obligated three emitting contracts to stamp a verification-only marker; Claude's original free-CSS inference would have required the static scan to recreate selector matching, specificity, and cascade behavior. Both sides withdrew: composition `background` stops being a free Tailwind string and becomes one role-bearing semantic surface class per text-bearing wrapper, whose generated CSS definition must resolve through the corresponding scheme token. The class itself is the statically parseable identity; no new attribute, no cascade simulation.
2. **Static layer scope — semantic-carrier validation, not CSS simulation (Codex's correction, accepted with Claude's sharpening).** The every-page scan proves each text-bearing section carries a semantic surface identity that resolves in `tokens.yaml` for every declared scheme, and — the sharpening — that the section's emitted text/link/heading classes come from that surface's paired role set. This is a schema/vocabulary check that catches the citation-link-on-dark-band shape on unsampled pages; the rendered sample remains the only binding color measurement.
3. **Unresolved backgrounds — halt, paired with a generation-side scrim rule (merged).** Codex's halt-on-unresolved stance won over Claude's enumerate-as-evidence stance (unread skip evidence recreates false assurance), but Claude's pairing condition was accepted: the generation contract must simultaneously require an opaque semantic backing or a token-driven scrim behind text-on-image/gradient — and Codex sharpened that the scrim needs a worst-case-composite proof, because a translucent overlay token does not by itself make image-backed text deterministic. With that rule in place, `CONTRAST_BACKGROUND_UNRESOLVED` signals a real generation defect, never noise.
4. **Binding engine — bespoke computed-style evaluator on managed CDP; axe-core withdrawn (Codex's correction, accepted).** No axe dependency exists anywhere in the repo, and converting axe's "incomplete" results into the blocking unresolved-evidence contract would erase its claimed simplicity. The bespoke evaluator matches the operator-settled per-element mechanism.
5. **Browser capability — explicit prerequisite workstream (joint discovery).** Both rebuttals independently found the dark pass assumes a capability that does not exist: browser-core is CDP-only with no color-scheme emulation and no evaluated-DOM render output. The plan carries a browser-core workstream (`Emulation.setEmulatedMedia` + evaluated contrast-evidence extraction + tests) as an explicit dependency, reusing the module's existing `Runtime.evaluate` plumbing.
6. **Sampling — one unbiased shared sampler (Codex's correction, accepted).** Claude withdrew both the separate `contrast_sample_size_per_site` key and the inline-background bias for extras; the existing SHA-ordered algorithm and `lighthouse_sample_size_per_site` value serve both checks, and the structural layer covers the class of pages the bias was aimed at.
7. **Input carrier — normalize to `tokens.yaml` + shared sitemap sampler (Codex's finding, accepted).** The contrast check binds to the live carrier, not the audit engine's stale `chosen-ds.json`/`layout-plan.json` assumptions; normalization is scoped to this check path, not a repo-wide carrier migration.
8. **Fixture channels — `contrast_recorded_output` as an audit-boundary seam only (Claude's channel, Codex's layering).** Recorded evidence makes audit-core fixtures, halt-code mapping, and sample-drift tests browser-free, but it does not exercise emulation, background resolution, or ratio math — those need pure evaluator fixtures plus browser-core integration coverage as separate test layers.
9. **Halt vocabulary — merged set:** `CONTRAST_BELOW_AA`, `CONTRAST_BACKGROUND_UNRESOLVED`, `CONTRAST_DARK_SCHEME_INVALID`, `CONTRAST_SAMPLE_DRIFT`, owned in `audit-core.ts` beside the existing inventory.
10. **Registration completeness and cross-phase promise (Codex's additions, accepted).** Check registration spans `perSiteCheckIds()`/`runNamedCheck` dispatch, thin wrapper script, validation subroutine doc, `SKILL.md` and `phases/per-site.md` 10→11 per-site check counts, the reference-index row, and a satellite blueprint Phase Contract from `per-site-design-system` through `per-site-build` to `per-site-audit` naming the semantic surface carrier and the rendered-contrast check as enforcement owner.

## Decision

Implement one closed contrast contract with two enforcement layers, on the operator-locked posture (satellite-subroutine-only enforcement; dark only if fully token-driven; rendered per-element check; skill-level contract for all consumers with sampled enforcement):

- **Generation layer (every page, all consumers):** the design-system contract is rewritten around the reachable rendered cross-product (foreground role × text-bearing section-surface role × shipped scheme); `theme_mode` `dark`/`both` is valid only when light/dark semantic mappings are complete and flip atomically, otherwise the system emits light-only; section foreground families (body, heading, muted, link, inverse) derive from their section's surface; text over images/gradients requires an opaque semantic backing or a token-driven scrim with a worst-case-composite proof; composition `background` becomes a closed semantic surface-class vocabulary and component prose classes are constrained to the surface's paired role set.
- **Enforcement layer (satellite audit):** a new `check-rendered-contrast` per-site check statically validates the semantic carrier on every built page, then renders the shared deterministic sample through the extended managed-CDP path — default scheme always, forced `prefers-color-scheme: dark` only when `tokens.yaml` declares a dark-capable mode and the emitted CSS matches the declaration — walks visible text elements, resolves effective foreground and worst-case composited background, and halts below AA with structured per-element evidence.
- **Prerequisite:** browser-core gains color-scheme emulation and evaluated contrast-evidence extraction before the rendered dark pass can run.

## Dependencies

- **Browser-core capability extension (blocking for the rendered pass):** `Emulation.setEmulatedMedia` color-scheme support plus an evaluated contrast-evidence extraction path in `.claude/browser-core/scripts/render.mjs`, with browser-core tests, mirrored to installed copies per browser-core's install model. Ordered first in execution.
- **Large-text canonicalization (blocking for fixtures):** one project-canonical definition (≥18px normal or ≥14px bold, from `wcag-contrast.md`) aligned across the four design-system doc surfaces before ratio-boundary fixtures are frozen.
- **Carrier normalization (blocking for the check path):** the contrast check binds to `05-design-system/tokens.yaml` and the shared sitemap sampler, not `chosen-ds.json`/`layout-plan.json`.

## Detailed Checklist

- [ ] **W0 — Browser-core prerequisite (managed-CDP capability):**
  - [ ] Expose color-scheme emulation in the managed render path via CDP `Emulation.setEmulatedMedia` (render option or dedicated operation) in `.claude/browser-core/scripts/render.mjs` / `browser-core.mjs` operation surface.
  - [ ] Add an evaluated contrast-evidence extraction path (visible text nodes → foreground color, font size, font weight, opacity, effective composited background chain) reusing the existing `evaluateValue`/`Runtime.evaluate` plumbing.
  - [ ] Browser-core tests for both capabilities; preserve all existing render options and behavior.
  - [ ] Mirror the change to installed browser-core copies per its install model.
- [ ] **W1 — Design-system contract (all consumers):**
  - [ ] Rewrite `design-system-template.md` §4.1 from the four-pairing matrix to the reachable rendered cross-product rule; the per-system matrix becomes generated coverage output, not a fixed stub. Text-role/surface-role combinations only — decorative colors are not in scope.
  - [ ] Bind dark emission to `theme_mode` semantics: `light` = no dark media output; `dark`/`both` valid only when light/dark semantic surface, text, and brand-on-color mappings are complete and switch atomically; incomplete mappings force light-only emission (template frontmatter + §2.3/§2.4 tables + `pattern-tokens-template.yaml` semantics).
  - [ ] Add the section-derived foreground rule: body, heading, muted, link, and inverse/on-brand roles resolve from the section's surface context; no single global fixed foreground.
  - [ ] Add the deterministic-background rule: text over images/gradients requires an opaque semantic backing or a token-driven scrim whose worst-case composite across the permitted backdrop range meets the foreground's threshold; anything else is invalid generation.
  - [ ] Canonicalize large text as ≥18px normal / ≥14px bold across `design-system-template.md`, `quickref.md`, `wcag-contrast.md`, and `subroutines/tokens/color-system.md`.
- [ ] **W2 — Carrier constraint and build guidance:**
  - [ ] Reshape composition `background` (`design-create-compositions/kit/contracts.md`) from a free Tailwind string to a closed semantic surface-class vocabulary — one role-bearing class per text-bearing wrapper — whose generated CSS resolves through the corresponding scheme token.
  - [ ] Constrain component `contentArea.proseClasses` (`design-create-components/kit/contracts.md`) so section text/link/heading classes come from the section surface's paired role set.
  - [ ] Condition `dev-build-astro/libraries/tailwind-integration.md` dark-mode guidance (`darkMode` config, `dark:` usage, toggle script) on the token-driven precondition.
  - [ ] Verify `dev-build-astro/subroutines/phases/whole-skill-default.md` consumption rules still hold (exact prose-class preservation) against the constrained vocabulary; adjust wording where the contract references free strings.
- [ ] **W3 — Satellite audit check `check-rendered-contrast`:**
  - [ ] Normalize this check's inputs to the live `05-design-system/tokens.yaml` carrier and the shared `03-ia/sitemap.json` + `dist/**/*.html` sampler; do not extend the `chosen-ds.json`/`layout-plan.json` path.
  - [ ] Layer 1 (static, every page): each text-bearing section carries a semantic surface class; the identity resolves in `tokens.yaml` for every declared scheme; emitted text/link/heading classes belong to that surface's paired role set. Schema/vocabulary validation only — no cascade simulation.
  - [ ] Layer 2 (rendered, sampled): extract the existing page-kind-first/SHA-extras selector into one shared helper used by both Lighthouse and contrast, bounded by the existing `lighthouse_sample_size_per_site`; render each sampled page default-scheme, plus a forced-dark pass only when `tokens.yaml` declares dark-capable mode and emitted CSS carries the matching dark block (declaration/emission mismatch → `CONTRAST_DARK_SCHEME_INVALID`); per-element AA computation with thresholds and large-text rule from `wcag-contrast.md`.
  - [ ] Halt codes `CONTRAST_BELOW_AA`, `CONTRAST_BACKGROUND_UNRESOLVED`, `CONTRAST_DARK_SCHEME_INVALID`, `CONTRAST_SAMPLE_DRIFT` owned in `audit-core.ts` beside the existing inventory; structured failure evidence: route, scheme, stable selector, text excerpt, foreground, background, measured ratio, required ratio.
  - [ ] Registration: check id in `perSiteCheckIds()` with a `runNamedCheck` branch; thin `scripts/check-rendered-contrast.ts` wrapper via `runCli`; `subroutines/validation/check-rendered-contrast.md` mirroring the Lighthouse subroutine shape; `SKILL.md` and `phases/per-site.md` per-site check count 10→11; `.claude/docs/reference-index.md` row updated; `run-per-site.ts` halt-code header list and `data/audit-report.schema.json` updated if check rows are schema-constrained.
  - [ ] `contrast_recorded_output` handoff input mirroring `lighthouse_recorded_output`, scoped as the audit-boundary fixture seam.
- [ ] **W4 — Blueprint Phase Contract:**
  - [ ] Add a `per-site-design-system → per-site-build → per-site-audit` Phase Contract in `.claude/workspaces/seo/blueprints/satellite-network.md` naming the semantic surface carrier and `check-rendered-contrast` as enforcement owner, following the existing motion/image/markdown contract rows.
- [ ] **W5 — Fixtures and verification (three layers):**
  - [ ] Audit-boundary recorded fixtures in `test/run-fixtures.ts`: both observed failure shapes failing (dark-mode desync; fixed link color on a dark section), one passing fixture, a sample-drift case, a light-only fixture proving no dark pass runs, and a malformed-dark fixture halting structurally.
  - [ ] Pure evaluator fixtures: body-vs-large and bold boundaries, inherited/alpha backgrounds, hidden text, transparent ancestors, unresolved gradients/images.
  - [ ] Browser-core integration coverage for color-scheme emulation and evidence extraction.
  - [ ] Verification run: `bun run test:audit-satellite-network`, browser-core verification for the managed render path, `bun run hooks:typecheck`, `bun run hooks:verify`.
  - [ ] Regression constraints: the four W1 doc surfaces land together; no silent element skips anywhere in the check; sample selection deterministic across runs; `dev-build-astro/verification-gates.json` byte-unchanged.
- [ ] **W6 — Rollout:**
  - [ ] Satellite pipeline only; forward-only (no re-processing of live networks); client-path enforcement recorded as a deferred follow-up in the issue's done notes.

## Acceptance Criteria

- [ ] **Structural (every page, by generation rule):** a design system ships a dark color scheme only when every section background derives from theme tokens flipped atomically with foreground tokens; otherwise no `prefers-color-scheme: dark` block is emitted. No section keeps a light-mode background while its text flips to a dark-mode color (or vice versa).
- [ ] **Structural (every page, by generation rule):** every text-bearing section wrapper carries a closed semantic surface class resolving in `tokens.yaml` per declared scheme, and its link/heading/muted foregrounds come from that surface's paired role set; no default/fixed foreground color is emitted onto a section background it does not contrast against at WCAG AA. Text over images/gradients has an opaque semantic backing or a proven worst-case scrim.
- [ ] **Enforced (sampled, rendered):** the `check-rendered-contrast` satellite check renders the shared deterministic sample (home + first page per page kind + SHA-256-ordered extras) under the default scheme — and under forced `prefers-color-scheme: dark` when a valid dark scheme ships — walks visible text elements, computes each element's WCAG ratio against its effective composited background, and halts the pipeline on any pairing below AA (4.5:1 body, 3:1 large text at ≥18px normal / ≥14px bold), on any unresolvable background, on any dark declaration/emission/carrier breach, and on sample drift.
- [ ] The design-system contrast contract states the rendered cross-product rule (foreground role × section surface × scheme) instead of the fixed four-pairing matrix, with one canonical large-text definition across all four doc surfaces.
- [ ] The two observed failure shapes exist as recorded fixtures that fail the check; evaluator and browser-core layers carry their own test coverage; `dev-build-astro/verification-gates.json` is unchanged.

## Constraints And Exclusions

- The observed reproduction was remediated locally at the built-artifact level (removing the dark-mode media block network-wide; forcing class-less prose/citation anchors to inherit their section's text color). Those dist patches are one-off remediations and are out of scope; only the forward constraint remains: the generator/design system must produce contrast-safe output with no post-build patching.
- Do not change per-site brand palettes or the design pool; the fix belongs in how the generator guarantees contrast.
- Keep the design system's WCAG AA target as the threshold.
- Carrier normalization is scoped to the contrast check path; a repo-wide `chosen-ds.json` migration is out of scope for this issue.

## Done Means

Planning is done when the operator approves this synthesis; the issue then moves to implementation planning, inheriting the W0–W6 checklist, the merged halt vocabulary, and the three named dependencies.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for the skill rows consulted (partial read: Skills section; remaining sections not needed for this issue); its test-audit row's "10 quality-gate checks" count is a named update target.
- `.claude/skills/design-create-design-system/kit/design-system-template.md` - carries §4.1 Color Contrast Matrix, §2.3/§2.4 light/dark token tables, `theme-mode` frontmatter.
- `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` - live `meta.theme_mode`, semantic color carrier, and translucent `photo_treatment.overlay_color` example.
- `.claude/skills/design-create-design-system/kit/quickref.md` - states the WCAG AA rule and binds `libraries/wcag-contrast.md`.
- `.claude/skills/design-create-design-system/libraries/wcag-contrast.md` - WCAG ratio reference tables and the canonical large-text definition.
- `.claude/skills/design-create-design-system/subroutines/tokens/color-system.md` - conflicting large-text vocabulary and token output contract.
- `.claude/skills/design-create-compositions/kit/contracts.md` - current free Tailwind section-background carrier; the field the closed vocabulary reshapes.
- `.claude/skills/design-create-components/kit/contracts.md` - current fixed prose/link class carrier.
- `.claude/skills/design-pick-from-pool/schemas/layout-plan.schema.json` - confirms the satellite layout section entry carries no semantic surface role.
- `.claude/skills/dev-build-astro/libraries/tailwind-integration.md` - documented dark-mode emission path (`darkMode` config, `dark:` usage, `prefers-color-scheme` toggle script).
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` - live composition-background and exact prose-class consumption contract.
- `.claude/skills/dev-build-astro/verification-gates.json` - established blocking-gate registry; deliberately unchanged per the operator-locked locus.
- `.claude/skills/test-audit-satellite-network/data/lighthouse-floors.schema.json` - existing accessibility score floor in the satellite audit.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-lighthouse.md` - sampled-page Lighthouse coverage model.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - live per-site required-input, deterministic sampling, Lighthouse, and check-registration implementation.
- `.claude/skills/test-audit-satellite-network/scripts/check-lighthouse.ts` - thin-wrapper convention for audit checks.
- `.claude/skills/test-audit-satellite-network/scripts/run-per-site.ts` - halt-code header list and `LIGHTHOUSE_SAMPLE_DRIFT` precedent.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` - recorded Lighthouse handoff and deterministic sample fixture pattern.
- `.claude/skills/cast-satellite-status-report/scripts/lib/tokens.ts` - live `prefers-color-scheme` emitter on the operator-tooling surface (seed anchor path resolved from stale `cast-pbn-status-report` naming).
- `.claude/browser-core/SKILL.md` - canonical managed-CDP browser vocabulary and operation surface.
- `.claude/browser-core/README.md` - records the current CDP-only managed-render model and removed Playwright path.
- `.claude/browser-core/scripts/browser-core.mjs` - live unified adapter operation registry.
- `.claude/browser-core/scripts/render.mjs` - live managed render options, `evaluateValue`/`Runtime.evaluate` plumbing, and CDP session implementation.
- `.claude/browser-core/package.json` - confirms browser-core is dependency-free CDP rather than Playwright.
- `.claude/workspaces/seo/blueprints/satellite-network.md` - live satellite design-system, Astro build, audit sequence and Phase Contracts.
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` - live Astro handoff carrier for `05-design-system/tokens.yaml`.
- `package.json` - root dependency and verification-script surface; no Playwright or axe-core dependency is declared.

## Doc/Code Tensions

- `design-system-template.md` §4.1 asserts AA coverage via a four-pairing matrix while the rendered layout produces a (foreground × section background × scheme) cross-product the matrix never covers — confirmed against the live template; the exact pairings that shipped below threshold are absent from the matrix.
- `quickref.md` states "WCAG AA contrast: 4.5:1 body, 3:1 large text" as a rule, but no build or audit surface enforces it against rendered output — confirmed: no contrast gate exists in `dev-build-astro/verification-gates.json` and no `verify-*` script mentions contrast.
- The seed's anchor `.claude/skills/cast-pbn-status-report/scripts/lib/tokens.ts` does not exist; the live path is `.claude/skills/cast-satellite-status-report/scripts/lib/tokens.ts`. Resolved to the live satellite-network vocabulary throughout this issue.
- The satellite audit already carries a Lighthouse `accessibility` floor, yet the broken pages shipped — the floor's sampled, default-scheme, score-aggregated coverage does not enforce the stated per-element AA contract. The audit's own contract language does not claim contrast coverage, but the gap between "accessibility floor exists" and "unreadable pages pass" is a live tension this plan resolves via `check-rendered-contrast`.
- The live satellite blueprint and Astro handoff consume `05-design-system/tokens.yaml`, but `test-audit-satellite-network/scripts/audit-core.ts` currently requires `05-design-system/chosen-ds.json`; `check-lighthouse.md` also names `layout-plan.json` although the live sampler reads `03-ia/sitemap.json` and `dist/**/*.html`. Resolved in the decision: the contrast check binds to the live `tokens.yaml` carrier and shared sitemap sampler, normalization scoped to this check path.
- `libraries/wcag-contrast.md` defines large text as 18px normal or 14px bold, while `tokens/color-system.md` describes large text as 18pt+. Resolved in the decision: the px/bold definition from `wcag-contrast.md` is canonical and W1 aligns all four doc surfaces before fixtures freeze.
- The browser-core render engine is CDP-only (`.claude/browser-core/README.md` records the removal of the internal Playwright-backed render path in issue `06-unify-render-engine`), and no color-scheme emulation primitive (`Emulation.setEmulatedMedia` / `prefers-color-scheme` forcing) exists anywhere under `.claude/browser-core/scripts`. Both consultants' original dark-pass mechanisms assumed an existing capability; resolved in the decision as the explicit W0 dependency workstream.
- The current composition `background` and component `contentArea.proseClasses` contracts accept free Tailwind strings, while the layout-plan schema carries no semantic surface role. Static provenance is therefore not already guaranteed by emitted HTML/CSS; resolved in the decision by narrowing the existing wrapper carrier to a closed semantic surface-class vocabulary rather than inferring cascade behavior or adding a parallel provenance field.
- `pattern-tokens-template.yaml` suggests translucent RGBA photo overlays. Token provenance alone does not make text-over-image contrast deterministic because the composite still depends on image pixels; resolved in the decision by requiring an opaque semantic backing or a worst-case scrim proof before such text can avoid `CONTRAST_BACKGROUND_UNRESOLVED`.
- `.claude/docs/reference-index.md` describes the satellite audit as "Per-site mode runs 10 quality-gate checks" — accurate today, and a named update target (10→11) in W3 so the index does not drift when the check lands.

## Addendum Log

- 2026-07-21: Issue imported from portable seed `issues/open/design-contrast-guarantee.md` via consult-issue seed-import flow.
- 2026-07-21: Planning grill round 1 — operator settled enforcement locus (satellite subroutine only), dark-scheme posture (dark only if fully token-driven), check mechanism (rendered per-element), and coverage (skill-level contract for all consumers, sampled enforcement); brief sharpened in place.
- 2026-07-21: Codex independent-position grounding recorded the live `tokens.yaml` versus audit `chosen-ds.json`/`layout-plan.json` carrier mismatch and the large-text unit mismatch; settled planning forks were unchanged.
- 2026-07-21: Claude rebuttal-round grounding found the browser-core render path is CDP-only with no color-scheme emulation primitive; dark-pass capability recorded as an explicit dependency for implementation planning.
- 2026-07-21: Codex rebuttal grounding corrected the proposed Playwright assumption to the live managed-CDP browser contract and made color-scheme/evaluated-DOM support an explicit implementation prerequisite.
- 2026-07-21: Codex rebuttal round 2 resolved provenance onto a closed semantic class carried by the existing composition background field, accepted recorded audit evidence with lower-layer test separation, and sharpened image-scrim proof requirements.
- 2026-07-22: Planning synthesis — merged both positions and both rebuttal rounds into one decision brief; all forks resolved (closed semantic surface-class carrier, halt-with-scrim-rule pairing, bespoke CDP evaluator, shared unbiased sampler, merged halt vocabulary, W0 browser-core prerequisite); awaiting operator approval to begin implementation planning.
