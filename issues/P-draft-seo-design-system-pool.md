# Seeded Framework Issue

## User Intent Snapshot

Create a Tamdoma blueprint that, given an industry slug (e.g., `hvac`, `plumbing`, `roofing`, `electrical`), produces a curated pool of 15-20 mathematically distinct design systems for that industry, audits them for visual diversity, and exports each as an Astro theme-pack starter that downstream blueprints (notably `satellite-network`) can consume.

This is the systemic fix to a hidden bottleneck in the satellite-network build: the satellite-network blueprint requires a fresh, large, structurally diverse pool of industry-tinted design systems to assign one per site without DOM/visual clustering. Hand-curating that pool every time a new industry is targeted does not scale, and the existing `design-create-design-system` skill produces one DS per invocation with no diversity-against-siblings constraint and no Astro theme-pack export.

The pool's purpose is to give downstream blueprints a guaranteed-diverse, ready-to-render set of industry-tinted design systems they can pick from without further work. AI generates the actual page layout per consuming site at runtime; the pool ships only tokens + theme-pack scaffolding + SVG slots, not finished pages.

## Observed Symptom

- The existing `design-create-design-system` skill outputs `design-system.md` + `tokens.yaml` for one brand at a time, with no awareness of an industry-scoped pool.
- There is no skill, no blueprint, and no shared deliverable convention for an "industry pool" of N design systems where the pool's members are guaranteed to differ from each other along visual dimensions.
- There is no Astro theme-pack export path; the existing DS skill stops at brand tokens. Downstream consumers must each invent their own way to convert tokens into a runnable Astro skeleton.
- There is no SVG-slot bootstrapping convention coordinated with downstream image-folder bootstrapping (which the satellite-network's batch 02 emits).
- There is no manifest convention for a pool, so consumer skills cannot discover what is in a pool, what archetype each entry represents, or how diverse the pool is.

## Expected Behavior

A new blueprint, `industry-design-system-pool` (working title), under the existing `design` workspace, that:

1. Accepts an industry slug as input, plus optional flags (`--extend` to grow an existing pool, `--target-size N` to override the default 18).
2. Generates N input bundles where each bundle varies the persona, archetype, color seed, and typography pairing — feeding `design-create-design-system` distinct inputs across N invocations.
3. Loops the input bundles through `design-create-design-system`, accumulating outputs into the pool folder.
4. Runs a visual-diversity audit on the pool, scoring pairwise similarity on color hue distribution, neutral-palette warmth, typography pairing, contrast tier, and surface treatment.
5. Re-rolls (regenerates with a fresh input bundle) any DS whose pairwise similarity to its closest sibling is above the configured threshold. Bounded retry count.
6. For each accepted DS, exports an Astro theme-pack starter: minimal `astro.config.mjs`, a `tailwind.config.ts` consuming the DS tokens, a base layout, a section component library scaffolded to the DS, and SVG slots wired in.
7. Saves the pool under `.claude/shared/design-systems/<industry>/<ds-slug>/` so downstream pickers (starting with the satellite-network's design-system-picker) can discover and consume it.
8. Emits a pool manifest at `.claude/shared/design-systems/<industry>/POOL.md` listing every DS, its archetype, its diversity-audit score, and its theme-pack path.
9. Refuses to overwrite an existing pool. Extension is explicit and documented in POOL.md.
10. Halts on any per-DS generation, audit, or export failure. Operator must explicitly resume after fixing the cause. Mirrors satellite-network's halt-on-failure semantics.

## Violated Framework Intent

Tamdoma promises composable primitives so production workflows can be assembled without ad-hoc scripts. The satellite-network blueprint exposes this gap loudly: it cannot run safely without a large, diverse, theme-packed industry DS pool, but no primitive produces one. Each operator who targets a new industry would otherwise hand-run `design-create-design-system` 15-20 times, manually vary the inputs, manually check that the outputs do not visually cluster, and manually scaffold an Astro theme around each DS. That is exactly the kind of repeated assembly the framework is meant to abstract.

The deeper missing primitive is the pool primitive itself: a blueprint that produces N coordinated deliverables under shared diversity invariants and a shared filesystem convention. Today the framework supports single-deliverable workflows well, but has no first-class pattern for coordinated-multi-deliverable production with cross-output invariants. This blueprint introduces that pattern by example.

## Why This Is Framework-Owned

- The diversity-audit logic (pairwise similarity scoring, re-roll on cluster) is generic across industries and reusable across any future blueprint that consumes pools (not just satellite-network — could power agency-wide brand exploration, design-research workflows, comparative-mockup generation).
- The Astro theme-pack export contract is framework-shared infrastructure; downstream consumers should not each invent their own.
- The pool filesystem convention is framework-shared infrastructure; the satellite-network's design-system-picker and any future consumer must agree on it.
- The SVG-slot bootstrapping convention coordinates with the satellite-network's image-folder bootstrap. Coordinating both at framework level prevents drift.

## Broken Systemic Contract

The framework guarantees that single-deliverable skills produce one well-formed deliverable per run. It does not guarantee a pool primitive: a blueprint that produces N coordinated deliverables under shared diversity invariants and a shared filesystem convention. This seed proposes adding that primitive class, with this blueprint as the first instance.

## Scope Of The Framework Problem

In scope:

- New blueprint `industry-design-system-pool` under the existing `design` workspace.
- Per-DS input variation (archetype, persona, color seed, typography pairing).
- Generation loop wrapping `design-create-design-system`.
- Diversity-audit subroutine (pairwise similarity, re-roll outliers, bounded retries).
- Astro theme-pack export skill or subroutine, wiring DS tokens into a runnable Astro skeleton with SVG slots.
- Pool filesystem convention at `.claude/shared/design-systems/<industry>/<ds-slug>/`.
- Pool manifest writer (`POOL.md` per industry).
- Refuse-overwrite + `--extend` semantics.
- Halt-on-failure semantics consistent with the rest of the framework.

Out of scope (explicit):

- Image generation, photo libraries, illustration packs. The pool is design tokens + theme-pack + SVG slots only. Image strategy lives downstream in the consuming blueprint (the satellite-network's image-folder bootstrap and helper-prompt convention).
- Per-site layout generation. The pool ships theme-packs (base layout + section component library), but the actual page layout per consuming site is generated downstream by AI in the satellite-network's design-system-picker phase.
- Cross-industry pool sharing. Each industry has its own pool; design tokens do not cross industries.
- Live consumption by anything other than the satellite-network's picker. Future consumers can be added; this seed only commits to the picker contract.
- Multi-language / locale token sets. v1 ships English-tinted typography only; locale-aware tokens are future work.

## Dependency Order

This blueprint depends on `satellite-network` being implemented and shipping first. Reasoning: the consuming blueprint defines the exact theme-pack contract, the picker's discovery convention, and the diversity-tolerance bar. Building the pool blueprint before the consumer is in production risks designing for hypothetical needs rather than measured ones.

During satellite-network's first runs, the operator hand-curates the pool by running `design-create-design-system` 15-20 times per industry with manually varied personas and saving outputs under the convention path. This blueprint formalizes and automates that hand-curation, encoding the lessons learned from the first networks.

## Pool Filesystem Convention

Every pool lives at `.claude/shared/design-systems/<industry>/`. Each DS lives in its own subfolder.

```
.claude/shared/design-systems/
  hvac/
    POOL.md                                    # manifest
    family-traditional-blue/
      design-system.md                         # full description (from design-create-design-system)
      tokens.yaml                              # slim tokens (from design-create-design-system)
      astro-theme/
        astro.config.mjs                       # minimal config
        tailwind.config.ts                     # consumes tokens.yaml
        package.json                           # peer deps only
        src/
          layouts/
            BaseLayout.astro                   # ships hero, header, footer slots
          components/
            Header.astro
            Footer.astro
            HeroBlock.astro
            ServiceGrid.astro
            ReviewCard.astro
            ArticleHero.astro
            ContactBlock.astro
            FAQBlock.astro
          slots/
            logo.svg                           # placeholder slot, replaced per consuming site
            background.svg                     # placeholder slot, replaced per consuming site
        README.md                              # how to consume this theme-pack
    high-tech-modern-graphite/
      ...
    budget-friendly-warm-orange/
      ...
    ...
  plumbing/
    POOL.md
    ...
```

Per-DS slug convention: `<archetype-keyword>-<style-keyword>-<dominant-color>` (kebab-case). Examples: `family-traditional-blue`, `high-tech-modern-graphite`, `budget-friendly-warm-orange`, `eco-clean-sage`, `corporate-formal-navy`.

## Pool Manifest (`POOL.md`)

Single markdown file per industry pool. Authoritative source for consumers.

Sections:

- Industry header (slug, generated date, target size, current size, generator version).
- Per-DS table: slug, archetype, audit score (vs closest sibling), theme-pack relative path, generation timestamp.
- Diversity matrix summary: pairwise similarity score grid, max similarity, average similarity.
- Extension log: every `--extend` invocation appends an entry with timestamp, count added, slugs added.

Consumers MUST read POOL.md to discover the pool. They MUST NOT enumerate folders directly, because in-progress generations may have partial folders.

## Diversity Audit Dimensions

Pairwise scoring across these dimensions, weighted, summed to a single similarity score:

- Color hue distribution: distance between dominant hue palettes (LCH space), neutral-palette warmth.
- Typography pairing: heading family, body family, scale ratio, weight contrast.
- Contrast tier: WCAG-derived contrast band of primary-on-surface and accent-on-surface.
- Surface treatment: whether the DS leans flat / glassy / textured / outlined.
- Photo-treatment tokens (when present): overlay strength, filter, aspect ratio defaults.

Audit threshold (similarity must be below threshold for both DSes to be accepted as siblings) is configurable per pool. The leaf seed `P-draft-visual-diversity-audit.md` documents the requirement that the threshold be configurable; specific values are calibrated during implementation against real outputs of `design-create-design-system`.

Re-roll budget: each DS can be re-rolled up to 3 times before generation halts the network and reports a calibration failure (the threshold is too tight or the input variation surface is too narrow).

## Astro Theme-Pack Contract

Every accepted DS exports a runnable Astro theme-pack at `<ds-slug>/astro-theme/`. The contract:

- `astro.config.mjs` is minimal and version-pinned.
- `tailwind.config.ts` consumes `tokens.yaml` directly (or a derived TypeScript token module).
- `package.json` declares peer dependencies only; the consuming site supplies actual versions.
- `src/layouts/BaseLayout.astro` ships `<head>` slots for SEO meta + JSON-LD (consumed by the satellite-network's schema-discovery phase).
- `src/components/` ships a section library scoped to the DS, mapped to the section catalog the satellite-network's layout-plan generator references.
- `src/slots/logo.svg` and `src/slots/background.svg` are placeholder SVGs the consuming site overwrites with persona-specific files emitted by the image-folder bootstrap.
- `README.md` documents how a consumer composes the theme-pack at runtime.

The consuming blueprint (satellite-network) is responsible for actually building Astro projects from these theme-packs at site-build time. The pool only ships the scaffolding.

## SVG Slot Coordination With Satellite-Network

The image-folder bootstrap skill in satellite-network's batch 02 writes per-site `06-images/logo.svg` and `06-images/background.svg`. The CF Pages deployer mounts those files into the consuming Astro project at `src/slots/` paths during build, replacing the pool's placeholder SVGs. This coordination keeps the pool reusable across many sites without leaking persona identity into the pool itself.

## Recommended Direction (Series Breakdown)

Implement as a parallel-batched issue series under `issues/industry-design-system-pool/` per the structure documented in `issue-series-structure.md`. Five batches, 7 leaf issues.

### `01-foundation/` — sequential, runs first

#### `P-draft-pool-foundation.md`

- Purpose: stand up the `industry-design-system-pool` blueprint inside the `design` workspace, define the pool filesystem convention, define the POOL.md schema, register operator commands as TBD, document refuse-overwrite and `--extend` semantics, define the per-DS slug convention.
- Inputs: nothing.
- Outputs: blueprint manifest stub at `.claude/blueprints/industry-design-system-pool/blueprint.md`, `pool-config.schema.json`, `pool-manifest.schema.json`, the empty per-DS folder template, the slug rule.
- Touches: `.claude/blueprints/industry-design-system-pool/`, possibly `.claude/skills/admin-init-design-pool/` (new admin skill if needed).
- Reuse status: composes existing `meta-create-blueprint`. Reuse vs fork: open.
- Open decisions: blueprint manifest format vs existing patterns; whether to introduce a sibling admin-init skill or extend `admin-project-init`; the exact POOL.md fields.
- Acceptance: invoking `meta-create-blueprint` against this folder succeeds; the manifest validates; an empty pool can be initialized for a hypothetical industry with no other skills present.
- Dependencies: none.

### `02-skills-generation/` — parallel batch

#### `P-draft-archetype-input-varier.md`

- Purpose: generate N distinct input bundles for `design-create-design-system`, varying archetype, persona, color seed, typography pairing across the bundles. Ensures the pool members start from genuinely different inputs.
- Inputs: industry, target size N, exclusion list (archetypes already used in this pool when extending).
- Outputs: an array of N input bundles in memory, plus `02-bundles.json` for forensics.
- Touches: new skill folder.
- Reuse status: net-new skill, composes `design-create-design-system` as a downstream caller (does not modify it).
- Open decisions: archetype taxonomy enumeration (corporate, family-owned, budget, premium, modern, traditional, eco, technical, artisan, fast-and-friendly, ...); color-seed strategy (palette presets vs hue-constrained random); typography-pairing rotation.
- Acceptance: 18 invocations on the same industry with rotating seeds produce 18 bundles whose pairwise input similarity (computed on archetype label + color seed + typography family) is below threshold.
- Dependencies: foundation.

#### `P-draft-pool-generation-loop.md`

- Purpose: loop the input bundles through `design-create-design-system`, accumulate outputs into the pool folder, halt on per-DS generation failure consistent with framework-wide halt-on-failure semantics.
- Inputs: input bundles from the input-varier; pool folder path.
- Outputs: per-DS `design-system.md` + `tokens.yaml` under `<ds-slug>/`.
- Touches: new skill folder; composes `design-create-design-system` as a callable.
- Reuse status: composes `design-create-design-system`; no fork.
- Open decisions: parallelism (call `design-create-design-system` sequentially vs in worker pool); slug derivation from input bundle.
- Acceptance: feeding 18 input bundles produces 18 well-formed DS folders, each validating against the design-system schema. Any per-DS failure halts the loop.
- Dependencies: foundation, input-varier.

### `03-skills-audit/` — parallel batch

#### `P-draft-visual-diversity-audit.md`

- Purpose: score pairwise similarity across the pool on the dimensions documented in this seed; flag clusters; orchestrate re-rolls within the bounded retry count.
- Inputs: pool folder; similarity threshold; retry budget.
- Outputs: similarity matrix; cluster report; re-roll directives.
- Touches: new audit skill or subroutine on existing audit infrastructure.
- Reuse status: open. Inject as subroutine on `test-audit-deliverable` vs new sibling skill.
- Open decisions: scoring formula and weighting per dimension; threshold default; retry budget default.
- Acceptance: a hand-crafted pair of near-identical DSes is reliably flagged; a hand-crafted pair of clearly distinct DSes is reliably accepted.
- Dependencies: foundation.

#### `P-draft-pool-manifest-writer.md`

- Purpose: write `POOL.md` per industry with the contents documented in this seed. Update on every generation, audit, and extension.
- Inputs: pool folder; per-DS metadata; audit results; extension log.
- Outputs: `POOL.md`.
- Touches: new skill folder.
- Reuse status: net-new skill.
- Open decisions: extension-log format; whether POOL.md is regenerated wholesale or patched.
- Acceptance: POOL.md round-trips through repeated generations and `--extend` calls without drift.
- Dependencies: foundation.

### `04-skills-export/` — parallel batch

#### `P-draft-astro-theme-pack-exporter.md`

- Purpose: for each accepted DS, scaffold the Astro theme-pack documented in this seed. Wires `tailwind.config.ts` to the DS tokens, ships the section component library mapped to the consumer's section catalog, sets up SVG slot paths.
- Inputs: per-DS folder containing `design-system.md` + `tokens.yaml`.
- Outputs: per-DS `<ds-slug>/astro-theme/` with the full contract documented in this seed.
- Touches: new skill folder; ships an Astro template under the skill's `kit/`.
- Reuse status: net-new skill.
- Open decisions: how the section component library maps to the satellite-network's layout-plan section catalog; Astro version pinning policy; how to surface theme-pack version in POOL.md.
- Acceptance: every accepted DS has a runnable theme-pack that the satellite-network's CF Pages deployer can consume to produce a valid Astro build.
- Dependencies: foundation.

#### `P-draft-svg-slot-bootstrapper.md`

- Purpose: generate the per-DS placeholder `logo.svg` and `background.svg` slot files that the consuming site overwrites at build time. Ensures every theme-pack ships with valid SVG defaults so a smoke build succeeds even with no consuming site present.
- Inputs: per-DS tokens.
- Outputs: per-DS `<ds-slug>/astro-theme/src/slots/logo.svg` and `background.svg`.
- Touches: new skill folder OR subroutine on theme-pack exporter (open).
- Reuse status: open. Subroutine on theme-pack exporter vs sibling skill.
- Open decisions: the bundle/split decision; SVG generation approach (programmatic vs LLM-emitted); whether to coordinate identifiers with the satellite-network's image-folder bootstrap so substitution is path-only.
- Acceptance: a smoke build of any theme-pack with no consumer overrides produces a valid HTML page with the placeholder logo and background visible.
- Dependencies: foundation.

### `05-integration/` — sequential, runs last

#### `P-draft-pool-blueprint-orchestrator.md`

- Purpose: wire every leaf skill into the `industry-design-system-pool` blueprint phase manifest. Implement the generation -> audit -> re-roll -> export loop, the refuse-overwrite check, and the `--extend` path. Implement halt-on-failure and resume.
- Inputs: foundation deliverables, all leaf skills in `D-merge-...` state.
- Outputs: complete blueprint manifest, runnable orchestrator.
- Touches: `.claude/blueprints/industry-design-system-pool/blueprint.md` (final form), the orchestrator entry-point.
- Reuse status: composes the existing orchestrator runtime; no fork.
- Open decisions: the operator command surface for pool queries (`/pool-status hvac`, `/pool-extend hvac --add 3`, etc. vs natural-language) — explicitly deferred to this leaf's consult-issue dual-consult round.
- Acceptance: an empty `hvac/` pool can be generated, audited, re-rolled, and exported end-to-end with no out-of-framework glue. Refuse-overwrite verified. `--extend` verified. Halt-on-failure verified with a deliberately-broken input bundle.
- Dependencies: every other issue in the series.

## Cross-Cutting Open Decisions

- Reuse vs fork for `test-audit-deliverable` (visual-diversity audit) and `design-create-design-system` (composition vs subroutine extension). Three options live in each affected leaf seed.
- The exact operator command surface for pool queries and extensions.
- Specific threshold values for similarity and retry budgets. Defaults are implementation work; the contract is configurability.
- The exact section component library shape, coordinated with the satellite-network's layout-plan section catalog. Both seeds reference the same catalog; whichever ships first defines it.

## Acceptance Criteria

- Running the blueprint with input `industry=hvac` produces 15-20 design systems under `.claude/shared/design-systems/hvac/`.
- Every DS in the pool has been audited and scored. No two DSes cluster within the configured similarity tolerance.
- Every DS has an exportable Astro theme-pack at `.claude/shared/design-systems/hvac/<ds-slug>/astro-theme/`, runnable as a skeleton site.
- The pool manifest at `.claude/shared/design-systems/hvac/POOL.md` lists every DS, archetype, audit score, and theme-pack path. Extension log is appended on every `--extend`.
- The satellite-network's design-system-picker skill, given `industry=hvac`, can discover and consume the pool with no manual operator wiring.
- Re-running the blueprint refuses to overwrite an existing pool. `--extend` adds DSes without altering existing ones.
- Halt-on-failure halts pool generation. Resume re-runs the failed step without rolling back accepted DSes.

## Constraints And Exclusions

- This blueprint will not ship before `satellite-network` reaches `D-merge-...` and has been used to build at least one real network with a hand-curated pool. Implementation order is enforced by the dependency note above.
- No image generation. No photo packs. Tokens + theme-pack + SVG slots only.
- No public-facing operator surface (no broadcast). Invoked via the standard blueprint orchestrator.
- The diversity-audit scoring algorithm is framework-internal and can change between versions; consumers (e.g., satellite-network) must not depend on the score numbers, only on the published-pool guarantee.
- v1 ships English-tinted typography only.

## Sanitized Evidence Summary

The satellite-network blueprint cannot run safely without a large, structurally diverse, theme-packed industry DS pool, and no Tamdoma primitive produces one. Hand-curating the pool per industry is exactly the repeated assembly the framework is meant to abstract. This seed proposes a new blueprint inside the existing `design` workspace that wraps `design-create-design-system` with a diversity-audit loop and an Astro theme-pack exporter, persisting the pool under a shared convention that downstream blueprints can discover. Implementation is intentionally sequenced after satellite-network ships so the contract is grounded in real consumer needs rather than guesses.
