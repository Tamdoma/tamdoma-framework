# Planning Brief: design-contrast-guarantee

## User Intent Snapshot

- **Requested change:** Make the generated design-system + Astro build pipeline guarantee readable contrast on every rendered section, so no generated site ships foreground/background pairings below the design system's stated WCAG AA threshold.
- **Outcome sought:** Every foreground color the generated layout can place on a section contrasts with that section's actual rendered background — across all color schemes the design system ships and all section-background variants it emits.
- **Why this matters now:** A generated satellite network shipped multiple sites with primary content at ~1.0–1.5:1 contrast (effectively invisible): light text on white sections under OS dark preference, dark "inverse" text on dark heroes, and link text in the same color family as its section background. The failure is generator-level and will reproduce on every future site with a dark scheme or dark sections.
- **Constraints and exclusions:** Keep WCAG AA as the threshold (4.5:1 body, 3:1 large text). Do not restyle per-site brand palettes or the design pool. The one-off dist patches already applied to the live network are out of scope; the fix is forward-looking generator/design-system behavior. Enforcement mounts only in the satellite-network pipeline for now; the client-site build path inherits the sharpened generation contract but no new gate (operator-locked).
- **Decision trigger:** The four planning forks (enforcement locus, dark-scheme posture, check mechanism, coverage scope) were settled by the operator in the grill round; planning is approved when consultant positions, rebuttals, and synthesis confirm the settled direction into an execution-grade checklist.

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

## Non-Goals

- No changes to per-site brand palettes or the curated design pool.
- No re-patching of already-built dist artifacts; the prior network-wide dist remediation stays a one-off.
- No change to the WCAG AA threshold itself; the defect is coverage and enforcement, not the number.
- No enforcement mount in the client-site build path (`dev-build-astro/verification-gates.json` unchanged); client sites inherit the sharpened generation contract only. Deferred, not rejected — operator-locked in the grill round.
- No full-sweep rendering of every page; the enforced check samples deterministically. Every-page safety comes from the structural generation rules, not from exhaustive rendering.

## Deliverables

Planning-phase deliverables (this folder):

- A synthesized decision brief settling: enforcement locus, dark-scheme posture, check mechanism, and coverage scope.
- Consultant positions and rebuttals from Claude and Codex.
- An execution-grade checklist handed to `implementation/plan.md`.

## Inputs Reviewed

- Seed report: `issues/open/design-contrast-guarantee.md` (imported; also recorded as lifecycle `seed_path`).
- Grounding pass over the design-system contract, Astro build gates, and satellite audit surfaces (see `## Grounding Anchors`).

## Findings

- `design-create-design-system/kit/design-system-template.md` §4.1 "Color Contrast Matrix" enumerates exactly four pairings; §2.3/§2.4 define light/dark surface and text token tables (with a Contrast column), and frontmatter carries `theme-mode: [dark|light|both]` — the template structurally invites dark schemes without a cross-product guarantee.
- `design-create-design-system/kit/quickref.md` states the AA rule (4.5:1 body, 3:1 large) as a key rule; `libraries/wcag-contrast.md` provides full ratio tables including dark-surface guidance.
- `dev-build-astro/libraries/tailwind-integration.md` documents `darkMode: 'class' // or 'media'`, `dark:` utility usage, and a `prefers-color-scheme`-keyed toggle script — a documented origin for dark-scheme emission in built sites.
- `cast-satellite-status-report/scripts/lib/tokens.ts` also carries a `prefers-color-scheme` block (operator-tooling surface, not satellite-site output).
- `dev-build-astro/verification-gates.json` registers ~13 blocking build gates (404, composition coverage, markdown leak, motion coverage, sitemap shape, nav closure, consent lifecycle, analytics ID, schema conformance, …) — an established extension point for a new blocking contrast gate. No existing gate checks contrast (grounded absence: repo-wide grep for `contrast` under `.claude/skills/` matches no `dev-build-astro/scripts/verify-*` file).
- `test-audit-satellite-network` runs Lighthouse with a required `accessibility` score floor (`data/lighthouse-floors.schema.json`) over sampled pages (`subroutines/validation/check-lighthouse.md`: home + one page per page kind + deterministic extras). Lighthouse's contrast audit runs in the default scheme on a sample — it did not block the shipped failures, so the existing audit primitive under-covers the cross-product (no dark-scheme pass, no full-page sweep, and a score floor can pass despite contrast failures).
- `_shared/libraries/impeccable-design-contract/reference/color-and-contrast.md` and `test-audit-deliverable/libraries/rules/design.md` carry contrast prose guidance — advisory, not enforced against rendered output.

## Decision Framing

All four planning forks were settled by the operator in the grill round (2026-07-21); they are listed as settled decisions and are not re-opened by consultant passes:

1. **Enforcement locus — settled: satellite-network subroutine only.** The rendered-contrast check is implemented as its own subroutine/check in the satellite-network pipeline (following the existing audit check pattern). No new gate mounts in `dev-build-astro/verification-gates.json` for now; the client-site build path keeps the sharpened generation contract without an enforcement mount, an explicitly accepted deferral.
2. **Dark-scheme posture — settled: dark only if fully token-driven.** The generator emits a `prefers-color-scheme: dark` scheme only when every section background derives from theme tokens the scheme flips atomically with foregrounds; otherwise it emits no dark block and the site renders light everywhere. Some sites will simply have no dark mode.
3. **Check mechanism — settled: rendered per-element check.** The binding check renders built pages, walks text elements, resolves each element's effective foreground against its actual composited background, and computes the WCAG ratio — under both the default scheme and `prefers-color-scheme: dark` when a dark scheme ships.
4. **Coverage scope — settled: skill-level contract for all consumers, sampled enforcement.** The design-system contract sharpening (cross-product rule, atomic dark, section-derived foregrounds) applies to every design-create-design-system consumer. The enforced rendered check sweeps a deterministic page sample (home + one page per page kind + deterministic extras, per the existing Lighthouse sampling model), not every page; structural generation rules carry the every-page guarantee.

Remaining open questions for consultant passes are implementation-shaping, not fork-level: exact sample size/selection determinism, how the dark-token-driven precondition is detected, halt-code vocabulary, and where the checker script lives in the satellite skill tree.

## Detailed Checklist

Planning workstreams (forks are settled; consultant passes confirm and detail them):

- [ ] Inventory every emitter of `@media (prefers-color-scheme: dark)` and `dark:` classes in generated-site output paths (design-system tokens, tailwind integration guidance, kit templates), to define where the dark-only-if-token-driven rule must bind.
- [ ] Inventory every section-background source (token classes, inline styles, non-token classes) the layout plans can emit, to define the cross-product domain and the section-derived-foreground rule precisely.
- [ ] Specify how the design-system contract documents the extended guarantee: rewrite §4.1 from the fixed four-pairing matrix to the cross-product rule, and align `quickref.md` and the dark token tables (`theme-mode` semantics) with the atomic-dark precondition.
- [ ] Specify the satellite-network subroutine: name, position in the pipeline, halt-code vocabulary, threshold source (AA 4.5:1 body / 3:1 large from `wcag-contrast.md`), sampling recipe (home + one per page kind + deterministic extras), and dual-scheme rendering procedure.
- [ ] Specify how the checker detects whether a shipped dark scheme is token-driven (precondition for rendering the dark pass) and how a non-token-driven dark block is reported as a structural violation.
- [ ] Define regression protection: the two observed failure shapes (dark-mode desync; link-on-dark-section) must be reproducible fixture cases that fail the check.
- [ ] Confirm rollout: satellite pipeline only, forward-only (no re-processing of live networks); client-path enforcement recorded as deferred follow-up.

## Acceptance Criteria

- [ ] **Structural (every page, by generation rule):** a design system ships a dark color scheme only when every section background derives from theme tokens flipped atomically with foreground tokens; otherwise no `prefers-color-scheme: dark` block is emitted. No section keeps a light-mode background while its text flips to a dark-mode color (or vice versa).
- [ ] **Structural (every page, by generation rule):** section-scoped link/heading/muted foregrounds derive from their own section's background token; no default/fixed foreground color is emitted onto a section background it does not contrast against at WCAG AA.
- [ ] **Enforced (sampled, rendered):** a satellite-network subroutine renders a deterministic page sample (home + one page per page kind + deterministic extras) under the default scheme — and under `prefers-color-scheme: dark` when a dark scheme ships — walks text elements, computes each element's WCAG ratio against its actual composited background, and halts the pipeline on any pairing below AA (4.5:1 body, 3:1 large text).
- [ ] The design-system contrast contract states the rendered cross-product rule (foreground × section background × scheme) instead of asserting only the fixed four-pairing matrix; the two observed failure shapes (dark-mode desync; fixed link color on a dark section) exist as fixtures that fail the check.

## Constraints And Exclusions

- The observed reproduction was remediated locally at the built-artifact level (removing the dark-mode media block network-wide; forcing class-less prose/citation anchors to inherit their section's text color). Those dist patches are one-off remediations and are out of scope; only the forward constraint remains: the generator/design system must produce contrast-safe output with no post-build patching.
- Do not change per-site brand palettes or the design pool; the fix belongs in how the generator guarantees contrast.
- Keep the design system's WCAG AA target as the threshold.

## Done Means

Planning is done when the four forks are settled, the checklist is execution-grade, and the operator approves the synthesis to begin implementation planning.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for the skill rows consulted (partial read: Skills section; remaining sections not needed for this issue).
- `.claude/skills/design-create-design-system/kit/design-system-template.md` - carries §4.1 Color Contrast Matrix, §2.3/§2.4 light/dark token tables, `theme-mode` frontmatter.
- `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` - live `meta.theme_mode` and light/dark semantic color carrier.
- `.claude/skills/design-create-design-system/kit/quickref.md` - states the WCAG AA rule and binds `libraries/wcag-contrast.md`.
- `.claude/skills/design-create-design-system/libraries/wcag-contrast.md` - WCAG ratio reference tables the extended guarantee reuses.
- `.claude/skills/design-create-design-system/subroutines/tokens/color-system.md` - conflicting large-text vocabulary and token output contract.
- `.claude/skills/design-create-compositions/kit/contracts.md` - current free Tailwind section-background carrier.
- `.claude/skills/design-create-components/kit/contracts.md` - current fixed prose/link class carrier.
- `.claude/skills/dev-build-astro/libraries/tailwind-integration.md` - documented dark-mode emission path (`darkMode` config, `dark:` usage, `prefers-color-scheme` toggle script).
- `.claude/skills/dev-build-astro/verification-gates.json` - established blocking-gate registry; extension point for a contrast gate.
- `.claude/skills/test-audit-satellite-network/data/lighthouse-floors.schema.json` - existing accessibility score floor in the satellite audit.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-lighthouse.md` - sampled-page Lighthouse coverage model.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - live per-site required-input, deterministic sampling, Lighthouse, and check-registration implementation.
- `.claude/skills/test-audit-satellite-network/scripts/check-lighthouse.ts` - thin-wrapper convention for audit checks.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` - recorded Lighthouse handoff and deterministic sample fixture pattern.
- `.claude/skills/cast-satellite-status-report/scripts/lib/tokens.ts` - live `prefers-color-scheme` emitter on the operator-tooling surface (seed anchor path resolved from stale `cast-pbn-status-report` naming).
- `.claude/browser-core/SKILL.md` - canonical managed-CDP browser vocabulary and operation surface.
- `.claude/browser-core/scripts/browser-core.mjs` - live unified adapter operation registry.
- `.claude/browser-core/scripts/render.mjs` - live managed render options and CDP session implementation.
- `.claude/browser-core/package.json` - confirms browser-core is dependency-free CDP rather than Playwright.
- `.claude/workspaces/seo/blueprints/satellite-network.md` - live satellite design-system, Astro build, audit sequence and Phase Contracts.
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` - live Astro handoff carrier for `05-design-system/tokens.yaml`.
- `package.json` - root dependency and verification-script surface; no Playwright or axe-core dependency is declared.

## Doc/Code Tensions

- `design-system-template.md` §4.1 asserts AA coverage via a four-pairing matrix while the rendered layout produces a (foreground × section background × scheme) cross-product the matrix never covers — confirmed against the live template; the exact pairings that shipped below threshold are absent from the matrix.
- `quickref.md` states "WCAG AA contrast: 4.5:1 body, 3:1 large text" as a rule, but no build or audit surface enforces it against rendered output — confirmed: no contrast gate exists in `dev-build-astro/verification-gates.json` and no `verify-*` script mentions contrast.
- The seed's anchor `\.claude/skills/cast-pbn-status-report/scripts/lib/tokens.ts` does not exist; the live path is `.claude/skills/cast-satellite-status-report/scripts/lib/tokens.ts`. Resolved to the live satellite-network vocabulary throughout this issue.
- The satellite audit already carries a Lighthouse `accessibility` floor, yet the broken pages shipped — the floor's sampled, default-scheme, score-aggregated coverage does not enforce the stated per-element AA contract. The audit's own contract language does not claim contrast coverage, but the gap between "accessibility floor exists" and "unreadable pages pass" is a live tension planning must address.
- The live satellite blueprint and Astro handoff consume `05-design-system/tokens.yaml`, but `test-audit-satellite-network/scripts/audit-core.ts` currently requires `05-design-system/chosen-ds.json`; `check-lighthouse.md` also names `layout-plan.json` although the live sampler reads `03-ia/sitemap.json` and `dist/**/*.html`. The contrast implementation must normalize to the live `tokens.yaml` carrier and shared sitemap sampler rather than extending the picker-only artifact path.
- `libraries/wcag-contrast.md` defines large text as 18px normal or 14px bold, while `tokens/color-system.md` describes large text as 18pt+. The checker needs one project-canonical classification and the design-system prose must be aligned before ratio-boundary fixtures are frozen.
- The browser-core render engine is CDP-only (`.claude/browser-core/README.md` records the removal of the internal Playwright-backed render path in issue `06-unify-render-engine`), and no color-scheme emulation primitive (`Emulation.setEmulatedMedia` / `prefers-color-scheme` forcing) exists anywhere under `.claude/browser-core/scripts`. Both consultants' dark-pass mechanisms assumed an existing capability; the plan must carry an explicit browser-core dependency workstream to expose color-scheme emulation before the dark rendered pass can run.
- The planning proposal's Playwright/`page.emulateMedia()` assumption does not match the live browser surface: browser-core is managed CDP with no Playwright dependency, and its current render operation exposes neither color-scheme emulation nor evaluated DOM evidence. Implementation must extend the existing managed-CDP capability minimally rather than assume or introduce a parallel Playwright path.

## Addendum Log

- 2026-07-21: Issue imported from portable seed `issues/open/design-contrast-guarantee.md` via consult-issue seed-import flow.
- 2026-07-21: Planning grill round 1 — operator settled enforcement locus (satellite subroutine only), dark-scheme posture (dark only if fully token-driven), check mechanism (rendered per-element), and coverage (skill-level contract for all consumers, sampled enforcement); brief sharpened in place.
- 2026-07-21: Codex independent-position grounding recorded the live `tokens.yaml` versus audit `chosen-ds.json`/`layout-plan.json` carrier mismatch and the large-text unit mismatch; settled planning forks were unchanged.
- 2026-07-21: Claude rebuttal-round grounding found the browser-core render path is CDP-only with no color-scheme emulation primitive; dark-pass capability recorded as an explicit dependency for implementation planning.
- 2026-07-21: Codex rebuttal grounding corrected the proposed Playwright assumption to the live managed-CDP browser contract and made color-scheme/evaluated-DOM support an explicit implementation prerequisite.
