# Planning Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `03-machinery-build`
Issue root: `issues/open/strategy-7r-audit/03-machinery-build/08s-workspace-and-blueprint/`

## User Intent Snapshot

Create the `strategy` workspace and author the `7r-audit` blueprint that runs the R0→R7 journey and produces the 7R audit deliverable.

- **Requested change:** Add `.claude/workspaces/strategy/` (manifest + blueprints) and author `blueprints/7r-audit.md` — a framework-faithful blueprint whose phases re-express the R0→R7 journey canon (03p) with canonical checkpoints, verify phases after lossy stages, a complete `## Phase Contracts` section, and a skill-gap analysis that defines the contract the next leaf (09s) builds.
- **Outcome sought:** A valid workspace that `framework:verify` accepts and that the orchestrator can activate and walk; the blueprint documents the 7R-audit deliverable path and hands 09s the shared-promotion requirement.
- **Why this matters now:** The operator chose "full machinery": the strategy layer needs a runnable blueprint, not just knowledge. This leaf is the spine the skills (09s) and the reference audit (10s) build against.
- **Constraints and exclusions:** Author the workspace + blueprint shell only; the skills themselves are 09s. No skill internals here beyond the skill-gap analysis. Do not re-extract methodology.
- **Decision trigger:** Complete when the workspace + blueprint pass `framework:verify` and the blueprint's skill-gap analysis names the skills 09s will build.

## Observed Symptom

There is no `strategy` workspace and no 7R blueprint. The R0→R7 journey exists (after 03p) only as canon knowledge; nothing runs it. The framework discovers workspaces purely by filesystem (`manifest.yaml` + `blueprints/<one>.md`), so the home must be authored.

## Expected Behavior

`.claude/workspaces/strategy/` exists with a valid `manifest.yaml` and a `7r-audit.md` blueprint whose phases mirror the journey canon one phase per canon deliverable, with checkpoints at the five canonical positions, `test-verify` phases after the two lossy stages, a complete `## Phase Contracts` section (Blocking/Advisory/No-Blocking), a `## User Checkpoints` enumeration that preserves the ◆-commitment / ▣-commercial-close distinction, and a `## Skill Gap Analysis` naming the skills to build. The blueprint documents the deliverable path and records 09s's shared-promotion ownership requirement.

## Scope Of The Leaf

Workspace shell + blueprint authoring (sequential; runs after the 02-knowledge-integration barrier). Skills are 09s.

Named-surface inventory:
- `.claude/workspaces/strategy/manifest.yaml` — `name: strategy`, `scope: named`, `default_artifact_root: strategy/`, `default_planning_root: .spec/workspaces/strategy/`, optional `description`.
- `.claude/workspaces/strategy/blueprints/7r-audit.md` — the blueprint:
  - frontmatter: `name: 7r-audit`, `version`, `type: blueprint`, `workspace_package: strategy`, `workspace_scope: named`, `artifact_root: strategy/`, `planning_root: .spec/workspaces/strategy/`, `phases: [...]` (canon R0→R7 + report-build + verify + review + promote).
  - body: `## Workflow`, `## Phase Intent`, `## Handoffs`, `## Constraints`, `## Phase Contracts` (Blocking with `PCC-7RA-NNN` codes + always-present empty Advisory + No-Blocking), `## User Checkpoints`, `## Skill Gap Analysis`.
- `.gitignore` exception design for the shared-deliverable path (narrow, single reference slug; edit lands in 10s).

## Non-Goals

- Authoring the skills/subroutines (09s) — only the skill-gap analysis names them.
- Authoring the reference audit deliverable (10s).
- Re-extracting journey canon (03p owns it; this leaf re-expresses it as a blueprint).
- Building hooks beyond what the blueprint's Phase Contracts reference (the framework's existing `validate-handoff-schema` hook is reused, not rebuilt).
- Collapsing canon deliverables into grouped producer phases (rejected — see Decision).

## Deliverables

- `.claude/workspaces/strategy/manifest.yaml` (valid 4-field named-workspace manifest).
- `.claude/workspaces/strategy/blueprints/7r-audit.md` (valid blueprint: canon-faithful phase list, five checkpoints, complete Phase Contracts).
- A `## Skill Gap Analysis` table naming each phase's skill, its status (exists/build), confidence, required inputs, and gap type — the contract 09s implements, including the `ownership: shared` requirement on the promoting subroutine.

## Inputs Reviewed

- Parent seed `issues/open/7r-framework.md` (full series context).
- 03p landed library pack — the blueprint's structural and content source: `.claude/skills/_shared/libraries/7r-journey-canon.md` (the spine), plus `7r-methodology.md`, `r0-intel-method/INDEX.md`, `r1-r7-execution-method.md`, `report-build-method.md`, `report-structure.md` (per-stage method detail the Phase Intent consumes).
- Framework blueprint grounding: `.claude/workspaces/seo/blueprints/technical-seo-audit.md` + `backlink-portfolio-audit.md` (closest analogs), `.claude/schemas/blueprint.schema.yaml`, `.claude/workflow/phase-decomposition-rules.md`, `.claude/workflow/orchestrator/{blueprint-call,interaction-checkpoints,verification}.md`.
- Workspace grounding: all `.claude/workspaces/*/manifest.yaml`; `.claude/skills/admin-activate-workspace/`, `admin-select-blueprint/`; `.claude/hooks/infrastructure/blueprint-resolution.ts`, `shared-promotion.ts`, `phase-contracts-coverage.ts`; `.claude/workflow/scripts/contracts-verify.ts`; `.gitignore`.

## Findings

- **Workspace registration is filesystem-only.** A `manifest.yaml` plus one non-`_` blueprint is the whole registration; there is no registry to update (`.claude/workflow/scripts/contracts-verify.ts` discovers `.claude/workspaces/*/blueprints/*.md`). Named blueprint resolution requires the blueprint frontmatter package to match the manifest `name` and named workspaces to use `<workspace>/` as `artifact_root` (`.claude/hooks/infrastructure/blueprint-resolution.ts`).
- **Manifest required fields:** `name`, `scope`, `default_planning_root` (`default_artifact_root` may be null/absent). Named pattern: `default_artifact_root: <name>/`, `default_planning_root: .spec/workspaces/<name>/`.
- **Blueprint required frontmatter:** `name`, `version`, `type: blueprint`, `phases`. Body must carry `## Phase Contracts` with three tables (Blocking + always-present empty Advisory + No-Blocking) (`.claude/schemas/blueprint.schema.yaml`).
- **Phase Contracts are verification-grade, not prose.** The verifier parses ten-column Blocking rows, requires every phase classified **exactly once** across Blocking/Advisory/No-Blocking, validates `enforced_by` / `blocks_at_kind` values, checks `evidence` resolves on disk, and fails duplicate `failure_code` across all blueprints in the repo (`.claude/workflow/scripts/contracts-verify.ts`, `.claude/hooks/infrastructure/phase-contracts-coverage.ts`). A linear one-handoff-row-per-transition chain classifies every phase under Blocking; the implementer must **not** also list those phases in No-Blocking/Advisory rows or coverage flags `overclassified-phase`. Use the `7RA` abbreviation to avoid collision with `SEOA`/`BPA`.
- **Checkpoint mechanics — verification before approval is a hard rule.** A `checkpoint: true` phase fires the `checkpoint_gate` after that phase completes and blocks the next phase until the operator approves. So a verify phase placed *after* a gated producer cannot run until the operator has already approved unverified output. For a lossy stage that must be reviewed verified, the checkpoint belongs on the verifier (`producer checkpoint:false → verify checkpoint:true`) or on a `manual` review phase after the verifier (`.claude/workflow/orchestrator/verification.md`, `interaction-checkpoints.md`).
- **R0 autonomy.** After the client brief is taken, R0 runs without operator touchpoints; the first operator checkpoint is the resonance substrate (`.claude/skills/_shared/libraries/7r-journey-canon.md`). The SEO analogs' preflight-checkpoint idiom must **not** be copied — R0 phases are `checkpoint: false`.
- **Five canonical checkpoints**, not two: four commitment gates ◆ (R0 resonance substrate, R1 reach, R4 worldview/identity, R7 reality/category) plus one commercial-close gate ▣ (report-build). `## User Checkpoints` prose must preserve the ◆/▣ distinction (`.claude/skills/_shared/libraries/7r-journey-canon.md`).
- **Decomposition rules govern splitting, not merging.** SPLIT/NO-SPLIT decide whether one deliverable becomes several phases; they do not license merging several distinct-deliverable canon stages into one phase (`.claude/workflow/phase-decomposition-rules.md`). Verify-phase insertion applies where a stage reshapes source into structured data (R0 substrate) or renders expensive-to-debug output (report-build) — the two genuinely lossy transforms.
- **Promotion is skill/subroutine-owned, not frontmatter-declared.** The engine resolves promotion from a subroutine's `outputs_written[].ownership: shared` (or a skill's `output_scope: shared`), deriving `.spec/workspaces/strategy/deliverables/<category>/<name>/` → `.spec/shared/deliverables/<category>/<name>/` (`.claude/hooks/infrastructure/shared-promotion.ts`). The blueprint can only document the path and hand 09s the ownership requirement.
- **Shared-deliverable tracking.** `.spec/shared/*` is gitignored in the framework repo (only `deploy-accounts.yaml` is re-included). Committing the single reference audit needs a narrow `!` exception scoped to the reference client slug, mirroring `!.spec/shared/infrastructure/deploy-accounts.yaml` — not a blanket `!.spec/shared/deliverables/audit/`.
- **Vocabulary collision: canon "scope lens" ≠ schema `scope:` field.** The canon's four scope lenses (relatability, resonance, relationship, reliance) are methodology lenses, not tooling labels. The schema's `scope:` exists to disambiguate repeated use of one skill (`.claude/schemas/blueprint.schema.yaml`). Because every R-phase shares `test-audit-7r`, each phase needs a distinct `scope:` = its R-phase identity (`r0-substrate`, `r1-reach`, …) — including the two verify phases (`substrate-coverage`, `report-coverage`), which must not both read `verify`.
- **Skill family.** There is no `intel`/`strategy` prefix. The deliverable is a "7R audit", matching the SEO `test-audit-*` analogs; the gap analysis biases to one primary `test-audit-7r` skill with rich subroutines, adding a second skill only if a phase yields an independently-requestable artifact that passes the meta gates (direct ask, single outcome, single reason to change) (`.claude/skills/_principles/principles-meta.md`).

## Judge Synthesis

Both consultants endorse the brief's direction and converge almost completely after two rebuttal rounds. Authorship aside, the merged position is the union of corrections both sides grounded in live framework contracts.

**Settled by convergence (no daylight between the consultants):**

1. Workspace shell = 4-field named manifest + one blueprint; filesystem registration, no registry edit.
2. **Preserve every canon deliverable as its own phase** — no collapse. Claude initially proposed a 15-phase collapse, then withdrew it; Codex held the line. Claude's round-2 close is the deciding reasoning: collapsing two canon deliverables into one phase moves a real output handoff out of an enforced Blocking row into unverified `## Phase Intent` prose, because `contracts-verify` and `phase-contracts-coverage` only see phase-to-phase transitions. Collapse-with-documentation is therefore **rejected**: the docs are not verified. Elegance comes from clean scopes, handoffs, and contracts — not fewer phases.
3. **Five canonical checkpoints**, ◆/▣ distinction preserved in `## User Checkpoints` prose.
4. **R0 autonomy** — R0 phases `checkpoint: false`; do not copy the SEO preflight-checkpoint idiom.
5. **Verification before approval is a hard ordering rule.** Claude's original table inverted the substrate gate (`r0-substrate checkpoint:true → verify`); both sides now agree the gate belongs on the verifier or a manual review phase after it.
6. **Verification-grade Phase Contracts** — full ten-column Blocking rows, canonical `handoff-schema` evidence, globally-unique `PCC-7RA-NNN`, every phase classified exactly once (linear chain → all Blocking; no double-listing).
7. **One primary `test-audit-7r` skill** + rich subroutines; second skill only on a meta-gate-passing independently-requestable artifact. No new prefix.
8. **Skill-owned promotion** — blueprint documents the canonical deliverable path; gap analysis hands 09s the `ownership: shared` requirement.
9. **Broader library-pack grounding** for `## Phase Intent` and `## Skill Gap Analysis`.
10. **Narrow gitignore exception** designed here, edited in 10s.
11. **Two `test-verify` phases** — substrate and report-build, the only genuinely lossy transforms.

**Residual judgments resolved by the judge (no user fork):**

- *Phase count.* Claude framed it as "~19–20 phases, two verify"; Codex warned against any round-number mandate and asked for a mechanically-derived list ("17 canon-producing phases plus justified machinery phases"). These are the same answer stated two ways. The brief adopts Codex's derivation rule (the count is a *consequence* of the canon spine plus justified machinery) and records Claude's resulting enumeration as the expected, non-binding shape — which lands at 21 phases.
- *Where the gates physically sit.* For the two lossy stages the gate sits on the verify/review phase (verify-then-approve); for the three commitment gates with no intervening verify phase (R1, R4, R7), the gate sits on the canon producer phase directly — there is no verifier to invert against. `## User Checkpoints` prose still names each gate by its canon semantic point (e.g. "R0 resonance substrate commitment") even when the `checkpoint:` flag lives on the adjacent verify phase, reconciling canon vocabulary with hook behavior.
- *Report-close shape.* Both consultants offer two valid tails. The brief adopts the backlink-analog shape — `report-build (false) → report-verify (false) → report-review manual (true ▣) → promote (false)` — because it is the more consistent existing-analog precedent and guarantees promotion fires only after the ▣ approval; the smaller `report-verify checkpoint:true → promote` tail is recorded as acceptable latitude.

No fork has non-obvious consequences that evidence cannot settle, and both consultants explicitly state no escalation is needed. The decision is final and awaits operator approval to begin implementation planning.

## Decision

Author the `strategy` workspace shell, then author `7r-audit.md` as a canon-faithful blueprint: one phase per canon deliverable, five canonical checkpoints with verification-before-approval, two verify phases (substrate, report), a manual commercial-close review, and a post-approval promote phase. Complete the three verifier-graded body sections (`## Phase Contracts`, `## User Checkpoints`, `## Skill Gap Analysis`). Document the deliverable path and the 09s `ownership: shared` requirement; design (do not edit) the narrow gitignore exception. Gate completion on `bun run framework:verify`.

**Canonical merged phase list** (expected shape — 21 phases, 5 checkpoints, 2 verify; the count is the consequence of the rules above, not a mandate). Every R-phase uses `skill: test-audit-7r` with a distinct R-identity `scope:`:

| # | phase | skill | checkpoint | scope | canon gate |
|---|---|---|---|---|---|
| 1 | `r0-intake-brief` | test-audit-7r | false | intake | — |
| 2 | `r0-harvest` | test-audit-7r | false | harvest | — |
| 3 | `r0-recon` | test-audit-7r | false | recon | — |
| 4 | `r0-sweep` | test-audit-7r | false | sweep | — |
| 5 | `r0-keywords` | test-audit-7r | false | keywords | — |
| 6 | `r0-substrate` | test-audit-7r | false | substrate | — (producer; lossy) |
| 7 | `r0-substrate-verify` | test-verify | **true** | substrate-coverage | ◆ R0 commitment (verify-then-approve) |
| 8 | `r1-reach` | test-audit-7r | **true** | reach | ◆ R1 |
| 9 | `r2-relevance-ia` | test-audit-7r | false | relevance | — |
| 10 | `r3-relatability` | test-audit-7r | false | relatability | — |
| 11 | `r4-resonance-manifesto` | test-audit-7r | false | manifesto | — |
| 12 | `r4-resonance-identity` | test-audit-7r | **true** | identity | ◆ R4 worldview |
| 13 | `r5-relationship-nurture` | test-audit-7r | false | nurture | — |
| 14 | `r5-relationship-crm` | test-audit-7r | false | crm | — |
| 15 | `r6-reliance` | test-audit-7r | false | reliance | — |
| 16 | `r7-reality-pr` | test-audit-7r | false | reality-pr | — |
| 17 | `r7-reality-audit` | test-audit-7r | **true** | reality-audit | ◆ R7 category |
| 18 | `report-build` | test-audit-7r | false | report | — (fan-in synthesis) |
| 19 | `report-verify` | test-verify | false | report-coverage | — (lossy render) |
| 20 | `report-review` | manual (`actor: user`) | **true** | review | ▣ commercial close |
| 21 | `promote` | test-audit-7r | false | promote | — (post-approval shared promotion) |

## Dependencies

- Runs after the `02-knowledge-integration` barrier (the landed 03p library pack must exist).
- Feeds 09s (`strategy-skills`) the skill-gap contract, and 10s (`reference-audit`) the gitignore exception design and the reference deliverable path.

## Detailed Checklist

### Workstream A — Workspace shell
- [ ] Create `.claude/workspaces/strategy/manifest.yaml` with the four named-workspace fields (`name: strategy`, `scope: named`, `default_artifact_root: strategy/`, `default_planning_root: .spec/workspaces/strategy/`; optional `description`).
- [ ] Create `.claude/workspaces/strategy/blueprints/` directory.

### Workstream B — Blueprint frontmatter + phases
- [ ] Author frontmatter: `name: 7r-audit`, `version: "1.0.0"`, `type: blueprint`, `workspace_package: strategy`, `workspace_scope: named`, `artifact_root: strategy/`, `planning_root: .spec/workspaces/strategy/`, `phases: [...]` (frontmatter `name` must equal the manifest `name`).
- [ ] Author the canonical merged phase list above (21 phases) — one phase per canon deliverable, no collapse. Each `test-audit-7r` phase carries a distinct R-identity `scope:`; the two verify phases carry `substrate-coverage` / `report-coverage` (never both `verify`).
- [ ] Set `checkpoint: true` at exactly the five canonical gates: `r0-substrate-verify`, `r1-reach`, `r4-resonance-identity`, `r7-reality-audit`, `report-review`. All other phases `checkpoint: false`.
- [ ] Keep all R0 producer phases (`r0-intake-brief`…`r0-substrate`) `checkpoint: false` (R0-autonomy law).
- [ ] Place the R0 commitment gate on `r0-substrate-verify` (verify-then-approve), not on the `r0-substrate` producer.
- [ ] Mark `report-review` as `skill: manual`, `actor: user`.
- [ ] Insert the two `test-verify` phases (`r0-substrate-verify`, `report-verify`) only at the two lossy transforms.

### Workstream C — Blueprint body
- [ ] `## Workflow` ASCII flow showing the five gates, autonomous R0, and the `build → verify → review → promote` tail.
- [ ] `## Phase Intent` per phase: subroutines, write targets, the deliverable path `.spec/workspaces/strategy/deliverables/audit/7r-audit/<client-slug>/`, citing the relevant landed library-pack method docs per stage.
- [ ] `## Handoffs` per transition (one output handoff per canon deliverable — never folded into prose).
- [ ] `## Constraints` (R0-autonomy; canon phase order, no skipped/merged slots; reuse the existing handoff-schema hook).
- [ ] `## Phase Contracts`: full ten-column Blocking rows — one `handoff-schema` row per transition, `-`/`-` artifact pairs, `enforced_by: handoff-schema`, `blocks_at_kind: hook`, `blocks_at_target: validate-handoff-schema`, `evidence: .claude/hooks/validation/validate-handoff-schema.ts`, globally-unique `PCC-7RA-NNN`. Always-present empty `### Advisory` and `### No Blocking Cross-Phase Contract` tables. Do not list any phase in more than one table (a linear chain classifies all under Blocking).
- [ ] `## User Checkpoints`: enumerate all five `checkpoint: true` phases, naming each by its canon semantic gate and preserving the ◆-commitment / ▣-commercial-close distinction even where the flag sits on an adjacent verify/review phase.
- [ ] `## Skill Gap Analysis`: sufficiency table (Phase | Referenced Skill | Status exists/build | Confidence | Required Inputs | Gap Type) naming `test-audit-7r` (build), `test-verify` (exists), `manual`; record the `ownership: shared` requirement 09s must set on the promoting subroutine; propose a second `arch-*`/`write-*` skill only where the meta gates pass.

### Workstream D — Promotion + gitignore design
- [ ] Confirm the deliverable path derives correctly (category `audit`, name `7r-audit`) against `deriveSharedDeliverableRoots` in `.claude/hooks/infrastructure/shared-promotion.ts`.
- [ ] Record in the gap analysis that 09s sets `ownership: shared` on the promoting subroutine (blueprint cannot declare it).
- [ ] Design the narrow `.gitignore` `!` exception scoped to the single reference client slug under `.spec/shared/deliverables/audit/7r-audit/` (handed to 10s; not edited here).

### Workstream E — Verification
- [ ] `bun run framework:verify` accepts the workspace + blueprint (discovery finds it; `contracts:verify` passes Phase Contracts; coverage passes with no `unclassified-phase`/`overclassified-phase`).
- [ ] Manifest parses (name/scope/default_planning_root present).
- [ ] Blueprint frontmatter package matches the manifest name; `artifact_root` is `strategy/`.
- [ ] Five checkpoints present at the canonical positions; no duplicate `failure_code` across the repo; every `evidence` path resolves on disk.

## Acceptance Criteria

- `.claude/workspaces/strategy/` exists with a valid manifest and a `7r-audit.md` blueprint that `framework:verify` accepts (discovery + Phase Contracts coverage + contract validation all pass).
- The blueprint's phases re-express the journey canon one phase per canon deliverable (no collapse), with the five canonical checkpoints placed so verification precedes approval, and the two `test-verify` phases at the substrate and report-build transforms.
- R0 producer phases are `checkpoint: false` (R0-autonomy); the first gate is the verified substrate.
- `## Phase Contracts` (ten-column Blocking + empty Advisory + No-Blocking, every phase classified exactly once, `PCC-7RA-NNN` codes), `## User Checkpoints` (five gates, ◆/▣ distinction), and `## Skill Gap Analysis` are complete; the gap analysis names every skill 09s must build/reuse and records the `ownership: shared` requirement.
- The deliverable path, skill-owned promotion, and the narrow gitignore exception are designed (exception edit deferred to 10s).

## Constraints And Exclusions

- Author the workspace + blueprint shell only; skills are 09s (named, not built, here).
- Reuse the framework's existing handoff-schema hook; do not build new hooks.
- Do not re-extract methodology; re-express the 03p journey canon as a blueprint.
- Do not collapse or skip canon deliverables; one phase per canon row (collapse-with-documentation is rejected — intra-phase handoffs are unverified).
- Follow the framework blueprint/manifest conventions exactly (no invented sections).

## Done Means

The `strategy` workspace and `7r-audit` blueprint exist, pass `framework:verify`, place all five canonical checkpoints with verification before approval, and carry a skill-gap analysis that fully specifies the skills 09s will build and the promotion ownership it must set.

## Grounding Anchors

- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` and `backlink-portfolio-audit.md` (closest blueprint analogs)
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/workflow/phase-decomposition-rules.md`
- `.claude/workflow/orchestrator/blueprint-call.md`, `interaction-checkpoints.md`, `verification.md`
- `.claude/workspaces/seo/manifest.yaml` (manifest convention)
- `.claude/skills/admin-activate-workspace/`, `.claude/skills/admin-select-blueprint/`
- `.claude/hooks/infrastructure/blueprint-resolution.ts`, `shared-promotion.ts`, `phase-contracts-coverage.ts`
- `.claude/workflow/scripts/contracts-verify.ts`, `.gitignore` (promotion + tracking reality)
- `.claude/skills/_shared/libraries/7r-journey-canon.md` (the spine) plus `7r-methodology.md`, `r0-intel-method/INDEX.md`, `r1-r7-execution-method.md`, `report-build-method.md`, `report-structure.md` (per-stage content)
- `.claude/skills/_principles/principles-meta.md` (skill-vs-subroutine gates)
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **Skill prefix gap:** no `strategy`/`intel` prefix exists; the gap analysis maps skills to allowed prefixes (`test`/`arch`/`write`). Resolved: biased to `test-audit-7r` + reuse, justified per the meta gates.
- **Shared-deliverable tracking:** `.spec/shared/deliverables/` is gitignored in the framework repo; committing the reference deliverable needs a narrow `!` exception scoped to the single reference slug. Resolved: designed here, applied in 10s.
- **Workspace registration:** no registry — filesystem discovery only. Resolved: manifest + one blueprint suffice.
- **Canon "scope lens" vs schema `scope:`:** distinct concepts; the schema `scope:` is duplicate-skill disambiguation, set to R-phase identity for every repeated skill including the two verify phases. Resolved.
- **Promotion layer:** promotion is skill/subroutine-owned (`ownership: shared`), not blueprint-frontmatter-declared. Resolved: blueprint documents the path; 09s owns the declaration.
- **Checkpoint flag vs canon gate name:** the orchestrator enforces approval on a concrete blueprint phase, while the canon names the semantic approval point; for lossy stages the flag sits on the verify/review phase while `## User Checkpoints` prose keeps the canon name. Resolved.
- None other observed during the planning grounding pass.

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill chose "full machinery" + "decide skill family in 08s/09s". This leaf authors the workspace + blueprint and resolves the skill-family decision inside the gap analysis.
- Planning synthesis (Claude). Merged both independent positions and both rebuttal rounds into one decision brief. Settled by convergence: preserve every canon deliverable as its own phase (collapse-with-documentation rejected because intra-phase handoffs are unverified), five canonical checkpoints, R0 autonomy, verification-before-approval as a hard rule, ten-column verifier-graded Phase Contracts with exactly-once classification, one primary `test-audit-7r` skill, skill-owned promotion, broader library-pack grounding, narrow gitignore exception, two verify phases. Judge-resolved residuals (no user fork): phase count derived mechanically (expected 21-phase shape recorded as non-binding), gates physically placed on verify/review phases for the two lossy stages and on producer phases for R1/R4/R7, backlink-analog report-close tail adopted with the smaller verifier-close tail as latitude. Decision finalized; awaits operator approval to begin implementation planning.
