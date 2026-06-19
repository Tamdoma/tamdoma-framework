# Position

The approved planning decision is execution-ready with no open forks. This is a **pure authoring leaf**: two files written by hand (`.claude/workspaces/strategy/manifest.yaml`, `.claude/workspaces/strategy/blueprints/7r-audit.md`) plus a designed-but-unapplied `.gitignore` exception and a gap-analysis contract for 09s. No TypeScript, no hooks, no schema changes — the framework discovers the workspace by filesystem and validates it through existing machinery, so "implementation" here means producing two artifacts the existing verifier accepts.

The execution risk is not volume but **verifier-grade precision in three body sections**. The phase list and frontmatter are mechanical once the 21-phase table is transcribed; the failure surface is `## Phase Contracts` (20 Blocking rows, every phase classified exactly once) and the five checkpoint placements (verify-then-approve). The whole leaf should be driven by `bun run framework:verify` as the acceptance oracle, run early and often, because the verifier — not prose review — is what tells us the blueprint is correct.

I confirmed the load-bearing contracts directly against live surfaces rather than trusting the planning brief:

- The Blocking table parser requires exactly the ten ordered headers and treats a phase appearing only in Blocking rows as classified-once; a linear one-row-per-transition chain therefore covers all 21 phases with no `unclassified-phase`/`overclassified-phase` flag, **provided** no phase is also listed in Advisory or No-Blocking (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`).
- Every Blocking row's `evidence` must resolve on disk; the canonical `.claude/hooks/validation/validate-handoff-schema.ts` exists, so all 20 rows can share it (`.claude/hooks/validation/validate-handoff-schema.ts`).
- The backlink analog's tail (`review` manual `checkpoint:true actor:user` → `promote` `checkpoint:false`) is a proven, verify-passing precedent for the report-close shape and for the empty-Advisory / empty-No-Blocking table convention (`.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`).
- The deliverable path `.spec/workspaces/strategy/deliverables/audit/7r-audit/<client-slug>/` derives `category=audit, name=7r-audit`, but the promotion engine flips at the **`<category>/<name>` level**, not the client-slug level (`.claude/hooks/infrastructure/shared-promotion.ts`). This is a real finding 09s must absorb — see Risks.

# Recommended Direction

Execute the planning decision's Workstreams A–E in dependency order, interleaving verification so each layer is proven before the next is built on it. Use the backlink analog as the structural template throughout.

**Step 1 — Manifest (cheapest, unblocks discovery).** Write `.claude/workspaces/strategy/manifest.yaml` with the four named-workspace fields mirroring the seo manifest exactly: `name: strategy`, `scope: named`, `default_artifact_root: strategy/`, `default_planning_root: .spec/workspaces/strategy/` (`.claude/workspaces/seo/manifest.yaml`). Create `blueprints/`.

**Step 2 — Frontmatter + phase list.** Author `7r-audit.md` frontmatter: the four schema-required fields (`name: 7r-audit`, `version: "1.0.0"`, `type: blueprint`, `phases`) plus the analog's extra workspace-binding fields (`workspace_package: strategy`, `workspace_scope: named`, `artifact_root: strategy/`, `planning_root: .spec/workspaces/strategy/`). Only the four are schema-required; the workspace-binding extras are accepted because the backlink analog carries them and passes verify (`.claude/schemas/blueprint.schema.yaml`, `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`). Transcribe the approved 21-phase table verbatim. The blueprint `name` must equal the manifest `name` for named-blueprint resolution (`.claude/hooks/infrastructure/blueprint-resolution.ts` per planning findings). Assign each phase a distinct `scope:` — the 18 `test-audit-7r` phases by R-identity, the two `test-verify` phases as `substrate-coverage` / `report-coverage`, never both `verify` (`.claude/schemas/blueprint.schema.yaml`). Set `checkpoint: true` on exactly `r0-substrate-verify`, `r1-reach`, `r4-resonance-identity`, `r7-reality-audit`, `report-review`; everything else `false`. Mark `report-review` `skill: manual`, `actor: user`.

**Step 3 — Build `## Phase Contracts` mechanically from the phase list.** 21 phases in a linear chain ⇒ exactly 20 transitions ⇒ 20 Blocking rows. Each row: `id` = a descriptive handoff name, `produced_by`/`consumed_by` = the adjacent phase names verbatim, `source_artifact`/`consumer_artifact` = `-`/`-`, `enforced_by: handoff-schema`, `blocks_at_kind: hook`, `blocks_at_target: validate-handoff-schema`, `failure_code: PCC-7RA-001..020`, `evidence: .claude/hooks/validation/validate-handoff-schema.ts`. Then add the always-present empty `### Advisory` and `### No Blocking Cross-Phase Contract` tables (headers + separator only). Do **not** place any phase in those two tables — the chain already classifies all 21 under Blocking, and a second listing trips `overclassified-phase` (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`).

**Step 4 — Remaining body.** `## Workflow` ASCII showing autonomous R0, the five gates, and the `build → verify → review → promote` tail. `## Phase Intent` per phase citing the relevant landed 03p library-pack doc and naming the deliverable write path. `## Handoffs` one output handoff per canon deliverable. `## Constraints` (R0-autonomy; canon order, no skip/merge; reuse the handoff-schema hook). `## User Checkpoints` enumerating the five gates by canon semantic point with the ◆/▣ distinction preserved even where the flag sits on an adjacent verify/review phase. `## Skill Gap Analysis` sufficiency table naming `test-audit-7r` (build), `test-verify` (exists), `manual`, plus the `ownership: shared` requirement and the promotion-granularity note below.

**Step 5 — Promotion + gitignore design.** Document the deliverable path and hand 09s the precise promoting-subroutine contract: an `outputs_written[]` entry with `ownership: shared` whose `path` lands under `.spec/workspaces/strategy/deliverables/audit/7r-audit/...` (`.claude/hooks/infrastructure/shared-promotion.ts`). Design the narrow `.gitignore` `!` exception scoped to the reference client under `.spec/shared/deliverables/audit/7r-audit/` (handed to 10s, not edited here).

**Step 6 — Verify loop.** Run `bun run framework:verify` and resolve every finding. Before finalizing, grep the repo for existing `PCC-` codes to guarantee the 7RA codes are globally unique (the verifier fails duplicate `failure_code` across all blueprints per planning findings on `.claude/workflow/scripts/contracts-verify.ts`).

# Risks

1. **Phase Contracts mis-coverage (highest).** Listing any phase in Advisory/No-Blocking on top of its Blocking classification trips `overclassified-phase`; omitting a transition row leaves an end phase `unclassified`. *Mitigation:* generate the 20 rows directly from adjacent phase pairs and keep the other two tables empty (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`). Smallest verification: `bun run framework:verify` reports zero coverage findings.

2. **Checkpoint inversion regression.** The original Claude planning table inverted the substrate gate. The hard rule: `checkpoint: true` fires *after* a phase and blocks the next, so the gate for a lossy stage must sit on the **verifier/reviewer**, not the producer. *Mitigation:* checkpoint on `r0-substrate-verify` (not `r0-substrate`) and on `report-review` (not `report-build`); R1/R4/R7 gates sit on their producer phases because no verifier intervenes there. Verification: the five `checkpoint: true` flags are exactly the planning-named phases.

3. **Promotion granularity mismatch (real finding, scoped-safe).** `deriveSharedDeliverableRoots` slices only the first two segments after `deliverables/` — `category` and `name` — and flips the entire `.spec/workspaces/strategy/deliverables/audit/7r-audit/` tree to shared, writing the `promoted-to.txt` marker at the name level (`.claude/hooks/infrastructure/shared-promotion.ts`). Consequence: promotion is **once per deliverable name**; a second client's run would short-circuit as `alreadyPromoted` and never promote. This is correct and safe for the single reference client (10s), but the gap analysis must state it plainly so 09s does not assume per-client promotion. If per-client promotion is ever required, 09s would need a bespoke skill-owned `finalize/promote-deliverable` like the backlink skill's, not the infrastructure path (`.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`). *Mitigation:* document the name-level flip in `## Skill Gap Analysis`; keep the gitignore exception aligned to `.spec/shared/deliverables/audit/7r-audit/`.

4. **Global `failure_code` collision.** `PCC-7RA-NNN` must be unique across every blueprint in the repo. *Mitigation:* grep `PCC-` before finalizing; the `7RA` abbreviation avoids the `SEOA`/`BPA` namespaces.

5. **Scope-distinctness for same-skill phases.** The schema documents `scope:` as duplicate-skill disambiguation but `phase-contracts-coverage.ts` does not check it; whether distinctness is verifier-enforced (in `contracts-verify.ts` / `blueprint-resolution.ts`) or convention is unconfirmed by me this pass (`.claude/schemas/blueprint.schema.yaml`). *Mitigation:* assign distinct scopes regardless (planning requires it) and treat any verify finding as the authority; add it as a verification item rather than assuming.

6. **Frontmatter extras.** `workspace_package`/`workspace_scope`/`artifact_root`/`planning_root` are not in `required_fields`; reliance on their acceptance rests on the analog precedent, which passes verify (`.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`). Low risk; the verify loop catches any rejection.

# Simpler Alternative

The planning brief recorded a smaller report-close tail as acceptable latitude: drop the manual `report-review` phase and put the ▣ gate on `report-verify` (`report-build → report-verify checkpoint:true → promote`), yielding 20 phases. It is genuinely less to author. I recommend **against** it for execution: the backlink analog proves the `manual review (checkpoint) → promote` shape, the ▣ commercial close is semantically a *human* approval of the client-facing report (not a coverage verifier passing), and the verify-then-approve discipline reads cleaner when the human gate is its own `manual` phase. Keep the 21-phase shape. No other simplification is safe — collapsing canon deliverables is rejected by the planning decision because intra-phase handoffs are invisible to the verifier.

# Checklist

### A — Workspace shell
- [ ] `.claude/workspaces/strategy/manifest.yaml`: `name: strategy`, `scope: named`, `default_artifact_root: strategy/`, `default_planning_root: .spec/workspaces/strategy/`.
- [ ] `.claude/workspaces/strategy/blueprints/` directory created.

### B — Frontmatter + phases
- [ ] Frontmatter carries the four required fields + four workspace-binding extras; `name: 7r-audit` equals the manifest `name`.
- [ ] All 21 phases transcribed verbatim from the approved table, canon order, no skip/merge.
- [ ] Distinct `scope:` per phase; two verify phases = `substrate-coverage` / `report-coverage`.
- [ ] `checkpoint: true` on exactly `r0-substrate-verify`, `r1-reach`, `r4-resonance-identity`, `r7-reality-audit`, `report-review`; all R0 producers `false`.
- [ ] `report-review`: `skill: manual`, `actor: user`. Two `test-verify` phases at `r0-substrate-verify` and `report-verify` only.

### C — Phase Contracts (verifier-graded)
- [ ] 20 Blocking rows, one per adjacent transition, ten columns in order, `-`/`-` artifacts, `handoff-schema`/`hook`/`validate-handoff-schema`, `PCC-7RA-001..020`, canonical evidence path.
- [ ] Empty `### Advisory` and `### No Blocking Cross-Phase Contract` tables present (headers only); no phase double-listed.

### D — Remaining body
- [ ] `## Workflow`, `## Phase Intent` (cites library-pack docs + deliverable path), `## Handoffs` (one per canon deliverable), `## Constraints`.
- [ ] `## User Checkpoints`: five gates named by canon semantic point, ◆/▣ distinction preserved.
- [ ] `## Skill Gap Analysis`: sufficiency table + `ownership: shared` requirement + name-level promotion-granularity note for 09s.

### E — Promotion + gitignore + verification
- [ ] Deliverable path documented; promoting-subroutine `outputs_written[].ownership: shared` contract specified for 09s.
- [ ] Narrow `.gitignore` `!` exception under `.spec/shared/deliverables/audit/7r-audit/` designed (not applied).
- [ ] `bun run framework:verify` passes: discovery finds the workspace, Phase Contracts coverage clean, no duplicate `failure_code`, every `evidence` resolves.
- [ ] `PCC-` grep confirms global uniqueness of the 7RA codes.

### Preservation / regression
- [ ] No existing blueprint, manifest, hook, or schema modified.
- [ ] `.spec/shared` gitignore behavior unchanged except the single designed exception (which lands in 10s).
- [ ] No new hook or skill authored here (skills are 09s).

## Rebuttal Addendum

Responding to Codex's independent implementation position only (its rebuttal is still pending). The two positions converge almost entirely on *what to author*; the one place Codex is materially stronger is *lifecycle process*, and I concede it. I hold one additive finding and adopt one sharper framing.

**Conceded — Codex's strongest catch: do not execute against the pending implementation scaffold.** My independent position framed this leaf as a "pure authoring task driven by `framework:verify`" and walked straight into the file steps. Codex correctly flags that `implementation/plan.md` is still a placeholder — every section reads "Pending planning approval" (it literally does, top to bottom). The leaf is at `I-draft`, so the on-disk execution brief is not yet a contract: the next durable steps are both implementation positions → one rebuttal round each → `I-synth` (rewrite `implementation/plan.md` into the execution brief) → `I-ready` → execute. Running `implement-issue` now would build from an empty scaffold. I adopt Codex's process guard as Risk 0, ahead of my own verifier-precision risks.

One precision on ownership, though: Codex folds "first synthesize or rewrite `implementation/plan.md`" into its consultant *Recommended Direction* (its step 0 and first checklist item). That conflates two roles. Writing the execution brief is the **synthesis pass's** job (`I-synth`), not the consultant's job in an independent or rebuttal pass — the consultant produces the position the synthesis judges. The correction is right; the actor is the synthesizer, not this file. So I record it as a sequencing guard ("synthesis must rewrite the scaffold before anyone runs `implement-issue`"), not as work this consultant pass performs.

**Hold (additive, not contradicted) — the promotion-granularity finding.** Codex correctly states promotion is skill/subroutine-owned and that the engine derives `<category>/<name>`, but stops there. My Risk 3 carries the consequence Codex's position does not surface, and I re-confirmed it against the source this turn: `deriveSharedDeliverableRoots` takes `const [category, name] = segments` and builds the roots at `<workspaceRoot>/deliverables/<category>/<name>`, dropping any deeper client-slug segment (`.claude/hooks/infrastructure/shared-promotion.ts`); `promoteSharedDeliverableForHandoff` then short-circuits as `alreadyPromoted` whenever the name-level `promoted-to.txt` marker matches or the shared root already exists (`.claude/hooks/infrastructure/shared-promotion.ts`). Net: infrastructure promotion fires **once per deliverable name** — a second client run never promotes. Safe for the single reference client (10s), but 09s must absorb it explicitly in the gap analysis, and any future per-client promotion needs a bespoke skill-owned `finalize/promote-deliverable` (the backlink skill's pattern), not the infrastructure path. This is additive to Codex's position; nothing in its file contradicts it.

**Adopted — Codex's subroutine-fabrication framing.** Codex's Risk 2 states the no-fabrication rule more sharply than I did: do not declare nonexistent 7R-specific `test-verify` subroutines (`substrate-coverage`, `report-coverage`) in frontmatter, because `test-verify` supports local planning when `handoff.subroutines` is omitted or empty (`.claude/skills/test-verify/SKILL.md`, per Codex's grounding). My position handled the same concern only through the `scope:` channel ("never both `verify`"); I adopt Codex's explicit framing: the two verify phases carry distinct `scope:` values **and** declare no fabricated subroutines — verification intent lives in the body, and 09s owns whether real verifier subroutines are ever added.

**Where we converge with no daylight.** Both positions land identically on the substance: 21 phases transcribed verbatim from the planning table; `checkpoint: true` on exactly `r0-substrate-verify`, `r1-reach`, `r4-resonance-identity`, `r7-reality-audit`, `report-review` with all R0 producers `false`; `report-review` as `skill: manual`, `actor: user`; 20 Blocking rows (one per adjacent transition) using the `handoff-schema | hook | validate-handoff-schema | .claude/hooks/validation/validate-handoff-schema.ts` pattern with globally-unique `PCC-7RA-001..020`; empty-but-present Advisory and No-Blocking tables with no phase double-listed (a linear chain classifies every phase under Blocking; a second listing trips `overclassified-phase`, `.claude/hooks/infrastructure/phase-contracts-coverage.ts`); `test-audit-7r` deferred to 09s; `.gitignore` and shared deliverables untouched here; and `bun run framework:verify` as the acceptance oracle. We also both keep the 21-phase tail over the smaller verifier-close latitude — Codex names `report-review` as the manual gate in its own phase list, so it holds the same shape my Simpler Alternative argued for keeping.

**Net.** Adopt Codex's process guard (no execution against the pending scaffold; synthesis must author the execution brief first) as the top risk. Keep my additive promotion-granularity finding and my scope-distinctness verification item. Adopt Codex's explicit no-fabricated-subroutine framing. There is no substantive fork on the blueprint itself: both positions describe the same two artifacts, the same 21 phases, the same five checkpoints, and the same verifier-graded Phase Contracts. Synthesis can finalize the execution brief without escalation.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Initial independent implementation position (Claude). Grounded against the live blueprint schema, the backlink-portfolio-audit analog, the seo manifest, `phase-contracts-coverage.ts`, `shared-promotion.ts`, and the journey canon. Treats the leaf as a pure authoring task driven by `framework:verify`; surfaced the `<category>/<name>`-granularity promotion finding for 09s; recommended keeping the 21-phase tail over the smaller verifier-close latitude.
- Claude rebuttal addendum against Codex's independent implementation position. Conceded Codex's process guard (do not execute against the pending `implementation/plan.md` scaffold; synthesis must rewrite it into the execution brief before `implement-issue`), with the precision that authoring the brief is the synthesis pass's job, not the consultant's. Held the additive promotion-granularity finding (re-confirmed `<category>/<name>` slice and once-per-name `alreadyPromoted` short-circuit against `shared-promotion.ts`). Adopted Codex's explicit no-fabricated-`test-verify`-subroutine framing. Recorded near-total convergence on the blueprint substance; no fork for synthesis.
