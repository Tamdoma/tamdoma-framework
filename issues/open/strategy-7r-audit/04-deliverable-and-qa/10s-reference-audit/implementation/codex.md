# Position

Codex's implementation position is that this leaf should be executed as a controlled run of the existing `seven-r-audit` pipeline, not as a code-build issue and not as a hand-authored deliverable pack. The implementation brief is still a pending scaffold, so the implementation synthesis must first rewrite it into an execution contract inherited from the planning decision, then the later `implement-issue` pass can run that contract.

The core implementation surface is the framework's normal hierarchy: activate the `strategy` workspace, select the `seven-r-audit` blueprint, let the orchestrator write handoffs, and delegate each phase through the canonical spawn lane rather than inline execution (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, `.claude/workflow/orchestrator.md`). The blueprint already names the producer and verifier sequence: R0 intake through R0 substrate, `test-verify` substrate coverage, R1-R7 producer scopes, report build, report coverage, manual report review, and post-approval `promote` (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`).

The implementation should be mostly setup, execution, and verification, with exactly one small repository edit: the slug-scoped `.gitignore` allowlist needed before promotion. The current ignore rules re-allow `.spec/shared/` only for infrastructure and `deploy-accounts.yaml`, so `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/` will stay ignored unless the implementation adds layered `!` rules down to the chosen slug (`.gitignore`). That edit is an implementation prerequisite, not cleanup after the promoted pack exists, because `shared-promotion.ts` moves untracked workspace deliverables with `fs.renameSync`, writes metadata and the forwarding marker, then runs `git add -A` on the local and shared roots (`.claude/hooks/infrastructure/shared-promotion.ts`).

The reference slug and source brief are load-bearing inputs. `test-audit-7r` requires `scope` and `client_slug`, resolves the default run path from `client_slug`, requires `client_brief_path` for `scope == intake`, and requires `approval_path` for `scope == promote` (`.claude/skills/test-audit-7r/SKILL.md`). The R0 intake subroutine halts on missing `client_brief_path`, and the shared run spine forbids placeholders, invented evidence, and future-fill language (`.claude/skills/test-audit-7r/subroutines/r0/record-intake.md`, `.claude/skills/test-audit-7r/libraries/run-spine.md`). The implementation plan should therefore choose the reference slug and write the synthetic-but-realistic brief before the first orchestrated phase.

# Recommended Direction

Rewrite the implementation plan around six execution workstreams:

1. **Prepare the run inputs.** Choose one stable `client_slug` such as `reference-7r-audit`; save the synthetic-but-realistic brief at a stable repo path; record the resolved `client_brief_path`, `run_path`, and later `approval_path` in the implementation plan. The brief must contain enough real decision material to avoid a mostly `unknown` R0 substrate (`.claude/skills/test-audit-7r/subroutines/r0/record-intake.md`, `.claude/skills/test-audit-7r/libraries/run-spine.md`).
2. **Prove clean state before execution.** Confirm there is no existing `.spec/shared/deliverables/audit/7r-audit/` root and no stale workspace `promoted-to.txt` marker for the deliverable name. `promoteSharedDeliverableForHandoff` can return `alreadyPromoted` when the name-level shared root or matching marker already exists, so stale residue can make this reference run look successful without promoting fresh output (`.claude/hooks/infrastructure/shared-promotion.ts`).
3. **Apply the gitignore exception before promote.** Add only the layered allowlist needed for `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/`; do not re-allow all `.spec/shared/deliverables/` or all `audit/` content (`.gitignore`, `.claude/workspaces/strategy/blueprints/seven-r-audit.md`).
4. **Run the canonical pipeline.** Use `admin-activate-workspace` for `strategy`, `admin-select-blueprint` for `seven-r-audit`, and then let the orchestrator run the blueprint phases in order through the canonical spawn lane (`.claude/skills/admin-activate-workspace/SKILL.md`, `.claude/skills/admin-select-blueprint/SKILL.md`, `.claude/workflow/orchestrator.md`, `.claude/workspaces/strategy/blueprints/seven-r-audit.md`).
5. **Respect the gates.** Treat `test-verify` as the verifier for substrate and report coverage, and treat `report-review` as the manual commercial-close approval before `promote` (`.claude/skills/test-verify/SKILL.md`, `.claude/workspaces/strategy/blueprints/seven-r-audit.md`).
6. **Verify promotion and tracking.** Require `report.md`, scoped producer outputs, non-placeholder content, the workspace forwarding marker, the shared pack, and a non-empty `git ls-files .spec/shared/deliverables/audit/7r-audit/<reference-slug>/` result. Promotion is declared by `finalize/promote-deliverable`, while the actual move and `git add -A` are owned by `shared-promotion.ts` (`.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`, `.claude/hooks/infrastructure/shared-promotion.ts`).

The implementation synthesis should explicitly reject a bespoke copier, staging directory, transactional promotion wrapper, or hand-authored audit pack. The live promotion subroutine says it does not copy files and relies on the shared-promotion infrastructure, so adding a parallel promotion path would increase risk and violate the leaf boundary (`.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`).

# Risks

1. **The pending implementation scaffold could hide missing execution detail.** If synthesis does not rewrite `implementation/plan.md`, the later implementation pass will have no concrete contract beyond the planning brief.
2. **Promotion can appear successful while the shared pack is ignored.** Without the pre-promote `.gitignore` exception, the move can happen while `git add -A` tracks nothing under the shared deliverable path (`.gitignore`, `.claude/hooks/infrastructure/shared-promotion.ts`).
3. **A stale shared root or forwarding marker can short-circuit the proof run.** Clean-state verification must happen before the first producer phase, because the promotion path can return `alreadyPromoted` based on name-level residue (`.claude/hooks/infrastructure/shared-promotion.ts`).
4. **A thin synthetic brief can degrade the reference deliverable.** The R0 machinery allows genuine unknown labels, so the implementation must make the brief decision-complete enough to produce a useful canonical reference instead of a hollow pack (`.claude/skills/test-audit-7r/subroutines/r0/record-intake.md`, `.claude/skills/test-audit-7r/libraries/run-spine.md`).
5. **Inline execution would skip the framework envelope.** The orchestrator states that registered framework skills with `disable-model-invocation: true` must go through the canonical spawn lane, and inline execution is not the fallback when that lane is unavailable (`.claude/workflow/orchestrator.md`).

# Simpler Alternative

The simplest acceptable path is a recorded manual handoff sequence that still invokes the real `test-audit-7r` scopes in the blueprint order with the same `client_slug`, `client_brief_path`, `run_path`, `test-verify` gates, `approval_path`, and `promote` contract. This is only acceptable if the orchestrator or spawn lane is blocked by setup outside this leaf, and it proves the producer skill contracts more than the full orchestrator walk. It must still reject hand-authored audit content and must record the deviation in the implementation plan (`.claude/workflow/orchestrator.md`, `.claude/skills/test-audit-7r/SKILL.md`, `.claude/workspaces/strategy/blueprints/seven-r-audit.md`).

# Checklist

- [ ] Rewrite `implementation/plan.md` from the pending scaffold into an execution-grade plan before any implementation run.
- [ ] Record `client_slug`, `client_brief_path`, `run_path`, and expected `approval_path`.
- [ ] Save the synthetic reference brief before invoking `scope: intake`.
- [ ] Verify clean pre-run state for `.spec/shared/deliverables/audit/7r-audit/` and workspace `promoted-to.txt`.
- [ ] Add only the slug-scoped `.gitignore` exception before `promote`.
- [ ] Activate `strategy` workspace and select `seven-r-audit` through the existing admin skills.
- [ ] Run the blueprint phase order through the orchestrator's canonical spawn lane.
- [ ] Require `test-verify` substrate and report coverage gates to complete before their downstream commitments.
- [ ] Capture manual `report-review` approval before `scope: promote`.
- [ ] Verify `report.md`, scoped producer outputs, no placeholders or invented evidence, shared promotion marker, shared pack presence, and non-empty `git ls-files` tracking.
- [ ] Preserve the existing libraries, blueprint, skill, subroutines, and shared-promotion infrastructure unless a real upstream defect is discovered and routed to its owning leaf.

## Rebuttal Addendum

Claude's implementation position is directionally correct and usefully sharper than my first pass on one point: the implementation synthesis should name the phase handoff contract as an execution risk, not just the high-level blueprint path. The live blueprint has 21 phases and 20 blocking adjacent handoff contracts, and `test-audit-7r` accepts all execution inputs through the handoff JSON before dispatching a scope to one leaf subroutine (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`, `.claude/skills/test-audit-7r/SKILL.md`). The final implementation plan should therefore preserve Claude's requirement to verify path-backed inputs before their spawns and to read each worker log plus on-disk deliverable before advancing (`.claude/workflow/orchestrator.md`).

I also accept Claude's checkpoint framing. My initial checklist grouped the gates correctly, but Claude's version makes the "stop only at declared checkpoints" rule more operational: the autonomous R0 chain should run through `checkpoint: false` phases, `test-verify` owns the R0 substrate and report coverage checks, and `report-review` is the manual commercial-close artifact required before `promote` (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`, `.claude/skills/test-verify/SKILL.md`, `.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`). This should be merged into the synthesis because it reduces operator drag without weakening verification.

Where I would constrain Claude's position is the "author or locate" brief simplification. Reuse is fine only if the existing artifact is already decision-complete, stable, and suitable as a canonical reference brief; the planning decision did not authorize a broad fixture hunt or a thin fixture that shifts the audit into `unknown` labels. If no suitable brief is immediately known from the strategy workspace or test fixtures, the implementation plan should default to writing the synthetic-but-realistic brief up front, saving it at a stable path, and passing it as `client_brief_path` into `scope: intake` (`.claude/skills/test-audit-7r/subroutines/r0/record-intake.md`, `.claude/skills/test-audit-7r/libraries/run-spine.md`).

I would also keep the handoff details as an execution contract, not as permission to hand-build parallel machinery. The synthesis should say the orchestrator writes conformant handoffs and spawns through the canonical lane; if a manual deviation is needed, it must still invoke the real producer scopes in blueprint order and record the deviation. It should not ask implementers to invent a bespoke handoff generator, custom scheduler, copier, staging area, or alternate promotion mechanism (`.claude/workflow/orchestrator.md`, `.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`, `.claude/hooks/infrastructure/shared-promotion.ts`).

Net: Claude's rebuttal input should be merged as stronger execution detail, not as a different direction. The shared plan should combine my boundary emphasis with Claude's phase-walk specificity: reuse the existing admin activation and blueprint selection skills, run the `seven-r-audit` phases through the canonical spawn lane, keep the slug-scoped `.gitignore` exception before `promote`, prove clean state before the walk, capture report approval at a concrete `approval_path`, and verify promotion through the forwarding marker plus non-empty `git ls-files` tracking (`.claude/skills/admin-activate-workspace/SKILL.md`, `.claude/skills/admin-select-blueprint/SKILL.md`, `.gitignore`, `.claude/hooks/infrastructure/shared-promotion.ts`).

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Codex independent implementation position added from the synthesized planning brief, current pending implementation scaffold, and live framework execution/promotion surfaces.
- Codex rebuttal addendum added in response to Claude's independent implementation position; accepted the handoff/checkpoint refinements while constraining brief reuse and rejecting parallel execution or promotion machinery.
