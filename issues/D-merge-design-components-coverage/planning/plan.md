# Planning Plan: design-components-coverage

## User Intent Snapshot

**Requested change:** Fix two framework-level bugs that surfaced during a phase 10 (`design-components`) run on a consumer project and caused a full phase re-run.

**Outcome sought:**

1. `design-create-components` produces dedicated e-commerce components (PDP, specs, subscribe-save, trust signals, cart, checkout) whenever the `pages` input contains product, category, or functional shop template types — even when the chosen variant HTML is a homepage mockup with zero shop-specific sections.
2. The orchestrator never executes a `disable-model-invocation: true` skill's logic inline. When the native `Skill` tool rejects the call (rule `skill-invocation-non-canonical`, priority 19), the orchestrator follows the canonical invoke contract: `handoff-resolver.ts draft` → canonical handoff write → `Task` spawn with the `Handoff ($ARGUMENTS):` prompt — letting PreToolUse run handoff validation, library injection, and the user authority gate.

**Why this matters now:**

The consumer-project re-run consumed an entire phase budget and only succeeded after the operator manually forced the Task dispatch path. Both bugs are framework-owned, will recur on any future project of similar shape (e-commerce intake + orchestrator dispatch), and are entirely addressable by changing framework code without consumer changes.

**Constraints and exclusions:**

- Out of scope: consumer-project deliverables (already resolved).
- Out of scope: blueprint phase definitions.
- Out of scope: changes to the hook enforcement engine beyond documentation alignment.
- Out of scope: a runtime detector for the "read SKILL.md then act like the skill" pattern (kept as a possible future issue if the framework later adds a reliable intent signal).
- Out of scope: consumer-app-specific component lists or design tokens.
- E-commerce coverage additions must be additive: non-e-commerce runs (`pages` array containing no shop-related template types) must not gain dead components, halts, or extra inventory.
- No new abstraction layer: extend existing subroutines (`prep/content-shape-extraction`, `analysis/shape-merge`, `analysis/gap-analysis`) and existing kit and runbook surfaces.

**Decision trigger:**

Planning is complete when the user approves this synthesized `plan.md`. After approval, the issue advances `P-synth -> I-draft` and implementation consultant files are drafted.

## Scope

**Bug 1 — Content-shape coverage gap (`design-create-components`)**

- `kit/contracts.md` — define the E-commerce Coverage Contract (trigger table, required shapes, required component IDs, HALT code, page-type classifier).
- `subroutines/analysis/gap-analysis.md` — new Step 0 that injects page-type-derived e-commerce shapes into the section inventory, plus new Step 3.6 e-commerce coverage check with `HALT: ECOMMERCE_COVERAGE_FAILED`.
- `subroutines/prep/content-shape-extraction.md` — one-sentence preference note in Step 3 directing shop-type pages to prefer e-commerce shape names from the existing table. No structural change.
- `subroutines/analysis/shape-merge.md` — no change.
- `SKILL.md` — minor note on the "Content shape coverage" universal-rule row clarifying that e-commerce coverage is enforced under that rule.
- `phases/whole-skill-default` — derivation of the `ecommerce_page_types` input from the `pages` array at skill startup.

**Bug 2 — Orchestrator dispatch bypass (registered framework skills)**

- `.claude/workflow/orchestrator.md` runtime-model section — explicit one-paragraph inline-execution prohibition.
- `.claude/workflow/orchestrator/invoke-contract.md` Step 6 Spawn — paired explicit prohibition.
- `.claude/workflow/orchestrator/delegation.md` common-mistakes table — new row naming the inline-execution-after-Skill-rejection failure mode.

## Non-Goals

- Building a runtime detector that scans the orchestrator's tool stream for inline `SKILL.md` execution (deferred to a separate future issue when a reliable intent signal exists).
- Re-architecting `disable-model-invocation` to allow Skill-tool invocation with parity injection.
- Adding e-commerce-specific skills, blueprints, or workspace packages.
- Adding a `_principles` reinforcement entry for Bug 2 (the three runbook surfaces are sufficient).
- Mutating `analysis/shape-merge` (both consultants agree).

## Deliverables

1. Updated `subroutines/analysis/gap-analysis.md` with Step 0 (inventory injection) and Step 3.6 (e-commerce coverage check + HALT).
2. Updated `kit/contracts.md` with the "E-commerce Coverage Contract" section immediately after "Navigation Coverage Contract," including the trigger table with shape-type names alongside component IDs, the page-type classifier table, and the HALT code.
3. Updated `subroutines/prep/content-shape-extraction.md` Step 3 "Prefer existing names" note with the e-commerce naming preference sentence.
4. Updated `SKILL.md` "Content shape coverage" universal-rule row note.
5. Updated `phases/whole-skill-default` to derive `ecommerce_page_types` from the `pages` array.
6. Updated `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/workflow/orchestrator/delegation.md` with the inline-execution prohibition prose.
7. Acceptance fixture under `.claude/skills/design-create-components/kit/fixtures/ecommerce-coverage/` plus verifier at `scripts/verify-ecommerce-coverage.ts`.
8. `.claude/docs/reference-index.md` updates for any new files (per merge-time audit rule).

## Inputs Reviewed

- `issues/P-draft-design-components-coverage.md` (portable seed report).
- `.claude/skills/design-create-components/SKILL.md`.
- `.claude/skills/design-create-components/subroutines/prep/content-shape-extraction.md`.
- `.claude/skills/design-create-components/subroutines/analysis/shape-merge.md`.
- `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md`.
- `.claude/skills/design-create-components/kit/contracts.md`.
- `.claude/workflow/orchestrator.md`.
- `.claude/workflow/orchestrator/invoke-contract.md`.
- `.claude/workflow/orchestrator/delegation.md`.
- `.claude/workflow/orchestrator/handoff-schema.md`.
- `.claude/workflow/skill-shape-contract.md`.
- `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts`.
- `.claude/hooks/pretool/pretool-task.ts`.
- `.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`.
- `planning/claude.md` (Claude's independent planning position + owned rebuttal addendum).
- `planning/codex.md` (Codex's independent planning position + owned rebuttal addendum).

## Findings

### Bug 1: pipeline boundaries

`prep/content-shape-extraction` declares "Extract only, do NOT design" in its Constraints section. Synthesizing required shapes that are not present in the source content is a design/coverage decision that violates this constraint.

`analysis/shape-merge` consumes `shape_manifests` from prep and produces `_section-inventory.yaml`. Its input contract is the manifests, so injecting synthetic shapes here also breaks an input contract.

`analysis/gap-analysis` already accepts requirement-bearing inputs (`pages` is required; `ia_navigation_requirements` and `composition_maps_path/_navigation-spec.json` are optional in Step 3.5). Its Step 3.5 navigation-coverage check directly adds `needs-creation` entries with `source: ia` when no matching inventory entry exists. This is the existing pattern for "requirement arrives outside the content-shape pipeline."

`kit/contracts.md` already has a "Navigation Coverage Contract" section enumerating required navigation component types per IA annotation, with a paired HALT condition. This is the existing pattern for "requirement type → required components → HALT primitive."

### Bug 2: enforcement chain

`skill-invocation-non-canonical` (priority 19) refuses native `Skill` calls for registered framework skills. `pretool-task.ts` runs the enforcement engine on `Task` spawns. When the orchestrator reads a `SKILL.md` and executes its steps through ordinary Read/Write/Bash, no hook event fires.

The current runbook prose forbids the wrong `Skill`-tool lane explicitly but does not name the inline-execution lane as a violation. This is the actual gap.

A runtime detector for "orchestrator read SKILL.md then acted on it" is structurally hard because the tool stream is indistinguishable from legitimate `SKILL.md` reads in `consult-issue`, `explain-issue`, and `check-issue` workflows. Both consultants agree on excluding it from this issue.

## Judge Synthesis

This issue has one real fork (Bug 1 enforcement locus), two reconciliations (page-type classifier, naming layer), and one strong convergence (Bug 2 doc-only fix). Each is resolved here on evidence.

### Decision 1 — Bug 1 enforcement locus: gap-analysis Step 0 inventory injection plus Step 3.6 coverage check

Codex argues the materialization must happen before gap-analysis so e-commerce shapes flow through the content-shape inventory like any other content-originated shape. Claude argues extraction's "extract only, do NOT design" contract forbids synthesizing shapes there, and that the navigation precedent shows gap-analysis can manufacture entries directly.

Both arguments are correct under their respective scopes. The fork closes by separating where the materialization *cannot* happen from where it *should* happen:

- It cannot happen in `prep/content-shape-extraction` (extraction contract violation; Claude wins this).
- It does not need to happen in `analysis/shape-merge` (shape-merge's input contract is `shape_manifests`, and both consultants agree shape-merge stays unchanged).
- It must happen before `analysis/gap-analysis` runs its existing Step 1–4 against the inventory (Codex's invariant: required shapes are in `_section-inventory.yaml` before coverage verifies).

The synthesis is **a new Step 0 inside `analysis/gap-analysis`** that ingests `ecommerce_page_types` and injects the required e-commerce shapes into the working section inventory (with `status: needs-creation`, `source: content`, `variant_match: null`) before Step 1 runs. The injected entries then flow through Steps 1–4 (mapping, categorization, status/source assignment, prioritization) as ordinary content-originated entries. Step 3.6 then verifies coverage and emits `HALT: ECOMMERCE_COVERAGE_FAILED` if any required entry is missing or was silently dropped.

This satisfies:

- Codex's invariant — required shapes are in the inventory before the coverage halt runs.
- Claude's invariant — extraction does not synthesize content.
- Codex's reading of the seed report's "content-shape extraction produces distinct shapes" requirement, interpreted at pipeline scope rather than at prep-subroutine scope. The pipeline as a whole produces distinct e-commerce shapes; the synthesis happens in analysis, which is where design decisions are allowed.
- The seed report's "Step 4b should produce distinct e-commerce shapes" line — Step 4b in `phases/whole-skill-default` is the prep+analysis chain; the chain as a whole produces the distinct shapes.
- Both consultants' "no new skill" rule.
- The navigation precedent's general shape (requirement enters at analysis, HALT lives in analysis).

Where the synthesis differs from Claude's original position: gap-analysis is no longer purely a coverage verifier — it also injects inventory entries when an upstream input declares them. This is one extra step but stays within the same subroutine, so it preserves the existing input-contract boundaries.

### Decision 2 — Page-type classifier: explicit and co-located

Both consultants conceded the classifier must be explicit. Claude conceded in the rebuttal; Codex named it as risk #1 in the independent position. The synthesized contract names:

- The `pages[]` entry field that holds the template token (`page_type`, derived from `arch-create-ia` output, with fallback to `template` when present).
- The canonical accepted token list: `product`, `category`, `cart`, `checkout`, `account`, `subscribe-save`, plus the documented extensibility token `functional` paired with an explicit per-project shop-token allowlist in the project's IA deliverable.
- Co-location: the trigger token list lives in `kit/contracts.md` next to the E-commerce Coverage Contract trigger table, with `arch-create-ia` cross-referenced in its row of `reference-index.md`.

### Decision 3 — Shape-type vs component-ID naming: three-column trigger table

Both naming proposals are at different pipeline layers. The synthesized E-commerce Coverage Contract in `kit/contracts.md` uses one trigger table with three columns:

| Page-type Trigger | Required Shape Type | Required Component ID | Taxonomy Category |
|-------------------|---------------------|-----------------------|-------------------|

The shape-type column matches the `type:` strings used in `_section-inventory.yaml` (Codex's preferred granularity). The component-ID column matches `comp-*` IDs used in the gap table and `_component-map.json` (Claude's preferred granularity). If prep extraction does produce a matching shape-type entry from real content, gap-analysis Step 0 sees it and does not duplicate.

### Decision 4 — Bug 2 surface: doc-only in three runbooks plus no `_principles` addition

Both consultants converged. The synthesized scope adds the inline-execution prohibition to `orchestrator.md`, `invoke-contract.md` Step 6, and `delegation.md` common-mistakes table, with no `_principles/principles-design.md` line and no `SKILL.md` per-skill annotation. Runtime detection is recorded under non-goals with a future-issue reference for the day a reliable intent signal exists.

### Decision 5 — `SKILL.md` universal-rule row note

Codex's rebuttal asks the synthesis to "name e-commerce coverage inside [the Content shape coverage] rule or its executable owner notes so future readers do not treat it as only generic IA-section coverage." Claude originally said no rule row change. The synthesis adopts Codex's lighter form: keep the existing rule row but add a parenthetical to its `invariant` cell — "Every semantic content shape becomes a component or causes a blocking halt (including page-type-derived e-commerce shapes per `kit/contracts.md` E-commerce Coverage Contract)."

## Decision

Adopt the synthesized direction: gap-analysis Step 0 inventory injection plus Step 3.6 coverage check, with `kit/contracts.md` as the contract surface, prep extraction touched only by a one-sentence naming-preference hint, shape-merge unchanged, and the three orchestrator runbooks updated with the inline-execution prohibition.

Phase status: awaiting user approval. On approval, advance `P-synth -> I-draft`.

## Dependencies

- `phases/whole-skill-default` must run before `analysis/gap-analysis` so that `ecommerce_page_types` is populated for Step 0.
- `arch-create-ia` must produce `page_type` tokens in the project's IA deliverable that match the canonical token list, or the project must declare a per-project shop-token allowlist.
- No hook engine changes; no schema changes; no new framework script.

## Detailed Checklist

### Bug 1 — Content-shape coverage

- [ ] **Contract:** Add "E-commerce Coverage Contract" to `.claude/skills/design-create-components/kit/contracts.md` immediately after "Navigation Coverage Contract." Include:
  - Three-column trigger table (Page-type Trigger | Required Shape Type | Required Component ID | Taxonomy Category).
  - Page-type classifier sub-table naming the `pages[]` field, the canonical token list, and the per-project extensibility rule.
  - `HALT: ECOMMERCE_COVERAGE_FAILED` definition with the precise halt-message format.
  - Note: "the variant provides aesthetic language for content-originated e-commerce components" (Codex risk #3 mitigation).
- [ ] **Derivation:** Update `phases/whole-skill-default` to derive `ecommerce_page_types` from `handoff.inputs.pages[]` at skill startup, using the classifier from `kit/contracts.md`. Pass the derived array into `analysis/gap-analysis`.
- [ ] **Gap-analysis Step 0:** Add Step 0 "Inject e-commerce-derived shapes into the section inventory" to `subroutines/analysis/gap-analysis.md`. For each required shape in `kit/contracts.md` E-commerce Coverage Contract whose `Page-type Trigger` is satisfied by `ecommerce_page_types`, ensure an inventory entry exists (matched by shape-type string from the contract); when absent, add one with `status: needs-creation`, `source: content`, `variant_match: null`, and a `notes` value pointing to the contract row.
- [ ] **Gap-analysis Step 3.6:** Add Step 3.6 "E-commerce Coverage Check" mirroring Step 3.5 navigation-coverage structurally. Verifies every required component ID is present in the gap table.
- [ ] **HALT row:** Add `HALT: ECOMMERCE_COVERAGE_FAILED: [missing types]` to the Validation section of `subroutines/analysis/gap-analysis.md`.
- [ ] **Prep hint:** Add one preference sentence to Step 3 "Prefer existing names" in `subroutines/prep/content-shape-extraction.md` — "When the page metadata indicates a shop-related template token (per `kit/contracts.md` E-commerce Coverage Contract), prefer the e-commerce shape names from the table over generic structural names."
- [ ] **SKILL.md note:** Update the "Content shape coverage" universal-rule row in `SKILL.md` with the parenthetical note from Decision 5.
- [ ] **Fixture:** Create `.claude/skills/design-create-components/kit/fixtures/ecommerce-coverage/`:
  - `pages.yaml` — one product, one category, one cart, one checkout, plus an about/contact page for additivity.
  - `variant.html` — homepage-only mockup, no shop sections.
  - `content/*.md` — writer pages with generic but realistic content (sparse shop-pattern markers).
  - `expected.json` — required `comp-*` IDs and required shape-type strings that must appear in the produced gap table and `_section-inventory.yaml`.
- [ ] **Verifier:** Create `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`. Asserts (a) shop fixture produces all required IDs, (b) non-shop fixture produces no `ECOMMERCE_COVERAGE_FAILED` halt and no spurious e-commerce components.
- [ ] **Additivity:** Verify a `pages` array with no shop tokens leaves the inventory and gap table unchanged from current behavior. Document the verification in the fixture.
- [ ] **reference-index.md:** Update `.claude/docs/reference-index.md` rows for `design-create-components` if the new fixture folder, verifier script, or kit additions change the Related Docs column.

### Bug 2 — Dispatch enforcement

- [ ] **orchestrator.md:** Add one paragraph to the Runtime Model section, immediately after the "Native `Skill` tool invocation does not currently provide parity..." sentence, stating that inline execution of a `disable-model-invocation: true` skill's SKILL.md steps is a contract violation; the only valid continuation after `skill-invocation-non-canonical` blocks is `handoff-resolver.ts draft` → handoff write → `Task` spawn.
- [ ] **invoke-contract.md Step 6:** Add a paragraph at the end of Step 6 Spawn stating that reading the SKILL.md to understand the contract is permitted; treating it as a procedure to run directly is not. Cite the inline-execution prohibition added in `orchestrator.md`.
- [ ] **delegation.md:** Add a new row to the Common Delegation Mistakes table — `Wrong: Orchestrator reads SKILL.md and executes its steps inline after the Skill tool rejected the call. | Right: Treat Skill rejection as the signal to run handoff-resolver.ts draft and spawn Task with the canonical handoff path.`
- [ ] **No hook changes:** Confirm `pretool-task.ts` and `skill-invocation-non-canonical.ts` are unchanged.
- [ ] **No SKILL.md frontmatter changes:** Confirm no per-skill annotation is added.
- [ ] **No _principles changes:** Confirm `_principles/principles-design.md` is not touched.
- [ ] **Non-goal record:** In the implementation plan, record runtime detection as a deferred future issue, citing the indistinguishability of inline-execution from legitimate SKILL.md reads.
- [ ] **reference-index.md:** Verify rows for `orchestrator.md`, `invoke-contract.md`, and `delegation.md` remain accurate (no new files added).

### Cross-cutting

- [ ] `bun run hooks:typecheck` clean.
- [ ] `bun run framework:verify` clean.
- [ ] `bun run skills:scan --json` clean for `design-create-components`.
- [ ] Fixture verifier passes both the shop-present and shop-absent cases.
- [ ] `.claude/docs/reference-index.md` audit clean (per merge-time rule).

## Acceptance Criteria

(Carried verbatim from the seed report.)

- When `pages` input includes product, category, or functional template types, the skill produces dedicated e-commerce components (PDP, specs, subscribe-save, trust signals, cart, checkout at minimum).
- Content-shape extraction produces distinct shapes for e-commerce page types even when the variant HTML contains no shop-specific sections.
- Gap analysis flags missing e-commerce coverage when shop-related page types are in the input.
- The orchestrator never executes skill logic inline for skills with `disable-model-invocation: true`.
- The orchestrator follows the full invoke contract (handoff resolution → canonical handoff write → Task spawn) when the `Skill` tool rejects a skill call.
- The PreToolUse enforcement chain (handoff validation, library injection, user authority gate) runs on every skill execution without exception.

**Synthesis interpretation:** The second criterion ("Content-shape extraction produces distinct shapes…") is satisfied at pipeline scope. The prep extraction subroutine is touched only with a preference hint; the structural production of the distinct shapes happens in `analysis/gap-analysis` Step 0 and flows into `_section-inventory.yaml` from there.

## Done Means

Both bugs are fixed at the framework level so that:

- A fresh consumer project with an e-commerce-bearing `pages` array and a homepage-only variant produces all named e-commerce components on first dispatch, with no manual re-run, and a non-shop project runs unchanged.
- A fresh orchestrator session that encounters a `disable-model-invocation: true` skill follows the canonical invoke contract end-to-end on first attempt, with PreToolUse enforcement firing exactly once on the Task spawn.

## Framework Anchors

### Skills

- `.claude/skills/design-create-components/SKILL.md`
- `.claude/skills/design-create-components/subroutines/prep/content-shape-extraction.md`
- `.claude/skills/design-create-components/subroutines/analysis/shape-merge.md` (unchanged; verified in synthesis)
- `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md`
- `.claude/skills/design-create-components/kit/contracts.md`
- `.claude/skills/design-create-components/phases/whole-skill-default.md` (assumed to exist at `subroutines/phases/whole-skill-default.md`; implementation plan to confirm exact path)

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`

### Workflow

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/orchestrator/invoke-contract.md`
- `.claude/workflow/orchestrator/delegation.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/workflow/skill-shape-contract.md`

### Principles

- `.claude/skills/_principles/principles-design.md` (read for grounding; not touched)

### Root Artifacts

- `issues/P-draft-design-components-coverage.md` (portable seed report; kept in place as source artifact)

## Doc/Code Tensions

- Seed-report term "content-shape extraction (Step 4b)" — resolved against the framework vocabulary by interpreting Step 4b at the pipeline level (`phases/whole-skill-default` prep+analysis chain) rather than as the prep subroutine `prep/content-shape-extraction` alone. The synthesis records this resolution in `## Acceptance Criteria` interpretation note.
- Seed-report term "Skill tool" — resolved to the native `Skill` tool (capital S) blocked by rule `skill-invocation-non-canonical` at priority 19.
- Seed-report term "Task agent" — resolved to a `Task` subagent spawned with `context: fork`.
- Codex/Claude term split "shape type" vs "component ID" — resolved into one three-column trigger table in `kit/contracts.md` Decision 3.
- "Skill subroutine" vs framework's "subroutine" — the synthesis uses `subroutine` throughout.

## Addendum Log

- 2026-05-11: Imported portable seed report at `issues/P-draft-design-components-coverage.md` via `tamdoma-consult-issue` portable-seed-report-import flow.
- 2026-05-11: Initial Claude planning position written.
- 2026-05-11: Initial Codex planning position written.
- 2026-05-11: Claude rebuttal addendum written.
- 2026-05-11: Codex rebuttal addendum written.
- 2026-05-11: Planning synthesis rewrite of `plan.md` integrating both independent positions plus both owned rebuttal addendums. One real fork resolved on evidence (Bug 1 enforcement locus → gap-analysis Step 0 injection plus Step 3.6 coverage check). Phase remains `P-synth` awaiting user approval.
