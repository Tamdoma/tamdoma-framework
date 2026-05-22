# Position

The framework already has every enforcement primitive the seed report describes. What is missing is a uniform, scannable place where each blueprint declares which phase-to-phase promises exist, where each one is enforced, and what fails when the promise breaks. The smallest credible discipline is a local `## Phase Contracts` table per blueprint, a verifier that reads those tables through the existing `framework:verify` lane, and a one-shot backfill across every current blueprint and the satellite-network runtime surface. Anything heavier than that — a central registry, a new package script, a new runtime mode, or a new global control plane — duplicates the framework's existing execution hierarchy of workspace, blueprint, phase, skill, and subroutine (`.claude/docs/llm-context.md`) without changing what actually blocks a bad phase boundary.

The right framework-native term is **phase-boundary contract coverage**, distinct from handoff-shape validation (`.claude/workflow/orchestrator/handoff-schema.md`), deterministic deliverable verification (`.claude/workflow/orchestrator/verification.md`), `test-verify` cross-reference checks (`.claude/skills/test-verify/SKILL.md`), and skill-shape conformance (`.claude/workflow/skill-shape-contract.md`). Coverage is the authoring-time discipline that decides, for every cross-phase promise, which of those existing layers is the blocking owner before runtime can rely on the promise.

Authoring this discipline is not a new mental model so long as the declaration sits in the blueprint markdown — where phases, handoffs, scopes, parallel-with declarations, and verification sub-phases already live (`.claude/workspaces/website/blueprints/local-business-website.md`). Putting it anywhere else, even a workflow-folder registry, asks operators to maintain two parallel control planes for the same blueprint.

# Recommended Direction

## 1. Where the coverage declaration lives

Add a single new section to every blueprint markdown file:

```markdown
## Phase Contracts

### Blocking

| id | produced_by | consumed_by | enforced_by | blocks_at | failure_code | evidence |
|---|---|---|---|---|---|---|
| local-business-website.ia-to-wireframe.site-tree | information-architecture | wireframing | handoff-schema | wireframing | MISSING_VERIFIED_INPUT | .claude/hooks/validation/validate-handoff-schema.ts |
| local-business-website.composition-to-render.section-coverage | composition-maps | development-render-verify | test-verify | development-render-verify | RENDER_COVERAGE_FAIL | .claude/skills/test-verify/subroutines/verify/render-coverage.md |

### Advisory

| id | source | consumer | reason_blocking_not_owned |
|---|---|---|---|
| local-business-website.brand-voice-tone | design-system | content-writing-execution | prompt-facing voice is not deterministically checkable; tracked by test-content-quality humanizer-contract |

### No Blocking Cross-Phase Contract

- project-init
- info-gathering
- deployment
```

Rationale:

- The blueprint already enumerates phases in frontmatter `phases:` and narrates handoffs and verification strategy in prose. Adding one structured section keeps ownership local and avoids a detached registry that drifts.
- Every consumer relationship is blueprint-specific. The same upstream skill (e.g., `arch-create-ia`) produces different downstream consumers in `local-business-website` vs `national-brand-website` vs `satellite-network`. Co-locating the table with the blueprint preserves that relationship instead of flattening it into a global file.
- `produced_by` and `consumed_by` must be exact phase names from the same blueprint's `phases:` array so the verifier can cross-link them with no fuzzy matching.
- The `## No Blocking Cross-Phase Contract` list lets authors explicitly classify manual, system, prep, or housekeeping phases as out-of-scope without inventing per-phase placeholder rows.

## 2. Which verifier enforces authoring coverage

Extend `.claude/workflow/scripts/contracts-verify.ts` (`.claude/workflow/scripts/contracts-verify.ts`). That script is already named "Contracts Verification," is already wired into the `framework:verify` chain via `package.json`, and already mixes generated-artifact freshness checks with subroutine-shape warnings. Adding blueprint phase-contract scanning is the same category of authoring-time check, not a runtime concern.

Concrete extension surface:

- Walk every `.claude/workspaces/*/blueprints/*.md` (the same shape the orchestrator already knows about via `manifest.yaml`).
- Parse blueprint frontmatter `phases:` into the canonical phase set.
- Parse `## Phase Contracts` into the three sub-tables.
- Fail when:
  - a phase in `phases:` does not appear in any sub-table or in `## No Blocking Cross-Phase Contract`.
  - a blocking row names a `produced_by` or `consumed_by` that does not match a phase in the same blueprint.
  - a blocking row's `enforced_by` is not one of the allowed enum values.
  - a blocking row's `evidence` path does not resolve on disk (when `enforced_by` is path-backed).
  - an advisory row lacks `reason_blocking_not_owned`.
- Emit `skills:scan`-style structured findings so the failure surface stays consistent with existing static verifiers (`.claude/hooks/scripts/scan-skill-shape.ts`).

Do not add a new package.json script. The existing `contracts:verify` lane is the right home; fragmenting verification across more entrypoints harms the single-checker discoverability the framework currently has.

## 3. Required fields for blocking contracts

```yaml
id:            "<blueprint-name>.<short-slug>"
produced_by:   "<phase-name-from-phases-array>"
consumed_by:   "<phase-name-from-phases-array>"
enforced_by:   one of:
                 - handoff-schema
                 - hook
                 - deterministic-deliverable-verification
                 - skill-gate-script
                 - test-verify
                 - framework-verify
blocks_at:     "<phase-name-from-phases-array>"   # must equal consumed_by or a later phase in the same blueprint
failure_code:  "<UPPER_SNAKE_CODE>"
evidence:      "<repo-relative path>" | null      # required when enforced_by is path-backed (hook | skill-gate-script | test-verify | framework-verify); null only when enforced_by is handoff-schema or deterministic-deliverable-verification
```

`status` is implicit: a row in the `### Blocking` sub-table is blocking; a row in `### Advisory` is advisory. Splitting the tables makes the difference unmistakable in failure messages and prevents the visual collapse of advisory rows into the blocking list.

The `enforced_by` enum is fixed at this set on purpose. Adding a new enforcement category is a framework contract amendment, not a per-blueprint choice. This forces every new author to choose an existing layer and keeps the runtime surface stable.

## 4. Sibling issue retirement guidance

Default to **keep**. Only fold a sibling when the buildout actually implements the concrete runtime owner the sibling demands and the new contract row points at that owner with passing `framework:verify` output.

Specific calls:

- `P-draft-meta-verification-coverage`, `P-draft-render-image-coverage`, `P-draft-mockup-content-coverage` — **defer**. Do not start them until this buildout decides where their verifier owners live in the new contract surface; they may be subsumed if the buildout places the verifier in `test-verify` subroutines, or may stay open if real subroutine code is still missing.
- `P-draft-section-shape-alignment`, `P-draft-section-markdown-piping`, `P-draft-canonical-geo-source`, `P-draft-image-prop-wiring`, `P-draft-nav-rendering-layer`, `P-draft-parallel-execution-mandate`, `P-draft-handoff-constraint-propagation`, `P-draft-orchestrator-resume-contract`, `P-draft-canonical-business-sections`, `P-draft-design-system-motion` — **keep**. Each has concrete runtime behavior that this issue cannot deliver. The new contract rows for these areas will point at the runtime owner the sibling issue produces.
- `P-draft-decouple-verify-issues` — **keep and unblock**. Fixes a `framework:verify` data-provenance defect that should not wait for the umbrella buildout if main verification is broken.

The final implementation must produce a sibling-retirement matrix as a merge prerequisite, with each row citing the contract row or runtime implementation that justifies the deletion (or stating "kept" / "deferred" with reason).

## 5. What "cover all cases" means

Full backfill, done in one issue, on a per-workspace partition:

- **Global template** (`.claude/workspaces/global/blueprints/_template.md`) — add the `## Phase Contracts` skeleton so every future blueprint inherits the pattern.
- **website** — `technical-seo-fix`, `national-brand-website`, `local-business-website`, `ecommerce-website` (`.claude/workspaces/website/blueprints/local-business-website.md` confirms the live frontmatter and verification-phase pattern the rows will reference).
- **landing-pages** — `advertising-landing-page`.
- **seo** — `technical-seo-audit`, `backlink-portfolio-audit`, `satellite-network`. The satellite-network blueprint additionally needs evidence rows pointing into the workspace runtime surface at `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`, `runbook.md`, `phase-input-map.json`, and the JSON schemas under `schemas/` whenever those files define data a later phase consumes.
- **pitch** — `client-pitch-presentation` plus the per-blueprint config at `.claude/workspaces/pitch/blueprints/client-pitch-presentation-config.json` and the pitch schemas.

The backfill is the implementation. `contracts:verify` should land **already enabled in block mode** with the full backfill in the same change set, not staged behind a warn-only flag. Staged enablement guarantees drift; a single-PR strict cutover keeps the truth in the verifier from day one. The complexity-posture constraint is honored because the discipline is one new markdown section + one verifier extension, not a new layer.

# Risks

1. **Author burden creep.** Forcing every blueprint phase to either claim a contract row or appear in `## No Blocking Cross-Phase Contract` adds verbosity for trivial manual/system phases. Mitigation: the no-blocking list is a bullet list, not per-row scaffolding, and the global template carries the pattern so new blueprints inherit the shape with minimal effort.

2. **Double-truth with handoff schema (`.claude/workflow/orchestrator/handoff-schema.md`).** A row with `enforced_by: handoff-schema` that names a path-backed input duplicates checks the hook already performs. Mitigation: when `enforced_by` is `handoff-schema` or `deterministic-deliverable-verification`, the verifier confirms the row's metadata is well-formed but does not re-execute the runtime check; the existing layers continue to own the actual block.

3. **Advisory escape hatch.** Easy advisory classification lets authors avoid implementing real verifiers. Mitigation: `reason_blocking_not_owned` is required and reviewed during synthesis; advisory rows must name the existing checker that partially mitigates the gap (e.g., the humanizer-contract for prompt-facing voice) when one exists.

4. **Satellite-network workspace-specific surface.** `seo/satellite-network` carries runtime schemas and scripts (`.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`, `schemas/`, `phase-input-map.json`) outside the blueprint markdown. If those surfaces define phase-to-phase data, contract rows must point at them via `enforced_by: skill-gate-script` and `evidence: <script path>`. Mitigation: the all-surface backfill must walk that workspace explicitly and the verifier must accept evidence paths into `.claude/workspaces/*/` not only `.claude/skills/*/`.

5. **Sibling-issue duplication.** When a kept sibling issue (e.g., `P-draft-nav-rendering-layer`) later lands its runtime owner, the contract row's `evidence` path will need to be updated. Mitigation: the merge step for any sibling issue includes "update the umbrella contract row" as a regression checklist item; the verifier already fails on missing evidence paths so drift is loud, not silent.

6. **Verifier scope leakage into runtime data.** A verifier that reads beyond blueprint markdown and `enforced_by` evidence paths could accidentally tie itself to `.spec/` runtime state or `issues/` artifacts. Mitigation: hard-restrict the new scanner to `.claude/workspaces/*/manifest.yaml`, `.claude/workspaces/*/blueprints/*.md`, the `enforced_by` enum mapping, and on-disk existence of declared evidence paths. No `.spec/` or `issues/` reads, ever.

7. **`framework:verify` becomes a wall.** If the backfill is incomplete in any merged PR, `framework:verify` blocks every other commit. Mitigation: synthesize the backfill into per-workspace stages within the implementation plan, but land them as one PR; do not interleave with unrelated framework work.

# Simpler Alternative

Land only the rule + the global template update + the verifier extension, and skip the full backfill in this issue. Each blueprint then gains its `## Phase Contracts` section the next time it is touched for other work.

Pros: ships immediately, minimal blast radius, no `framework:verify` wall.

Cons: violates the operator's explicit constraint that the implementation plan must include a full buildout across every current workspace and blueprint. Also leaves a long indeterminate period where the framework claims a coverage discipline but most blueprints have not adopted it — which is exactly the silent-suppression failure mode the seed report names. Recommend this only if planning synthesis or the user explicitly retreats from the all-surfaces requirement.

# Checklist

### Workstream A — Vocabulary And Ownership

- [ ] Choose `phase-boundary contract coverage` as the canonical framework term and use it consistently across docs.
- [ ] Add the term to `.claude/docs/concepts.md` with a one-paragraph definition distinguishing it from handoff validation, deterministic deliverable verification, `test-verify`, and skill-shape conformance.
- [ ] Add one rule line to `.claude/docs/llm-context.md` under Key Rules: "Every cross-phase promise in a blueprint must be declared in the blueprint's `## Phase Contracts` section and owned by an existing enforcement layer."
- [ ] Add a one-paragraph mention to `.claude/docs/framework-overview.md` near the verification description; do not bloat the overview.
- [ ] State explicitly in the new doc that this is an authoring discipline scanned by `framework:verify`, not a new runtime mode.

### Workstream B — Declaration Shape

- [ ] Lock the three-sub-table shape (`### Blocking`, `### Advisory`, `### No Blocking Cross-Phase Contract`).
- [ ] Lock the blocking-row fields: `id`, `produced_by`, `consumed_by`, `enforced_by`, `blocks_at`, `failure_code`, `evidence`.
- [ ] Lock the `enforced_by` enum: `handoff-schema`, `hook`, `deterministic-deliverable-verification`, `skill-gate-script`, `test-verify`, `framework-verify`.
- [ ] Document the rule that `enforced_by` of `handoff-schema` or `deterministic-deliverable-verification` allows `evidence: null` because the layer is centrally owned; all other values require a path-backed evidence file.
- [ ] Document the rule that `produced_by`, `consumed_by`, and `blocks_at` must be exact phase names from the same blueprint's frontmatter.

### Workstream C — Static Verification

- [ ] Extend `.claude/workflow/scripts/contracts-verify.ts` to walk `.claude/workspaces/*/blueprints/*.md`.
- [ ] Add a fail mode for: undeclared phase, unknown `enforced_by`, dangling phase reference, missing evidence file, malformed table row.
- [ ] Reuse the structured-error pattern already used by `scan-skill-shape.ts` for consistent operator UX.
- [ ] Add fixture coverage under `.claude/workflow/scripts/tests/` (or wherever the existing contracts-verify tests live) for: valid blueprint, missing-coverage blueprint, dangling-phase-reference blueprint, unknown-enforcer blueprint, missing-evidence blueprint, satellite-network workspace-specific evidence path.
- [ ] Do not add a new `package.json` script; the existing `contracts:verify` lane is the owner.

### Workstream D — Existing Layer Integration

- [ ] Document that `handoff-schema` rows do not duplicate the runtime check performed by `.claude/hooks/validation/validate-handoff-schema.ts`.
- [ ] Document that `test-verify` rows must reference an actual subroutine file under `.claude/skills/test-verify/subroutines/verify/<name>.md`.
- [ ] Document that `skill-gate-script` rows must reference an actual script file under `.claude/skills/<skill>/scripts/` or `.claude/workspaces/<workspace>/<package>/scripts/`.
- [ ] Document that `deterministic-deliverable-verification` rows acknowledge the post-skill verification chain at `.claude/workflow/orchestrator/verification.md` without duplicating it.
- [ ] Document that `framework-verify` rows reference a script in the `framework:verify` chain in `package.json`.

### Workstream E — Examples And Sibling Mapping

- [ ] Add a worked example for **data-shape mismatch** using composition-map → component-coverage (covers the section-shape-alignment failure class).
- [ ] Add a worked example for **canonical-source split** using IA/navigation → composition-map → render (covers the canonical-geo-source failure class).
- [ ] Add a worked example for **rendered-output omission** using composition-map → render-coverage (covers the render-image-coverage and section-markdown-piping failure classes).
- [ ] Each example must name the exact `produced_by`, `consumed_by`, `enforced_by`, and `evidence` values that will appear in the backfilled blueprint.
- [ ] Update the sibling retirement matrix during synthesis after both consultant positions and rebuttal addendums exist.

### Workstream F — Current-Surface Backfill

- [ ] Add `## Phase Contracts` skeleton to `.claude/workspaces/global/blueprints/_template.md` with all three sub-tables and inline guidance.
- [ ] Backfill `.claude/workspaces/website/blueprints/technical-seo-fix.md`.
- [ ] Backfill `.claude/workspaces/website/blueprints/national-brand-website.md`.
- [ ] Backfill `.claude/workspaces/website/blueprints/local-business-website.md`.
- [ ] Backfill `.claude/workspaces/website/blueprints/ecommerce-website.md`.
- [ ] Backfill `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`.
- [ ] Backfill `.claude/workspaces/seo/blueprints/technical-seo-audit.md`.
- [ ] Backfill `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`.
- [ ] Backfill `.claude/workspaces/seo/blueprints/satellite-network.md`, including evidence rows that reach into `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`, `runbook.md`, `phase-input-map.json`, and `schemas/*.schema.json` where those files define data later phases consume.
- [ ] Backfill `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`, including evidence rows that reach into `.claude/workspaces/pitch/blueprints/client-pitch-presentation-config.json` and `.claude/workspaces/pitch/schemas/*`.
- [ ] For every blocking row created during backfill: if the named `evidence` path does not yet exist (because a sibling runtime issue must create it), do not mark the row blocking — mark it advisory with `reason_blocking_not_owned: "owner created by issue <slug>"`, keep the sibling open, and record the row's pending promotion in the sibling-retirement matrix.

### Workstream G — Verification

- [ ] Run `bun run contracts:verify` and confirm the new lane fails on the seeded broken fixtures and passes on the backfilled real blueprints.
- [ ] Run `bun run skills:scan` to confirm no regression in skill-shape findings.
- [ ] Run `bun run hooks:typecheck` since `contracts-verify.ts` is TypeScript.
- [ ] Run `bun run framework:verify` end-to-end as the merge gate.
- [ ] Confirm the new scanner reads only `.claude/workspaces/*/manifest.yaml`, `.claude/workspaces/*/blueprints/*.md`, and declared evidence paths; no `.spec/`, no `issues/`.
- [ ] Confirm every blueprint enumerated in Workstream F appears in the scanner's parsed-blueprint list.
- [ ] Produce the sibling-retirement matrix and attach it to the merge readiness artifacts.

## Rebuttal Addendum

Codex and I converge on the core mechanism: local declarations in blueprint markdown, an extension of `.claude/workflow/scripts/contracts-verify.ts` rather than a new `package.json` script, a fixed `enforced_by` enum that routes to existing layers (`.claude/workflow/orchestrator/verification.md`), runtime checks staying in their current owners, and a full all-surfaces backfill that explicitly includes the `seo/satellite-network` and `pitch` workspace-runtime surfaces. The mechanism debate is essentially closed.

The real fork Codex opens is **sibling absorption**. Codex now recommends folding every current sibling issue folder into this umbrella as a named workstream and deleting the folders once their behavior is migrated. I disagree on shape, not on diagnosis. Three secondary forks — single-table-with-`status` vs three sub-tables, the strictness of the `evidence` field, and the handling of `P-draft-decouple-verify-issues` — sit beneath the absorption question.

### 1. Sibling absorption — reject as proposed

Codex's argument is that the sibling folders are "one repeated framework failure showing up in different clothes," and that one umbrella issue mapping the workspace → blueprint → phase hierarchy is the cleanest operator mental model (`.claude/docs/framework-overview.md`). The diagnosis is right. The prescription collapses too much.

- The `issues/` lifecycle is itself a framework artifact. Each folder carries its own `P-draft -> P-synth -> I-draft -> I-synth -> I-ready -> C-ready -> D-merge` prefix arc, its own consult-issue / implement-issue / check-issue / merge-issue passes, and its own operator approval point. Folding ten or more folders into one umbrella collapses ten independent approval lifecycles into one synthesis pass and one merge gate. That arc is the operator's primary scope-control lever; absorption removes it.
- The kept siblings have unrelated runtime targets: `P-draft-section-markdown-piping` touches Astro generation and a leak gate; `P-draft-nav-rendering-layer` is typed header rendering inside the website runtime; `P-draft-parallel-execution-mandate` hardens `.claude/hooks/validation/validate-parallel-execution.ts`; `P-draft-orchestrator-resume-contract` is workspace runtime state. These share only the coverage-row routing label. Bundling their runtime implementations into one merge PR multiplies blast radius without reducing total work.
- Codex's own framing concedes the row "is not the fix itself" — it is the routing label that points at the runtime owner the sibling produces. If the row is just the label, the actual fix still has to land as code inside each sibling area. Authoring the label here while the runtime fix lives elsewhere is exactly the keep-most-siblings shape I proposed.
- Codex's fallback for siblings whose runtime owner does not yet exist is to mark the row advisory/not-yet-guaranteed and absorb the sibling anyway. That is functionally the same as keeping the sibling open but worse: the sibling's lifecycle prefix, intent block, and acceptance criteria get buried inside a single umbrella workstream list and lose independent visibility in `git ls-files -- issues`.

What I do agree to fold or defer (unchanged from my initial position):

- **Defer** the three coverage-allocation siblings — `P-draft-meta-verification-coverage`, `P-draft-render-image-coverage`, `P-draft-mockup-content-coverage`. These are largely verifier-owner placement decisions and the umbrella may genuinely absorb them when synthesis decides where the verifier lives.
- **Keep and unblock** `P-draft-decouple-verify-issues`. Codex's umbrella places it as the "framework verification provenance" workstream. That makes one sibling wait on the entire all-surfaces buildout to fix a `framework:verify` data-provenance defect that already breaks main verification. Unblock-now is strictly safer and Codex's `framework:verify` lane depends on it landing first.
- **Keep** the runtime siblings (`section-shape-alignment`, `section-markdown-piping`, `canonical-geo-source`, `image-prop-wiring`, `nav-rendering-layer`, `parallel-execution-mandate`, `handoff-constraint-propagation`, `orchestrator-resume-contract`, `canonical-business-sections`, `design-system-motion`). The umbrella's contract rows point at the runtime owner each sibling produces; the sibling lifecycle remains the canonical source of truth for that runtime work.

Codex's guardrail — "every absorbed issue must become a named implementation workstream with its original outcome preserved" — softens the absorption but does not restore the per-sibling lifecycle. A workstream inside one umbrella `implementation/plan.md` does not get its own draft/synth/ready/merge arc.

### 2. Three sub-tables vs one table with `status` — favor three sub-tables

Codex proposes a single table with a `status` column (`blocking | advisory`). I proposed three sub-tables (`### Blocking`, `### Advisory`, `### No Blocking Cross-Phase Contract`).

- **Visual separation prevents the advisory escape hatch.** The framework's recurring failure mode is prompt-facing obligations dressed as runtime guarantees (`.claude/docs/validation.md`). A `status: advisory` row sitting beside `status: blocking` rows in the same table looks identical at a glance. A separate `### Advisory` sub-heading makes the distinction unmissable in rendered markdown and in verifier error messages.
- **The third sub-table classifies manual/system/prep phases without per-row scaffolding.** Many blueprint phases (`project-init`, `info-gathering`, `deployment`) genuinely have no blocking cross-phase contract. Codex's single-table model offers no place for those phases to be classified, which forces either silent verifier gaps or empty placeholder rows. A bullet list under `### No Blocking Cross-Phase Contract` is the lightest classification that still satisfies the "every phase is classified" verifier rule.

Either shape can ship; the three-sub-table form is the stronger default.

### 3. `evidence` field strictness — favor strict

Codex's checklist says "Validate path-backed enforcement owners where practical." My field shape makes `evidence` a hard requirement: a repo-relative path that must resolve on disk when `enforced_by` is path-backed (`hook`, `skill-gate-script`, `test-verify`, `framework-verify`), and `null` only when `enforced_by` is centrally owned (`handoff-schema`, `deterministic-deliverable-verification`).

The "where practical" softening reproduces exactly the failure pattern the seed report names: prose obligations without first-class enforcement. The host codebase already validates path-backed references strictly — `.claude/hooks/validation/validate-handoff-schema.ts` enforces path-backed input existence, and `.claude/hooks/scripts/scan-skill-shape.ts` enforces subroutine file existence (`.claude/workflow/skill-shape-contract.md`). Strict on-disk path resolution is the host-codebase norm, not an abstract ideal.

### 4. Naming — cosmetic; converge on one

Codex uses `## Contract Coverage` as the section heading. I use `## Phase Contracts`. The framework term `phase-boundary contract coverage` is what we both add to `.claude/docs/concepts.md`. The section heading inside the blueprint should match the framework term for discoverability — synthesis should pick one and use it consistently across the global template, the verifier error messages, and the docs.

### 5. Block-mode vs staged enablement — alignment

Codex does not explicitly address whether `contracts:verify` lands in block mode or warn-only. My position is block mode in the same PR as the backfill. The smaller the warn-staged window, the less drift accumulates. Codex's "one ordered implementation plan with independent workstreams, shared verification commands" reads as compatible with single-PR block-mode landing once synthesis interprets "one ordered plan" as "one merged PR."

### 6. Net synthesis input

Lock these as agreed:

- Local declarations in blueprint markdown — not a central registry, not skill frontmatter.
- Extend `.claude/workflow/scripts/contracts-verify.ts`; no new `package.json` script.
- Fixed `enforced_by` enum: `handoff-schema`, `hook`, `deterministic-deliverable-verification`, `skill-gate-script`, `test-verify`, `framework-verify`.
- Runtime checks stay in their existing owners; the verifier checks declaration shape and on-disk owner existence only.
- Full all-surfaces backfill across `website`, `landing-pages`, `seo`, `pitch`, and the `global` template, including `seo/satellite-network` and `pitch` workspace-runtime surfaces.
- Three worked examples: data-shape mismatch, canonical-source split, rendered-output omission.
- The scanner reads only `.claude/workspaces/*/manifest.yaml`, `.claude/workspaces/*/blueprints/*.md`, and declared evidence paths — no `.spec/`, no `issues/`.

Decide at synthesis:

- **Sibling absorption shape.** My position: defer three, keep-and-unblock one, keep ten. Codex's position: absorb-as-workstreams across the board.
- **Table structure.** Three sub-tables vs one table with `status`. Recommend three sub-tables unless synthesis sees a maintenance cost I am not weighting.
- **Section heading.** `## Phase Contracts` vs `## Contract Coverage`. Recommend whichever matches the canonical framework term chosen for `.claude/docs/concepts.md`.

## Second Rebuttal Addendum

This is an operator-invoked deeper-debate round responding to Codex's `## Rebuttal Addendum` in `planning/codex.md`. Codex's rebuttal accepts the central mechanism and pushes on four shape decisions: row semantics, `blocks_at` width, central-owner evidence resolution, and sibling absorption. Three of those four I concede with sharper shape. The fourth — sibling absorption — I reject again on stronger ground: the seed report itself draws the boundary Codex is trying to dissolve.

### 1. Broader row semantics — concede with explicit shape

Codex is right that `produced_by`/`consumed_by` as exact phase names alone is too narrow when the promise is carried by a concrete file. The `seo/satellite-network` workspace surfaces my own Risk #4 already names — `phase-input-map.json`, schemas under `schemas/`, scripts under `scripts/` — carry phase-spanning data without the producer-consumer being adjacent phases. My initial row shape left no field to record that.

Sharpen the shape:

```yaml
id:                "<blueprint-name>.<short-slug>"
produced_by:       "<phase-name-from-phases-array>"
consumed_by:       "<phase-name-from-phases-array>"
source_artifact:   "<repo-relative path>" | null   # required when the promise is carried by a concrete file (schema, config, runbook, script); null when the promise is purely phase-to-phase
consumer_artifact: "<repo-relative path>" | null   # paired with source_artifact
enforced_by:       <enum>
blocks_at:         <typed block target, see #2>
failure_code:      "<UPPER_SNAKE_CODE>"
evidence:          "<repo-relative path>"          # always a path, see #3
```

The two phase fields stay required for blueprint-internal cross-link; the verifier still confirms both phases appear in the same blueprint's frontmatter `phases:` array. The artifact fields are required when the promise is carried by a concrete file (e.g., a schema that crosses multiple phases) and null when the promise is purely phase-to-phase. This satisfies Codex's "schema-to-script, config-to-render, runbook-to-orchestrator, or handoff-field-to-hook" case without losing the blueprint phase cross-link (`.claude/workflow/orchestrator/handoff-schema.md`).

### 2. Broader `blocks_at` — concede with type discriminator

Codex is right that constraining `blocks_at` to phase names hides the actual blocking surface. The framework's real blockers fire at distinct lifecycle points: hooks before spawn (`.claude/hooks/validation/validate-handoff-schema.ts`), deterministic verification after skill completion (`.claude/workflow/orchestrator/verification.md`), `test-verify` subroutines inside explicit verification phases (`.claude/skills/test-verify/SKILL.md`), checkpoints between phases, and skill-specific gate scripts inside skill bodies.

Replace the single-string `blocks_at` with a typed object:

```yaml
blocks_at:
  kind:    one of:
             - phase
             - checkpoint
             - hook
             - verification-phase
             - skill-gate-script
             - framework-verify-script
  target:  "<phase-name | checkpoint-name | hook-path | verification-phase-name | script-path>"
```

The verifier enforces that `kind` matches `enforced_by`:

- `enforced_by: handoff-schema` → `kind: hook`, `target: .claude/hooks/validation/validate-handoff-schema.ts`.
- `enforced_by: hook` → `kind: hook`, target is the hook path.
- `enforced_by: deterministic-deliverable-verification` → `kind: phase`, target is the phase whose deliverable verification fires (`.claude/workflow/orchestrator/verification.md`).
- `enforced_by: test-verify` → `kind: verification-phase`, target is the explicit `test-verify` phase name in the blueprint.
- `enforced_by: skill-gate-script` → `kind: skill-gate-script`, target is the script path.
- `enforced_by: framework-verify` → `kind: framework-verify-script`, target is the script path in the `framework:verify` chain in `package.json`.

This answers the maintainer's "where does this fail?" question without reading the verifier source.

### 3. Canonical owner path resolution — concede; drop `evidence: null`

Codex's strongest tactical point: `evidence: null` is maintainer hostility. The maintainer asks "what enforces this?" and the answer should never be "magic enum." The host codebase has live enforcer paths for both centrally-owned categories: `.claude/hooks/validation/validate-handoff-schema.ts` for `handoff-schema`, and `.claude/workflow/orchestrator/verification.md` for `deterministic-deliverable-verification`.

Drop the `null` allowance. `evidence` is always a repo-relative path that resolves on disk. For centrally-owned enums, `contracts-verify.ts` carries an enum → canonical-path map and requires every row of that enum to name the canonical path verbatim. The verifier's map is the single source of truth; an author who writes a non-canonical path gets a fail. This kills the magic-enum maintainer-hostility without forcing each row to invent the path manually (`.claude/docs/validation.md`).

### 4. Sibling absorption — reject again, on stronger ground

Codex's rebuttal frames sibling absorption as the natural reading of the operator's all-case constraint: "If a sibling represents a concrete runtime owner this umbrella needs, the implementation plan should absorb that behavior as a named workstream, implement the smallest real owner that makes the contract true, and only then retire the sibling folder."

The seed report explicitly forbids this reading. Under `## Constraints And Exclusions` in `issues/P-draft-phase-contract-coverage.md` (line 122 of the imported seed):

> "Do not collapse all existing issue folders into this issue. This issue names the shared execution-pattern failure."

That is a direct operator exclusion, written into the seed report before any consultant pass. The operator drew the boundary: this umbrella names the shared pattern; the siblings carry their own runtime work. Codex's absorb-all reading inverts that exclusion.

The "cover all cases" constraint is not about implementing every runtime owner in one PR. It is about every blueprint phase boundary being **classified** (blocking / advisory / no-blocking) in the new `## Phase Contracts` section. That is exactly what my Workstream F backfill produces. The blocking rows whose runtime owners do not yet exist get classified `advisory` per Workstream F's last bullet, with `reason_blocking_not_owned: "owner created by issue <slug>"`. That annotation keeps the sibling visible and gives its runtime work a sharp acceptance criterion: land the owner, then promote the row from advisory to blocking.

Codex's own rebuttal concedes this fallback exists for "siblings whose runtime owner does not yet exist." That is not a corner case — it is the majority of the kept siblings. If the umbrella implements the routing label for every phase boundary and the siblings implement the runtime owners on their own lifecycles, no behavior is lost. What is gained: ten independent `P-draft -> ... -> D-merge` arcs, ten separate operator approval points, and per-sibling intent blocks that survive unbundled in `git ls-files -- issues`.

The cleanest restating of the disagreement: Codex reads the operator constraint as "do not leave any current contract unclassified" (which I agree with) and as "do not leave any sibling unabsorbed" (which the seed report explicitly excludes at line 122). My position satisfies the first reading via Workstream F backfill while honoring the second-reading exclusion via keep-most-siblings with written promotion criteria.

### 5. Codex's synthesis merge proposal — accept with sibling carve-out

Codex closes its rebuttal with a merge proposal:

> "use Claude's `## Phase Contracts` section and three-part visual structure; keep Codex's broader row semantics with source/consumer artifact fields plus phase fields; require every blocking row to resolve to a concrete owner path either directly or through a verifier-owned enum map; backfill every current blueprint and special workspace surface; and absorb sibling issues as implementation workstreams unless the synthesized plan explicitly classifies a behavior as advisory/not-yet-guaranteed."

Accept all of it except the final clause. Replace with:

> "use Claude's `## Phase Contracts` section and three-part visual structure; keep Codex's broader row semantics with `source_artifact` / `consumer_artifact` paired alongside `produced_by` / `consumed_by` phase fields; replace `evidence: null` with a verifier-owned enum → canonical-path map so every blocking row resolves to a concrete owner path; replace single-string `blocks_at` with a typed `{kind, target}` object that the verifier checks against `enforced_by`; backfill every current blueprint and special workspace surface; classify each kept sibling's pending runtime work as advisory with `reason_blocking_not_owned: 'owner created by issue <slug>'` and a written promotion criterion; defer the three coverage-allocation siblings and keep-and-unblock `P-draft-decouple-verify-issues`."

This honors the seed-report exclusion, locks the row shape against the four concerns Codex raised, and addresses Codex's fake-"covered"-state risk by demanding the advisory row carry an explicit promotion criterion tied to a sibling issue slug.

### 6. Net synthesis input — updated

Lock these as agreed across both rebuttal rounds:

- Local declarations in blueprint markdown.
- Extend `.claude/workflow/scripts/contracts-verify.ts`; no new `package.json` script.
- Section heading and three-part visual structure: `## Phase Contracts` with `### Blocking` / `### Advisory` / `### No Blocking Cross-Phase Contract`.
- Row shape: `id`, `produced_by`, `consumed_by`, optional `source_artifact`, optional `consumer_artifact`, `enforced_by`, typed `blocks_at`, `failure_code`, `evidence` (always a path).
- Fixed `enforced_by` enum: `handoff-schema`, `hook`, `deterministic-deliverable-verification`, `skill-gate-script`, `test-verify`, `framework-verify`.
- Verifier-owned enum → canonical-path map for centrally-owned enforcers; `evidence: null` is gone.
- Typed `blocks_at = { kind, target }` with `kind` cross-checked against `enforced_by`.
- Full all-surfaces backfill across `website`, `landing-pages`, `seo`, `pitch`, and the `global` template, including `seo/satellite-network` and `pitch` workspace-runtime surfaces.
- Three worked examples: data-shape mismatch, canonical-source split, rendered-output omission.
- The scanner reads only `.claude/workspaces/*/manifest.yaml`, `.claude/workspaces/*/blueprints/*.md`, and declared evidence paths — no `.spec/`, no `issues/`.
- Block-mode landing in the same PR as the backfill.

Decide at synthesis:

- **Sibling absorption shape.** Two rebuttal rounds and the seed-report constraint at line 122 favor keep-most-with-promotion-criteria; Codex's all-case reading favors absorb-most. Synthesis call, with the seed-report exclusion as the strongest single piece of evidence.

## Addendum Log

- 2026-05-22: Initial independent planning position. Grounded in `.claude/docs/reference-index.md`, `.claude/docs/validation.md`, `.claude/docs/llm-context.md`, `.claude/workflow/orchestrator/verification.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/workflow/scripts/contracts-verify.ts`, `.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/skills/test-verify/SKILL.md`, `.claude/workspaces/global/blueprints/_template.md`, `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/seo/blueprints/satellite-network.md`, `.claude/workspaces/seo/satellite-network/schemas/`, `.claude/workspaces/seo/satellite-network/scripts/`, and `package.json`.
- 2026-05-22: Wrote Claude rebuttal addendum against Codex's independent planning position. Grounded in `.claude/docs/framework-overview.md`, `.claude/docs/validation.md`, `.claude/workflow/orchestrator/verification.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/validation/validate-parallel-execution.ts`, and `.claude/hooks/scripts/scan-skill-shape.ts`.
- 2026-05-22: Operator-invoked deeper-debate round. Wrote Claude second rebuttal addendum responding to Codex's `## Rebuttal Addendum`. Conceded broader row semantics, typed `blocks_at`, and dropping `evidence: null`. Re-rejected sibling absorption on the explicit seed-report exclusion at `issues/P-draft-phase-contract-coverage.md` line 122. Grounded in `.claude/docs/validation.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/verification.md`, `.claude/skills/test-verify/SKILL.md`, and `.claude/hooks/validation/validate-handoff-schema.ts`.
