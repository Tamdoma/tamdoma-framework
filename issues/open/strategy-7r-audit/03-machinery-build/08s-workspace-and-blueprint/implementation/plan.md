# Implementation Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `03-machinery-build`
Issue root: `issues/open/strategy-7r-audit/03-machinery-build/08s-workspace-and-blueprint/`

## Inherited Intent Snapshot

Requested change: Author the `strategy` named workspace shell and the `7r-audit` blueprint that re-expresses the R0→R7 journey canon as a runnable phase list with five canonical checkpoints, two verify phases, verifier-graded Phase Contracts, and a skill-gap analysis that hands 09s its build contract.
Execution outcome sought: Two hand-authored artifacts (`manifest.yaml` + `7r-audit.md`) that `bun run framework:verify` accepts — discovery finds the workspace, Phase Contracts coverage is clean, no duplicate `failure_code`, every `evidence` path resolves.
Why this implementation matters now: This leaf is the spine 09s (skills) and 10s (reference audit) build against; the strategy layer needs a runnable blueprint, not just landed canon knowledge.
Constraints and exclusions: Author the workspace + blueprint shell only. No skills/subroutines (09s), no reference deliverable (10s), no `.gitignore` edit (designed here, applied in 10s), no methodology re-extraction, no new hooks. Do not collapse or skip canon deliverables.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Two hand-authored files copied in shape from the existing SEO analogs; no generator, no validation script, no clever blueprint. The existing verifier is the machinery this leaf needs.
Execution trigger: Operator approval of this synthesized implementation brief (`I-synth → I-ready`), after which `implement-issue` builds the two artifacts and drives them to a clean `framework:verify`.

## Implementation Scope

A **pure authoring leaf**: two files written by hand, no TypeScript, no hooks, no schema changes. The framework discovers the workspace by filesystem (`manifest.yaml` + one non-`_` blueprint) and validates it through existing machinery, so "implementation" here means producing two artifacts the existing verifier accepts.

In scope:

- `.claude/workspaces/strategy/manifest.yaml` — 4-field named-workspace manifest.
- `.claude/workspaces/strategy/blueprints/` directory.
- `.claude/workspaces/strategy/blueprints/7r-audit.md` — the blueprint: frontmatter + the 21-phase list + the verifier-graded body (`## Workflow`, `## Phase Intent`, `## Handoffs`, `## Constraints`, `## Phase Contracts`, `## User Checkpoints`, `## Skill Gap Analysis`).
- A designed-but-unapplied `.gitignore` `!` exception, recorded in the gap analysis / rollout notes for 10s to apply.

The execution risk is not file volume but **verifier-grade precision in three body sections**: the 21-phase frontmatter list, `## Phase Contracts` (20 Blocking rows, every phase classified exactly once), and the five checkpoint placements (verify-then-approve). The whole leaf is driven by `bun run framework:verify` as the acceptance oracle, run early and often.

## Non-Goals

- Authoring the skills/subroutines — that is 09s; this leaf only **names** them in `## Skill Gap Analysis`.
- Authoring the reference audit deliverable — that is 10s.
- Editing `.gitignore` — the narrow `!` exception is **designed** here and **applied** in 10s.
- Re-extracting journey canon — 03p owns it; this leaf re-expresses it as a blueprint.
- Building new hooks — reuse the existing `validate-handoff-schema` hook.
- Collapsing canon deliverables into grouped producer phases — rejected by the planning decision (intra-phase handoffs are invisible to the verifier).
- Declaring shared promotion in blueprint frontmatter — promotion is skill/subroutine-owned; the blueprint only documents the path and hands 09s the `ownership: shared` requirement.
- Declaring nonexistent `test-verify` subroutines (`substrate-coverage`/`report-coverage` as `handoff.subroutines`) — `scope:` disambiguates; verification intent lives in the body; real verifier subroutines, if ever added, are 09s's call.

## Deliverables

1. `.claude/workspaces/strategy/manifest.yaml` — `name: strategy`, `scope: named`, `default_artifact_root: strategy/`, `default_planning_root: .spec/workspaces/strategy/` (optional `description`).
2. `.claude/workspaces/strategy/blueprints/7r-audit.md` — valid blueprint: canon-faithful 21-phase list, five checkpoints placed verify-then-approve, two `test-verify` phases, complete `## Phase Contracts` (20 Blocking rows + empty Advisory + empty No-Blocking).
3. A `## Skill Gap Analysis` table inside the blueprint naming each phase's skill, status (exists/build), confidence, required inputs, and gap type — the contract 09s implements, including the `ownership: shared` requirement on the promoting subroutine **and** the name-level promotion-granularity note below.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The smallest acceptable implementation is a hand-authored manifest plus a hand-authored blueprint, copied in shape from the backlink-portfolio-audit analog and verified by `framework:verify`. No generator, no validation script, no clever blueprint.

## Risks

Ordered highest-consequence first. Risk 0 is the lifecycle/process guard both consultants converged on; Risks 1–6 are the verifier-precision risks.

0. **Do not execute against a pending scaffold (process guard).** Before this synthesis, `implementation/plan.md` was a placeholder reading "Pending planning approval" top to bottom. Running `implement-issue` against that scaffold would build from nothing. *Mitigation:* this synthesis pass rewrites the scaffold into the execution contract below; `implement-issue` runs only after operator approval (`I-synth → I-ready`). Authoring the brief is the synthesis pass's job, not a consultant's — that ownership distinction is now satisfied.

1. **Phase Contracts mis-coverage (highest execution risk).** Listing any phase in Advisory/No-Blocking on top of its Blocking classification trips `overclassified-phase`; omitting a transition row leaves an end phase `unclassified-phase`. *Mitigation:* generate the 20 Blocking rows directly from adjacent phase pairs (21 phases → 20 transitions) and keep the other two tables present but empty (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`). Smallest verification: `bun run framework:verify` reports zero coverage findings.

2. **Checkpoint inversion regression.** `checkpoint: true` fires *after* a phase and blocks the next, so the gate for a lossy stage must sit on the **verifier/reviewer**, not the producer. *Mitigation:* checkpoint on `r0-substrate-verify` (not `r0-substrate`) and on `report-review` (not `report-build`); the R1/R4/R7 gates sit on their producer phases because no verifier intervenes there (`.claude/workflow/orchestrator/verification.md`, `interaction-checkpoints.md`). Verification: exactly the five planning-named phases carry `checkpoint: true`.

3. **Promotion granularity mismatch (real finding, scoped-safe — carry into 09s).** `deriveSharedDeliverableRoots` slices only the first two segments after `deliverables/` (`const [category, name] = segments`) and flips the whole `.spec/workspaces/strategy/deliverables/audit/7r-audit/` tree to shared, writing `promoted-to.txt` at the **name** level; `promoteSharedDeliverableForHandoff` then short-circuits as `alreadyPromoted` once that name-level marker matches or the shared root exists (`.claude/hooks/infrastructure/shared-promotion.ts`). Consequence: infrastructure promotion fires **once per deliverable name** — a second client run never promotes. Correct and safe for the single reference client (10s), but `## Skill Gap Analysis` must state it plainly so 09s does not assume per-client promotion; any future per-client promotion needs a bespoke skill-owned `finalize/promote-deliverable` (the backlink skill's pattern), not the infrastructure path.

4. **Global `failure_code` collision.** `PCC-7RA-NNN` must be unique across every blueprint in the repo (`.claude/workflow/scripts/contracts-verify.ts` fails duplicate `failure_code`). *Mitigation:* the `7RA` abbreviation avoids the `SEOA`/`BPA` namespaces; grep `PCC-` before finalizing as a cheap smoke — **not** as a substitute for the full `framework:verify` gate.

5. **Scope-distinctness for same-skill phases.** Every R-phase shares `test-audit-7r`, so each needs a distinct R-identity `scope:`; the two verify phases carry `substrate-coverage` / `report-coverage`, never both `verify`. Whether distinctness is verifier-enforced or convention is unconfirmed; assign distinct scopes regardless and treat any verify finding as authority (`.claude/schemas/blueprint.schema.yaml`).

6. **Blueprint name vs workspace package (corrected wording).** The resolver requires `workspace_package === manifest.name` and, for a named workspace, `artifact_root === "<manifest.name>/"` — it does **not** check the blueprint frontmatter `name` for the package match (`.claude/hooks/infrastructure/blueprint-resolution.ts:189,194` confirmed). So the correct contract is: `manifest.name: strategy`, blueprint `frontmatter.name: 7r-audit`, `workspace_package: strategy`, `artifact_root: strategy/`. Do not write "blueprint name must equal manifest name."

## Ordered Execution Structure

Execute Workstreams A–E in dependency order, interleaving verification so each layer is proven before the next builds on it. Use the backlink-portfolio-audit blueprint as the structural template throughout (document shape, not its preflight-checkpoint behavior).

### Step 1 — Manifest (cheapest; unblocks discovery)

- Write `.claude/workspaces/strategy/manifest.yaml` mirroring the seo manifest exactly: `name: strategy`, `scope: named`, `default_artifact_root: strategy/`, `default_planning_root: .spec/workspaces/strategy/` (`.claude/workspaces/seo/manifest.yaml`).
- Create `.claude/workspaces/strategy/blueprints/`.

### Step 2 — Frontmatter + phase list

- Frontmatter: the four schema-required fields (`name: 7r-audit`, `version: "1.0.0"`, `type: blueprint`, `phases`) plus the analog's workspace-binding fields (`workspace_package: strategy`, `workspace_scope: named`, `artifact_root: strategy/`, `planning_root: .spec/workspaces/strategy/`). Only the four are schema-required; the workspace-binding extras are accepted because the backlink analog carries them and passes verify (`.claude/schemas/blueprint.schema.yaml`, `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`).
- Contract to honor: `workspace_package: strategy` (= manifest name), `artifact_root: strategy/`, blueprint `name: 7r-audit` (see Risk 6).
- Transcribe the approved 21-phase table verbatim (canon order, no skip/merge). Each `test-audit-7r` phase carries a distinct R-identity `scope:`; the two `test-verify` phases carry `substrate-coverage` / `report-coverage`.
- Declare **no** `handoff.subroutines` for the verify phases (no `substrate-coverage`/`report-coverage` subroutines exist in `test-verify`); leave them at skill+scope and describe verification intent in the body (`.claude/skills/test-verify/SKILL.md`).
- Set `checkpoint: true` on exactly `r0-substrate-verify`, `r1-reach`, `r4-resonance-identity`, `r7-reality-audit`, `report-review`; everything else `false`. All R0 producers (`r0-intake-brief`…`r0-substrate`) `checkpoint: false`.
- Mark `report-review` `skill: manual`, `actor: user`.

**Canonical 21-phase list (transcribe verbatim from the approved planning decision):**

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

### Step 3 — `## Phase Contracts` (built mechanically from the phase list)

- 21 phases in a linear chain ⇒ exactly 20 transitions ⇒ 20 Blocking rows.
- Each row (ten columns in order): `id` = descriptive handoff name; `produced_by`/`consumed_by` = the adjacent phase names verbatim; `source_artifact`/`consumer_artifact` = `-`/`-`; `enforced_by: handoff-schema`; `blocks_at_kind: hook`; `blocks_at_target: validate-handoff-schema`; `failure_code: PCC-7RA-001`…`PCC-7RA-020`; `evidence: .claude/hooks/validation/validate-handoff-schema.ts`.
- Add the always-present empty `### Advisory` and `### No Blocking Cross-Phase Contract` tables (headers + separator only).
- Do **not** place any phase in those two tables — the chain already classifies all 21 under Blocking; a second listing trips `overclassified-phase` (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`).

### Step 4 — Remaining body

- `## Workflow` — ASCII showing autonomous R0, the five gates, and the `build → verify → review → promote` tail.
- `## Phase Intent` — per phase: subroutines (conceptual, not fabricated frontmatter), the write path `.spec/workspaces/strategy/deliverables/audit/7r-audit/<client-slug>/`, citing the relevant landed 03p library-pack method doc per stage.
- `## Handoffs` — one output handoff per canon deliverable (never folded into prose).
- `## Constraints` — R0-autonomy; canon order, no skip/merge; reuse the existing handoff-schema hook.
- `## User Checkpoints` — enumerate the five `checkpoint: true` phases, naming each by its canon semantic point and preserving the ◆-commitment / ▣-commercial-close distinction even where the flag sits on an adjacent verify/review phase.
- `## Skill Gap Analysis` — sufficiency table (Phase | Referenced Skill | Status exists/build | Confidence | Required Inputs | Gap Type) naming `test-audit-7r` (build, 09s), `test-verify` (exists; no new 7R subroutines claimed), `manual` (exists by actor convention), `promote` (executed by `test-audit-7r` in 09s). Record the `ownership: shared` requirement on the promoting subroutine **and** the name-level promotion-granularity note from Risk 3.

### Step 5 — Promotion + gitignore design

- Document the deliverable path and hand 09s the precise promoting-subroutine contract: an `outputs_written[]` entry with `ownership: shared` whose `path` lands under `.spec/workspaces/strategy/deliverables/audit/7r-audit/...` (`.claude/hooks/infrastructure/shared-promotion.ts`).
- Design the narrow `.gitignore` `!` exception scoped to the single reference client slug under `.spec/shared/deliverables/audit/7r-audit/`, mirroring the `!.spec/shared/infrastructure/deploy-accounts.yaml` idiom — **not** a blanket `!.spec/shared/deliverables/audit/`. Record it for 10s to apply; do not edit `.gitignore` here.

### Step 6 — Verify loop

- Run `bun run framework:verify` and resolve every finding. This is the authoritative acceptance gate (discovery + Phase Contracts coverage + evidence resolution + duplicate-failure-code detection + workspace path checks + lifecycle self-tests; `package.json`).
- Before finalizing, `rg "PCC-"` across the repo to confirm global uniqueness of the `PCC-7RA-NNN` codes (cheap smoke, not a substitute for `framework:verify`).

## Review Addendum

Carried from the implementation consultant convergence (Claude + Codex independent positions and both rebuttal rounds). No unresolved fork.

- **Process guard adopted as Risk 0** — both sides agreed the pending scaffold must be synthesized into an executable contract before `implement-issue`; this brief is that synthesis.
- **Blueprint-name wording corrected** (Risk 6) — `workspace_package: strategy` is what matches `manifest.name`; the blueprint `name` stays `7r-audit`. Confirmed against `blueprint-resolution.ts:189,194` this synthesis turn.
- **Promotion-granularity finding preserved** (Risk 3) — additive, re-confirmed against `shared-promotion.ts`; carried into the 09s gap-analysis contract.
- **No fabricated verify subroutines** adopted — distinct `scope:` only; no `handoff.subroutines` for the verify phases.
- **21-phase tail kept** over the smaller `report-verify checkpoint:true → promote` latitude — the manual `report-review → promote` shape is the proven backlink-analog precedent and makes the ▣ commercial close a human approval of the client-facing report; both consultants name `report-review` as the manual gate.

## Regression Checklist

- [x] No existing blueprint, manifest, hook, schema, or skill file modified.
- [x] No new hook or skill authored here (skills are 09s).
- [x] `.gitignore` unchanged in this leaf (the narrow exception is designed, applied in 10s).
- [x] No shared deliverables created in this leaf (10s owns the reference deliverable).
- [x] `.spec/shared` gitignore behavior unchanged except the single designed exception (which lands in 10s).
- [x] Existing workspaces (`seo`, others) still discovered and still pass `framework:verify` after the new workspace is added.

## Rollout Notes

- The narrow `.gitignore` `!` exception under `.spec/shared/deliverables/audit/7r-audit/<reference-client-slug>/` is **designed here, applied in 10s** — record the exact line in `## Skill Gap Analysis` / handoff notes so 10s applies it verbatim.
- The promoting subroutine's `ownership: shared` declaration and the name-level promotion-granularity constraint are **handed to 09s** via the gap analysis; the blueprint cannot declare promotion itself.
- `test-audit-7r`, the verify subroutines, and the `promote` executor are **built in 09s**; this blueprint references them as the contract 09s fulfils.

## Done Means

`.claude/workspaces/strategy/manifest.yaml` and `.claude/workspaces/strategy/blueprints/7r-audit.md` exist; `bun run framework:verify` accepts them (discovery finds the workspace, Phase Contracts coverage is clean with no `unclassified-phase`/`overclassified-phase`, no duplicate `failure_code`, every `evidence` path resolves); the blueprint carries the 21-phase canon-faithful list with the five canonical checkpoints placed verify-then-approve, two `test-verify` phases at the substrate and report transforms, complete `## Phase Contracts` / `## User Checkpoints` / `## Skill Gap Analysis`, and the gap analysis fully specifies the skills 09s builds, the `ownership: shared` requirement, the name-level promotion-granularity constraint, and the designed `.gitignore` exception for 10s.

## Grounding Anchors

- `.claude/workspaces/seo/manifest.yaml` (named-manifest convention)
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` (closest blueprint analog: document shape, report-close tail, empty Advisory/No-Blocking convention)
- `.claude/schemas/blueprint.schema.yaml` (required frontmatter + `scope:` disambiguation)
- `.claude/hooks/infrastructure/blueprint-resolution.ts` (`workspace_package === manifest.name`; named `artifact_root === "<name>/"`)
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts` (classify-exactly-once; `unclassified-phase`/`overclassified-phase`)
- `.claude/hooks/infrastructure/shared-promotion.ts` (`<category>/<name>` slice; once-per-name `alreadyPromoted` short-circuit)
- `.claude/workflow/scripts/contracts-verify.ts` (discovery + Phase Contracts parse + duplicate `failure_code`)
- `.claude/hooks/validation/validate-handoff-schema.ts` (canonical Blocking-row evidence target)
- `.claude/workflow/orchestrator/verification.md`, `interaction-checkpoints.md` (checkpoint-fires-after-phase mechanics)
- `.claude/skills/test-verify/SKILL.md` (no `substrate-coverage`/`report-coverage` subroutines exist)
- `.claude/skills/_shared/libraries/7r-journey-canon.md` (the spine: R0 autonomy, five checkpoints, ◆/▣ distinction) plus `7r-methodology.md`, `r0-intel-method/INDEX.md`, `r1-r7-execution-method.md`, `report-build-method.md`, `report-structure.md`
- `.gitignore` (promotion + tracking reality)
- `package.json` (`framework:verify` composition)

## Doc/Code Tensions

- **Blueprint `name` vs `workspace_package`:** Claude's independent position said "blueprint `name` must equal the manifest `name`"; the live resolver matches on `workspace_package`, not the blueprint `name` (`.claude/hooks/infrastructure/blueprint-resolution.ts:189,194`, confirmed this synthesis turn). Resolved: `manifest.name: strategy`, `frontmatter.name: 7r-audit`, `workspace_package: strategy`, `artifact_root: strategy/`.
- **`test-verify` subroutines:** the canon names "substrate coverage" / "report coverage" as verification intents, but no such `handoff.subroutines` exist in `test-verify` (`.claude/skills/test-verify/SKILL.md`). Resolved: disambiguate with `scope:` only; declare no fabricated subroutines; verification intent lives in the body.
- **Promotion granularity:** the engine derives shared roots from `<category>/<name>` only and short-circuits once-per-name (`.claude/hooks/infrastructure/shared-promotion.ts`); promotion is therefore once per deliverable name, not per client. Resolved: safe for the single reference client (10s); carried into 09s's gap-analysis contract; per-client promotion would need a bespoke skill-owned promote.
- **Checkpoint flag vs canon gate name:** `checkpoint: true` fires after a phase, so for the two lossy stages the flag sits on the verify/review phase while `## User Checkpoints` prose keeps the canon semantic name. Resolved.
- **Blueprint `name` pattern (found at execution):** this brief specified `frontmatter.name: 7r-audit`, but the blueprint schema constrains `name` to `^[a-z][a-z0-9-]*$` (must start with a letter), so `7r-audit` is rejected by `validate-yaml-frontmatter` (`.claude/hooks/validation/validate-yaml-frontmatter.ts:249`, `.claude/schemas/blueprint.schema.yaml`, confirmed with `bun -e` regex test: `7r-audit -> false`, `seven-r-audit -> true`). Resolved at operator direction: the blueprint filename and `frontmatter.name` are `seven-r-audit` (`qualified_name: strategy/seven-r-audit`); the non-pattern-constrained tokens — failure-code prefix `PCC-7RA-*` and deliverable path `audit/7r-audit/` — are retained, so the 09s/10s contracts and the `strategy-7r-audit` series identity are unchanged.
- None other observed during the implementation grounding pass.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Implementation synthesis (Claude). Rewrote the pending scaffold into the execution contract by judging both independent implementation positions and both rebuttal addendums authorship-blind. Adopted the shared process guard as Risk 0 (no execution against the pending scaffold; synthesis authors the brief). Corrected the one wording defect in Claude's independent position — blueprint `name` does not equal manifest `name`; `workspace_package` is the matched field — confirmed against `blueprint-resolution.ts:189,194` this turn. Preserved Claude's additive promotion-granularity finding (re-confirmed `shared-promotion.ts`) as a 09s contract note, adopted Codex's explicit no-fabricated-`test-verify`-subroutine framing, and kept the 21-phase report-close tail. No residual fork; awaits operator approval to begin execution.
- Implementation execution (`implement-issue`, Claude). Authored `.claude/workspaces/strategy/manifest.yaml` and `.claude/workspaces/strategy/blueprints/seven-r-audit.md` (21 phases, five checkpoints verify-then-approve, two `test-verify` phases, 20 Blocking Phase Contract rows `PCC-7RA-001..020` plus empty Advisory/No-Blocking, User Checkpoints, Skill Gap Analysis). Found at execution that the brief's `frontmatter.name: 7r-audit` violates the schema `name` pattern `^[a-z][a-z0-9-]*$`; resolved at operator direction to `seven-r-audit` (filename + frontmatter), retaining `PCC-7RA-*` codes and the `audit/7r-audit/` deliverable path. Added reference-index rows for the new workspace package and blueprint. Drove `bun run framework:verify` to green.
