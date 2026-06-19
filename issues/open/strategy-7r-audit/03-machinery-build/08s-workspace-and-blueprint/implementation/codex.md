# Position

The implementation brief is not execution-ready yet: it still says "Pending planning approval" even though the series leaf is now in `I-draft` and the planning brief has a final synthesized decision. My implementation position is therefore to treat this pass as the handoff from the planning decision into an executable implementation plan, not as permission to run `implement-issue` against the placeholder scaffold.

The actual code change should stay small. Build exactly the `strategy` workspace shell and one `7r-audit` blueprint. Do not build `test-audit-7r`, do not add 7R runtime skill internals, do not edit `.gitignore`, and do not create shared deliverables in this leaf. The planning decision already assigns skills to 09s and the reference audit/gitignore exception to 10s.

The main implementation risk is not file volume; it is verifier shape. A named workspace resolves from `.claude/workspaces/<package>/manifest.yaml` plus blueprint placement, and named blueprint placement requires the frontmatter package to match the manifest and `artifact_root` to be `<workspace>/` (`.claude/hooks/infrastructure/blueprint-resolution.ts`). Blueprint frontmatter needs the schema fields and phase item shape in `.claude/schemas/blueprint.schema.yaml`. Phase Contracts are parsed mechanically, classify phases through Blocking/Advisory/No-Blocking rows, and fail unknown phases, duplicate failure codes, missing evidence, overclassification, and bad enforced-by/evidence pairs (`.claude/workflow/scripts/contracts-verify.ts`, `.claude/hooks/infrastructure/phase-contracts-coverage.ts`).

The implementation should also keep the planning synthesis' most important behavioral correction: verification-before-approval. `checkpoint: true` opens a hard checkpoint gate after that phase and blocks later phases until approval, so the R0 lossy producer must stay `checkpoint: false` and the approval flag belongs on `r0-substrate-verify`; the report close should stay `report-build -> report-verify -> report-review checkpoint:true -> promote` (`.claude/workflow/orchestrator/interaction-checkpoints.md`, `.claude/workflow/orchestrator/verification.md`).

# Recommended Direction

First synthesize or rewrite `implementation/plan.md` from the finalized planning brief. The rewrite should turn the placeholder into an execution-grade contract with concrete target files, exact phase rows, verifier checks, and a regression list. It should not reopen the planning decision.

For the code change itself:

1. Create `.claude/workspaces/strategy/manifest.yaml` using the existing named-workspace pattern:
   - `name: strategy`
   - `scope: named`
   - `default_artifact_root: strategy/`
   - `default_planning_root: .spec/workspaces/strategy/`

2. Create `.claude/workspaces/strategy/blueprints/7r-audit.md` by following the backlink audit blueprint's document shape, not its preflight checkpoint behavior. The backlink audit file is the closest promotion-tail analog and shows the expected frontmatter/body organization (`.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`).

3. Author the 21-phase list exactly from the planning decision:
   - 17 canon-producing phases from the 7R spine.
   - `r0-substrate-verify` and `report-verify` as `test-verify`.
   - `report-review` as `skill: manual`, `actor: user`.
   - `promote` as the post-approval promotion phase.
   - `checkpoint: true` only on `r0-substrate-verify`, `r1-reach`, `r4-resonance-identity`, `r7-reality-audit`, and `report-review`.

4. Do not declare nonexistent 7R-specific `test-verify` subroutines in frontmatter. The existing `test-verify` skill has advertised verifier subroutines but no `substrate-coverage` or `report-coverage` subroutine, and it supports local planning when `handoff.subroutines` is omitted or empty (`.claude/skills/test-verify/SKILL.md`). Use `scope:` for blueprint disambiguation and describe verification intent in the body.

5. Write `## Phase Contracts` as 20 Blocking rows, one per adjacent transition. Use the known-good `handoff-schema | hook | validate-handoff-schema | .claude/hooks/validation/validate-handoff-schema.ts` pattern from the backlink audit blueprint, paired `-` artifact sentinels, and globally unique `PCC-7RA-001` through `PCC-7RA-020` failure codes. Keep Advisory and No-Blocking tables present but empty because the linear Blocking chain already classifies every phase.

6. Write `## Skill Gap Analysis` honestly:
   - `test-audit-7r`: build in 09s.
   - `test-verify`: exists, but do not claim new 7R-specific verifier subroutines exist.
   - `manual`: exists by actor convention.
   - `promote`: executed by `test-audit-7r` in 09s, with the `ownership: shared` requirement documented for that future subroutine.

7. Run `bun run framework:verify` after the files are authored. This is the correct acceptance gate because it includes blueprint discovery, contract coverage, evidence resolution, duplicate failure-code detection, workspace path checks, and lifecycle self-tests (`package.json`).

# Risks

1. Executing from the current implementation scaffold would be a process bug. The placeholder brief has no concrete execution scope, no targets, no verification steps, and no inherited grounding anchors. Implementation synthesis needs to happen before `implement-issue`.

2. Declaring frontmatter `subroutines:` for verifier scopes that do not exist would turn a clear blueprint into a false contract. Keep test-verify phases at skill+scope unless a live verifier subroutine already exists.

3. Phase Contracts can look right to a reader and still fail the verifier. The implementation needs exactly one classification path for every phase. With a linear chain, the Blocking table covers all phases; adding those same phases to No-Blocking or Advisory would trigger overclassification (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`).

4. `test-audit-7r` does not exist yet. That is intended for 09s, but the blueprint must make the gap explicit instead of pretending the skill is available.

5. Shared promotion cannot be made true by blueprint frontmatter. The framework derives shared promotion from skill/subroutine output ownership at execution time, so this leaf should only document the deliverable path and the future `ownership: shared` requirement (`.claude/hooks/infrastructure/shared-promotion.ts`).

# Simpler Alternative

The smallest acceptable implementation is a hand-authored manifest plus a hand-authored blueprint, copied in shape from the SEO blueprint analog and verified by `framework:verify`. Do not create a generator, do not add validation scripts, and do not make the blueprint clever. The verifier already provides the machinery this leaf needs.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the synthesized planning decision before execution.
- [ ] Confirm `.claude/workspaces/strategy/` and `.claude/workspaces/strategy/blueprints/7r-audit.md` do not already exist.
- [ ] Create `.claude/workspaces/strategy/manifest.yaml` with the four named-workspace fields.
- [ ] Create `7r-audit.md` with valid blueprint frontmatter and exactly the finalized 21 phases.
- [ ] Keep all R0 producer phases `checkpoint: false`.
- [ ] Put the R0 approval gate on `r0-substrate-verify`, not `r0-substrate`.
- [ ] Keep `report-review` as the commercial-close checkpoint and `promote` after approval.
- [ ] Write 20 adjacent-transition Blocking Phase Contract rows with unique `PCC-7RA-NNN` codes.
- [ ] Keep Advisory and No-Blocking tables present but empty.
- [ ] Document skill gaps without claiming `test-audit-7r` or 7R-specific `test-verify` subroutines already exist.
- [ ] Run `bun run framework:verify`.
- [ ] Leave `.gitignore`, shared deliverables, and all 09s skill files untouched.

## Rebuttal Addendum

Claude's implementation position is directionally right and improves my position in one important place: the promotion note should be carried into synthesis. The live promotion helper derives the shared root from only the first two deliverable segments after `deliverables/`, so `.spec/workspaces/strategy/deliverables/audit/7r-audit/<client-slug>/` promotes at the `audit/7r-audit` root, not at a per-client root (`.claude/hooks/infrastructure/shared-promotion.ts`). That does not expand 08s scope, but it should become an explicit 09s contract note so the future promoting subroutine does not assume per-client shared promotion.

I still disagree with Claude's "execution-ready" framing. The planning decision is approved, but `implementation/plan.md` is still a placeholder scaffold with `Pending planning approval` throughout. The next correct action is implementation synthesis: rewrite `implementation/plan.md` into the executable contract, then run implementation from that contract. Treating the planning brief itself as the execution plan would skip the canonical judge file for this phase.

One wording issue in Claude's position must not survive into the synthesized implementation brief: the blueprint `name` must remain `7r-audit`; it does not equal the manifest `name`. The resolver requires `workspace_package` to match the manifest `name` and, for a named workspace, `artifact_root` to equal `<manifest.name>/` (`strategy/`) (`.claude/hooks/infrastructure/blueprint-resolution.ts`). The schema separately requires blueprint frontmatter `name`, and the planned blueprint slug is `7r-audit` (`.claude/schemas/blueprint.schema.yaml`). So the implementation plan should say: `manifest.name: strategy`, `frontmatter.name: 7r-audit`, `workspace_package: strategy`, `artifact_root: strategy/`.

I also accept Claude's verifier emphasis with one tightening. `PCC-7RA-*` uniqueness should be checked before finalizing, but the authoritative gate remains `bun run framework:verify`, because `contracts-verify` already discovers blueprints, parses Phase Contracts, validates evidence, checks canonical `handoff-schema` evidence, and fails duplicate failure codes (`.claude/workflow/scripts/contracts-verify.ts`). The implementation plan can include the targeted `rg "PCC-7RA"` pre-check as a cheap smoke, but not as a substitute for the full framework gate.

The merged implementation synthesis should therefore adopt Claude's promotion-granularity note and verification-loop emphasis, preserve my process objection that the placeholder implementation brief must be rewritten first, and correct the blueprint-name/package wording before anyone executes the plan.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Codex independent implementation position added. It challenges the stale implementation scaffold, narrows execution to the strategy workspace plus 7R blueprint, and records verifier-specific constraints for implementation synthesis.
- Codex rebuttal addendum added. It accepts Claude's promotion-granularity finding, rejects executing from the placeholder implementation brief, and corrects the blueprint `name` versus `workspace_package` contract.
