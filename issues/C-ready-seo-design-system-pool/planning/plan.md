# Planning Brief — SEO Design System Pool

## User Intent Snapshot

**Requested change.** Add a Tamdoma blueprint that, given an industry slug, automatically produces a curated pool of design systems for that industry, audits them for visual diversity, and lands them at the shared filesystem convention the existing `design-pick-from-pool` picker already discovers.

**Outcome sought.** A single composable primitive that wraps `design-create-design-system` N times under a diversity-audit invariant, persists outputs at `.claude/shared/design-systems/<industry>/<ds-slug>/`, and emits a `POOL.md` manifest the picker can consume without further work.

**Why this matters now.** The satellite-network blueprint is effectively shipped and depends on a large, diverse, industry-tinted design-system pool per industry. Hand-curating 15-20 design systems per industry by running `design-create-design-system` once per DS, manually rotating personas, and manually checking that the outputs do not visually cluster is exactly the repeated assembly the framework is meant to abstract. The picker contract, the section-catalog enum, and the hand-curated `tokens.yaml`-only mode already exist; the missing primitive is the automated generator.

**Constraints and exclusions.**
- No Astro theme-pack scaffolding at v1. The picker emits `chosen-ds.json` + `layout-plan.json`; `dev-build-astro` is the framework's Astro authority and does not consume theme-packs. No live consumer for pool-side theme-packs exists.
- No pool-side SVG slot bootstrapping at v1. `design-bootstrap-image-slots` already owns SVG slots at the per-site `06-images/` level.
- No image generation, photo libraries, or illustration packs. Tokens-only.
- No cross-industry pool sharing.
- No multi-language token sets (v1 ships English-tinted typography only).
- No public broadcast surface; invoked through the standard orchestrator.

**Decision trigger.** Both consultants land substantive independent positions plus one rebuttal addendum each; synthesis produces one merged plan; operator approves and advances to implementation phase.

## Scope

In scope:
- New blueprint `pbn-design-system-pool` under the `seo` workspace.
- New skill `design-create-pbn-design-pool` (composes `design-create-design-system`).
- New skill `test-audit-pbn-design-pool` (pairwise diversity audit).
- Per-DS input variation (archetype, persona, color seed, typography pairing) as a subroutine of `design-create-pbn-design-pool`.
- `POOL.md` writer as a subroutine of `design-create-pbn-design-pool`. YAML-frontmatter form. Conforms to the picker's `pool-manifest-read.schema.json` (`_schema_version`, `industry`, `design_systems[]`).
- Refuse-overwrite default + `--extend` semantics.
- Halt-on-failure with operator resume (re-run failed DS + full re-audit on resume).
- Automatic re-roll loop with retry budget = 3 per DS; exhaustion halts pool with calibration-failure code.
- Industry: accept arbitrary slugs; emit a warning when the slug is not in the section-catalog enum (`hvac|plumbing|roofing|electrical`).

Out of scope (explicit):
- Astro theme-pack export (`astro.config.mjs`, `tailwind.config.ts`, section component library, etc.).
- Pool-side SVG slot bootstrapping (`src/slots/logo.svg`, `background.svg`).
- Per-site layout generation (owned by `design-pick-from-pool`'s `layout-plan.json`).
- Image generation, photo packs.
- Multi-language tokens.
- Dedicated `admin-pool-*` slash commands (deferred to v2 if real operator toil emerges).

## Non-Goals

- Re-implementing or forking `design-create-design-system`. The pool composes it exactly as `admin-bootstrap-operator-ds` does.
- Re-implementing the picker's discovery logic. The pool simply writes outputs the picker can read.
- Building a public operator dashboard or status surface.
- Per-pool versioning of the diversity audit algorithm. The algorithm is framework-internal and can change between versions; the published-pool guarantee is what consumers depend on, not score numerics.

## Deliverables

1. `.claude/workspaces/seo/blueprints/pbn-design-system-pool.md` — blueprint manifest with phases: generate → audit → reroll-loop → finalize-manifest.
2. `.claude/skills/design-create-pbn-design-pool/SKILL.md` + folders — composes `design-create-design-system` N times.
3. `.claude/skills/test-audit-pbn-design-pool/SKILL.md` + folders — pairwise similarity audit and cluster reporting.
4. `.claude/schemas/pool-config.schema.json` — input shape (`industry`, `target_size`, `retry_budget`, `similarity_threshold`, `extend`, `output_path`).
5. POOL.md writer subroutine emitting YAML-frontmatter form validating against the existing `pool-manifest-read.schema.json`.
6. Reference-index update under `## Skills` and `## Workspace` rows for the new surfaces.
7. Skill-local fixture-driven acceptance harness for the audit math.

## Inputs Reviewed

- Source seed report: `issues/P-draft-seo-design-system-pool.md` (kept as immutable audit trail; not mutated by synthesis).
- `.claude/docs/reference-index.md` — for surface inventory.
- `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md` — for vocabulary (`blueprint`, `workspace`, `skill`, `subroutine`).
- `.claude/docs/naming-convention.md` — for skill naming (`[prefix]-<verb>-<object>`).
- `.claude/skills/design-pick-from-pool/SKILL.md` — consumer contract.
- `.claude/skills/design-pick-from-pool/kit/pool-curation-quickref.md` — slug convention, hand-curated form.
- `.claude/skills/design-pick-from-pool/schemas/pool-manifest-read.schema.json` — POOL.md target schema.
- `.claude/skills/design-pick-from-pool/schemas/section-catalog.schema.json` — industry enum binding.
- `.claude/skills/admin-bootstrap-operator-ds/SKILL.md` — composition precedent for wrapping `design-create-design-system`.
- `.claude/skills/design-create-design-system/SKILL.md` — wrapped skill contract; `system-fonts-operator-tooling` carve-out.
- `.claude/skills/design-bootstrap-image-slots/SKILL.md` — existing SVG-slot owner at per-site level.
- `.claude/shared/section-catalogs/{hvac,plumbing,roofing,electrical}/sections.json` — existing industry coverage.
- `.claude/workspaces/` — confirmed workspaces are `global`, `landing-pages`, `seo`, `website`. No `design` workspace exists.

## Findings

1. **The seed's "pool filesystem convention" already exists.** `design-pick-from-pool` already discovers pools at `.claude/shared/design-systems/<industry>/<ds-slug>/tokens.yaml`. Slug convention `<archetype>-<style>-<color>` is documented in the picker's `pool-curation-quickref.md`. The pool generator must conform, not invent.

2. **POOL.md schema already exists.** `pool-manifest-read.schema.json` defines `_schema_version`, `industry`, and `design_systems[]` with per-DS `slug`, `path`, `archetype_hint`, `dominant_color`, and optional `theme_pack_version`. The pool writer fills this schema; no new manifest schema needed.

3. **No Astro theme-pack consumer exists.** `dev-build-astro` consumes mockups + content + component plans, not pool theme-packs. `design-pick-from-pool` consumes tokens. Building a per-DS Astro skeleton in v1 would be designing for hypothetical needs and contradicts the seed's own discipline ("implementation order is enforced … sequenced after satellite-network ships so the contract is grounded in real consumer needs rather than guesses").

4. **No pool-side SVG slot consumer exists.** `design-bootstrap-image-slots` owns per-site `06-images/{logo,background,og-card-template}.svg` deterministically from persona + anatomy + chosen-DS tokens. Pool-side placeholder SVGs would duplicate this path with no consumer.

5. **The genuinely missing primitives are two.** Composing `design-create-design-system` N times under a diversity invariant (no current framework primitive does this), and pairwise visual-diversity scoring (no current audit skill does this — `test-audit-deliverable` is general-purpose per-deliverable QA, not pool-pairwise).

6. **`admin-bootstrap-operator-ds` is the composition precedent.** It wraps `design-create-design-system` exactly once with a fixed persona, holds a concurrency lock, archives on failure, and writes a structured bootstrap log. The pool generator generalizes this pattern from N=1 to N=variable with input variation per spawn.

7. **`design-create-design-system` is `sequential_only: true`** per its frontmatter. Sequential N invocations from the pool generator is the safe v1 default; bounded-parallel deferred.

8. **Workspaces are `global|landing-pages|seo|website`.** No `design` workspace exists. The pool's only consumer (`design-pick-from-pool`) is workspace `seo`. The natural home is `seo`.

9. **Section-catalog industry enum is `hvac|plumbing|roofing|electrical`.** Strict enum at the picker contract. Accept arbitrary slugs in the pool generator with a warning on non-cataloged slugs lets operators pilot new industries before catalog extension; pools shipped for non-cataloged slugs still validate against `pool-manifest-read.schema.json` (which does not enum industry).

## Decision Framing

The following decisions are locked from operator review and ground the recommended direction:

- **v1 scope = Tokens + POOL.md only.** Drop Astro theme-pack and pool-side SVG slot leaves.
- **Workspace = `seo`.**
- **Partition = 2 skills + 1 blueprint.** `design-create-pbn-design-pool`, `test-audit-pbn-design-pool`, blueprint `pbn-design-system-pool`.
- **Implement now.** Satellite-network is effectively shipped.
- **Audit math = full 5-dimension weighted similarity** (LCH hue, typography pairing, contrast tier, surface treatment, photo treatment).
- **Audit action = automatic re-roll, halt on exhaustion.** Budget = 3 per DS.
- **Extend dedup = exclude used archetypes upfront** from input-varier rotation.
- **Generation mode = sequential v1.** Parallel deferred.
- **Manifest form = YAML frontmatter, manifest-only discovery.**
- **Industry scope = accept arbitrary slugs, warn on non-cataloged.**
- **Defaults = target size 5, retry budget 3, halt on first failure.** Similarity threshold = TBD by implementation against real outputs.
- **No dedicated slash commands v1.**
- **Resume = re-run failed DS + full re-audit.**

Open decisions deferred to implementation:
- Specific 5-dimension similarity weights and the numeric similarity threshold.
- Archetype taxonomy enumeration (e.g., corporate, family-owned, budget, premium, modern, traditional, eco, technical, artisan, fast-and-friendly, …).
- Color-seed strategy (palette presets vs. hue-constrained random).
- Typography-pairing rotation strategy.
- Exact halt codes (`POOL_OVERWRITE_REFUSED`, `POOL_RETRY_BUDGET_EXHAUSTED`, `POOL_AUDIT_THRESHOLD_FAILED`, `POOL_INDUSTRY_NOT_CATALOGED_WARNING` etc.).

## Detailed Checklist

### Workstream 1 — Blueprint manifest (`.claude/workspaces/seo/blueprints/pbn-design-system-pool.md`)
- [ ] Frontmatter: `name: pbn-design-system-pool`, `version`, `type: blueprint`, `workspace_package: seo`, `workspace_scope: named`, `artifact_root`, `planning_root`, `phases[]`.
- [ ] Phases (minimum 2, ≥1 checkpoint per blueprint schema):
  - [ ] `phase: generate` → `skill: design-create-pbn-design-pool`, `checkpoint: false`.
  - [ ] `phase: audit` → `skill: test-audit-pbn-design-pool`, `checkpoint: false`.
  - [ ] `phase: reroll` → `skill: design-create-pbn-design-pool` with `handoff.subroutines: [phases/reroll-clustered]`, `checkpoint: false`.
  - [ ] `phase: finalize` → `skill: design-create-pbn-design-pool` with `handoff.subroutines: [finalize/write-pool-manifest]`, `checkpoint: true` (operator approval before pool publishes).
- [ ] Body: workflow diagram, phase narratives, halt-on-failure and resume contract, refuse-overwrite + `--extend` semantics, skill-gap analysis declaring zero gaps after the two new skills land.

### Workstream 2 — Skill `design-create-pbn-design-pool`
- [ ] Folder `.claude/skills/design-create-pbn-design-pool/` with `SKILL.md`, `kit/quickref.md`, `subroutines/`, `schemas/`, `scripts/`, `test/`.
- [ ] `SKILL.md` frontmatter: `name`, `version: "1.0.0"`, `_schema_version: "3.0.0"`, prefix-conformant name, `model: opus`, `tools: Read, Write, Glob, Grep, Bash, Task`, `output-type: artifact`, `workspace: seo`, `output_scope: shared`, `context: fork`, `disable-model-invocation: true`, `parallelizable: false`, `sequential_only: true`.
- [ ] Required inputs: `industry`, `output_path` (defaults to `.claude/shared/design-systems/<industry>/`), `target_size` (default 5), `retry_budget` (default 3), `similarity_threshold`. Optional: `extend` (boolean), `subroutines` (ordered targets).
- [ ] Subroutines:
  - [ ] `prep/vary-input-bundles` — produces N input bundles excluding archetypes already in POOL.md when `extend: true`. Output: in-memory bundle array + forensic `02-bundles.json`.
  - [ ] `phases/generate-pool` — sequential N spawns of `design-create-design-system` via `connectors/spawn-design-skill`. Slug = `<archetype>-<style>-<color>` kebab-case. Output: N DS folders.
  - [ ] `phases/reroll-clustered` — consumes audit output, identifies clustered DSes, re-runs `prep/vary-input-bundles` for the cluster set with exclusion, spawns generation. Counts retries against `retry_budget`. Halt `POOL_RETRY_BUDGET_EXHAUSTED` on exhaustion.
  - [ ] `connectors/spawn-design-skill` — invokes `design-create-design-system` with composed handoff. Mirrors `admin-bootstrap-operator-ds/subroutines/connectors/spawn-design-skill.md`.
  - [ ] `validation/preflight` — refuse-overwrite check on existing POOL.md when `extend != true`. Halt `POOL_OVERWRITE_REFUSED`. Acquire pool-level lock. Warn on non-cataloged industry slug.
  - [ ] `finalize/write-pool-manifest` — emits `POOL.md` (YAML frontmatter) validating against `pool-manifest-read.schema.json`. Appends `## Extension Log` entry on every `--extend`.
- [ ] Halt codes: `POOL_OVERWRITE_REFUSED`, `POOL_RETRY_BUDGET_EXHAUSTED`, `POOL_INDUSTRY_NOT_CATALOGED_WARNING`, `POOL_LOCK_HELD`, `MISSING_INPUT`, `INVALID_HANDOFF`.
- [ ] Test fixtures: `kit/fixtures/` with a 3-DS happy-path pool, a 2-DS extend case, and a cluster-then-reroll case using a stubbed `design-create-design-system` mock.

### Workstream 3 — Skill `test-audit-pbn-design-pool`
- [ ] Folder `.claude/skills/test-audit-pbn-design-pool/` with `SKILL.md`, `kit/quickref.md`, `subroutines/`, `schemas/`, `scripts/`, `test/`.
- [ ] `SKILL.md` frontmatter: `name`, `version: "1.0.0"`, `_schema_version: "3.0.0"`, `model: opus`, `tools: Read, Write, Glob, Bash`, `output-type: artifact`, `workspace: seo`, `output_scope: workspace`, `disable-model-invocation: true`.
- [ ] Required inputs: `pool_path` (industry pool root), `similarity_threshold`, `retry_budget_used` (for re-audit accounting).
- [ ] Subroutines (single-partition `analysis/`):
  - [ ] `analysis/score-color-distance` — LCH hue distance + neutral warmth distance between two tokens.yaml color blocks.
  - [ ] `analysis/score-typography-pairing` — heading family + body family + scale ratio + weight contrast.
  - [ ] `analysis/score-contrast-tier` — WCAG-derived contrast band of primary-on-surface and accent-on-surface.
  - [ ] `analysis/score-surface-treatment` — flat/glassy/textured/outlined inference from token presence and values.
  - [ ] `analysis/score-photo-treatment` — overlay strength, filter, aspect-ratio defaults (when `photo_treatment` block present; non-blocking when absent).
  - [ ] `analysis/aggregate-similarity` — weighted sum producing a single pairwise similarity score in `[0, 1]`.
  - [ ] `analysis/build-cluster-report` — emits matrix, max similarity, average similarity, and `clusters[]` of DS pairs above threshold.
- [ ] Output artifact `audit-report.json` at `<pool_path>/AUDIT.json` containing the matrix and cluster set. Validates against a new `audit-report.schema.json`.
- [ ] Acceptance harness covers: hand-crafted near-identical DSes are reliably flagged; clearly distinct DSes are reliably accepted; missing `photo_treatment` block is non-blocking.

### Workstream 4 — Schemas
- [ ] `.claude/schemas/pool-config.schema.json` — operator input shape.
- [ ] `.claude/skills/test-audit-pbn-design-pool/schemas/audit-report.schema.json` — audit output shape.
- [ ] POOL.md output must validate against the existing `.claude/skills/design-pick-from-pool/schemas/pool-manifest-read.schema.json` — no new write schema needed.

### Workstream 5 — Documentation
- [ ] Update `.claude/docs/reference-index.md` `## Skills`, `## Workspace`, and `## Schemas` tables with the new surfaces and their `Related Docs` columns.
- [ ] Cross-reference from `design-pick-from-pool/kit/pool-curation-quickref.md` pointing to the pool generator for automation.

### Workstream 6 — Verification & regression
- [ ] Existing `design-pick-from-pool` test fixtures still pass against pools authored by the new generator.
- [ ] `admin-bootstrap-operator-ds` flow unaffected (no edit to `design-create-design-system`).
- [ ] `framework:verify` passes (skill-shape scanner, hook tests).
- [ ] No drift between `design-create-pbn-design-pool` slug convention and the picker's `<archetype>-<style>-<color>` rule.

## Acceptance Criteria

- Running `design-create-pbn-design-pool` with `industry: hvac` and default config produces 5 design systems under `.claude/shared/design-systems/hvac/`, each as `<archetype>-<style>-<color>/{design-system.md, tokens.yaml}`.
- `.claude/shared/design-systems/hvac/POOL.md` exists, parses as YAML frontmatter, and validates against `pool-manifest-read.schema.json`.
- `test-audit-pbn-design-pool` emits a pairwise similarity matrix; no two DSes cluster above the configured threshold.
- `design-pick-from-pool` given `industry: hvac` can discover and consume the generated pool with zero manual operator wiring.
- Re-running `design-create-pbn-design-pool` against an existing pool halts with `POOL_OVERWRITE_REFUSED`. `extend: true` adds DSes without altering existing ones and appends a `## Extension Log` entry to `POOL.md`.
- Halt-on-failure halts pool generation atomically. Resume re-runs the failed DS and re-audits the whole pool; accepted DSes are not regenerated.
- Retry-budget exhaustion halts with `POOL_RETRY_BUDGET_EXHAUSTED` and a calibration-failure report identifying which DS or input axis is at fault.
- `design-create-design-system` is unmodified.

## Done Means

- Two new skills land with green acceptance harnesses.
- New blueprint manifest validates against `blueprint.schema.yaml`.
- Schemas land and are referenced by the relevant skills.
- Reference-index updated in the same merge as the new surfaces.
- A real `hvac` pool can be generated end-to-end with no out-of-framework glue.
- `D-merge-` rename applied uniformly across primary checkout and active worktree per the issue-state sync rule.

## Framework Anchors

### Skills
- `.claude/skills/design-pick-from-pool/SKILL.md`
- `.claude/skills/design-pick-from-pool/kit/pool-curation-quickref.md`
- `.claude/skills/admin-bootstrap-operator-ds/SKILL.md`
- `.claude/skills/design-create-design-system/SKILL.md`
- `.claude/skills/design-bootstrap-image-slots/SKILL.md`

### Documentation
- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/naming-convention.md`

### Workflow
- `.claude/workflow/orchestrator.md`
- `.claude/workflow/skill-shape-contract.md`

### Principles
- `.claude/skills/_principles/principles-design.md`
- `.claude/skills/_principles/principles-test.md`

### Root Artifacts
- `CLAUDE.md`

## Doc/Code Tensions

- The seed places the blueprint under a `design` workspace, but no `design` workspace exists in `.claude/workspaces/` (`global|landing-pages|seo|website`). Resolved: place blueprint under `seo` to co-locate with the only known consumer `design-pick-from-pool`.
- The seed proposes a per-DS `astro-theme/` export and pool-side `src/slots/{logo,background}.svg` placeholders. `dev-build-astro` does not consume theme-packs; `design-pick-from-pool` consumes tokens; `design-bootstrap-image-slots` already owns SVG slots at `06-images/` per-site. Resolved: drop both leaves from v1; revisit if/when a real Astro theme-pack consumer emerges.
- The seed labels the new blueprint `industry-design-system-pool`. The pool is satellite-network-scoped — the only consumer (`design-pick-from-pool`) is workspace `seo` and bound to the satellite-network industry enum, and every existing satellite-network surface uses the `pbn-` token (`cast-pbn-*`, `test-audit-pbn-*`, `arch-randomize-pbn-*`, `write-pbn-*`, `admin-pbn-*`). To stay consistent with that family, the blueprint is renamed `pbn-design-system-pool` and the two new skills are `design-create-pbn-design-pool` (verb `create`, object `pbn-design-pool`) and `test-audit-pbn-design-pool` (verb `audit`, object `pbn-design-pool`). Both skill names satisfy `naming-convention.md`: prefix-first, controlled verbs, 2-4 tokens after the prefix.

## Addendum Log

- `2026-05-12` Imported from portable seed report `issues/P-draft-seo-design-system-pool.md`. Operator locks captured: v1 = tokens + POOL.md only; workspace = seo; partition = 2 skills + 1 blueprint; implement now; audit = full 5-dim; reroll = automatic; threshold TBD; defaults target=5/retry=3/halt-first; extend = exclude used archetypes; generation = sequential v1; manifest = YAML frontmatter manifest-only; industry = accept-with-warning; resume = full re-audit; no slash commands v1.
- `2026-05-12` Renamed blueprint from seed's `industry-design-system-pool` to `pbn-design-system-pool` and skills to `design-create-pbn-design-pool` / `test-audit-pbn-design-pool` to match the established `pbn-` token used across the satellite-network family. Issue folder slug (`seo-design-system-pool`) retained as-is to preserve continuity with the immutable seed report filename.
