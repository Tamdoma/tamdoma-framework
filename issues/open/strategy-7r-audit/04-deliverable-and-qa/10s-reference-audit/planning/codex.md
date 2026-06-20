# Position

The planning brief is directionally correct: this leaf should prove the strategy machinery by producing one canonical reference 7R audit, then promoting that approved pack to shared deliverables. I would tighten the plan around the live execution contract rather than treating the audit as a freeform authored document.

The most important correction is vocabulary: the runnable blueprint is `seven-r-audit`, while the deliverable root is `audit/7r-audit`; the plan should preserve that distinction so the executor selects the right blueprint and verifies the right output path (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`). The blueprint itself runs through 21 phases, with `test-audit-7r` owning producer scopes, `test-verify` owning substrate and report coverage checks, `report-review` staying manual, and `promote` running only after approval (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`).

I recommend keeping this leaf as an execution-and-artifact issue: activate the `strategy` workspace, select the `seven-r-audit` blueprint, feed it a minimal recorded reference brief, run the canonical scope sequence, verify the report, capture operator approval, then let the `promote` scope declare shared ownership. The execution should not change the libraries, blueprint, or `test-audit-7r` skill unless it exposes a blocking defect that must be sent back to the owning upstream leaf (`.claude/skills/test-audit-7r/SKILL.md`).

The reference brief should be synthetic but realistic unless the operator supplies a client brief at execution time. That is safer than waiting for a live client because this issue's purpose is to prove the reusable pipeline and create a reference artifact, not perform commercial discovery. The brief must be saved and passed through `client_brief_path`, because the intake subroutine requires it and the run spine forbids invented or placeholder audit data (`.claude/skills/test-audit-7r/subroutines/r0/record-intake.md`, `.claude/skills/test-audit-7r/libraries/run-spine.md`).

Promotion needs extra precision. The promoting subroutine declares the approved run directory as shared-owned, but the infrastructure promotes at the `audit/7r-audit` name level, not per individual client slug. That is acceptable for this first single reference run, but it means the plan should require one stable reference slug and should not imply future per-client promotion is already handled by the shared-promotion infrastructure (`.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`, `.claude/hooks/infrastructure/shared-promotion.ts`).

# Recommended Direction

Use the blueprint path as the proof surface. The executor should first ensure the strategy workspace runtime exists, then select `seven-r-audit`; `admin-activate-workspace` owns workspace runtime setup and `admin-select-blueprint` owns blueprint state selection, so this leaf should reuse those existing controls instead of creating alternate state or ad hoc directories (`.claude/skills/admin-activate-workspace/SKILL.md`, `.claude/skills/admin-select-blueprint/SKILL.md`).

For the actual audit run, use a deterministic reference slug such as `reference-7r-audit` unless the operator supplies a different slug. Store the source brief under the strategy workspace planning or deliverable area, then pass that path into the intake phase. Every subsequent phase should write only its scoped audit part under `.spec/workspaces/strategy/deliverables/audit/7r-audit/<client-slug>/`, following the scope dispatch table in `test-audit-7r` (`.claude/skills/test-audit-7r/SKILL.md`).

The run should follow the blueprint sequence exactly:

- R0 intake, harvest, recon, sweep, keywords, and substrate.
- R0 substrate verification before R1.
- R1 Reach, then R2 Relevance, R3 Relatability, R4 Manifesto, and R4 Identity.
- R5 Nurture, R5 CRM, R6 Reliance, R7 PR, and R7 Audit.
- Report build, report coverage verification, manual report review, and post-approval promotion.

The verification standard should be concrete: every expected producer file exists, every file has real findings or explicitly labeled evidence gaps, the report covers the complete R0-R7 run, and promotion leaves the shared deliverable tracked by git. The current `.gitignore` ignores `.spec/shared/*` except the infrastructure deploy account path, so this issue must add a narrow exception for the reference audit shared path when the promoted artifact is ready to commit (`.gitignore`).

# Risks

- **Blueprint name drift:** Calling the blueprint `7r-audit` in execution instructions can send the executor to the deliverable path instead of the live blueprint file. Use `seven-r-audit` for blueprint selection and `audit/7r-audit` for deliverable roots (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`).
- **Synthetic brief under-specification:** A too-thin reference brief will force broad `unknown - to gather in R0 intel` labels and weaken the reference artifact. The brief should be concise but include enough brand, audience, offer, proof, market, and goal context to exercise R0 and the downstream stages (`.claude/skills/test-audit-7r/libraries/run-spine.md`).
- **Bypassing the machinery:** Directly authoring the final report would create a pretty artifact without proving the pipeline. Any direct subroutine execution should only be a controlled fallback that mirrors the blueprint phase order and handoff requirements, not the default path (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`, `.claude/skills/test-audit-7r/SKILL.md`).
- **Promotion granularity surprise:** Shared promotion currently resolves to the deliverable name root, `audit/7r-audit`, and can short-circuit later runs once that root exists. This is fine for this canonical reference, but future per-client shared references would need a skill-owned promotion pattern beyond this issue (`.claude/hooks/infrastructure/shared-promotion.ts`).
- **Gitignore false success:** Promotion can move or create the shared directory while git still ignores the artifact. Acceptance must include `git ls-files` or equivalent tracking verification for the promoted reference path (`.gitignore`).

# Simpler Alternative

If the orchestrator path is blocked by missing runtime state or tooling that is outside this leaf's ownership, the smallest acceptable alternative is a scripted or manual handoff sequence that invokes the same `test-audit-7r` scopes in the same blueprint order, writes the same run path, uses the same recorded `client_brief_path`, runs the two `test-verify` coverage checks where the blueprint says they belong, and still requires manual report approval before promotion. That alternative should be recorded as a deviation in the execution log, because it proves the skill/run contract but not the full blueprint orchestration path (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`, `.claude/skills/test-audit-7r/SKILL.md`).

# Checklist

- [ ] Update the implementation brief to distinguish blueprint name `seven-r-audit` from deliverable root `audit/7r-audit`.
- [ ] Choose and record one stable reference `client_slug`.
- [ ] Create or record a synthetic-but-realistic reference brief unless the operator supplies one.
- [ ] Ensure the `strategy` workspace runtime exists through the existing activation path.
- [ ] Select the `seven-r-audit` blueprint through the existing blueprint selection path.
- [ ] Run the blueprint phases in canonical order without skipping checkpoints.
- [ ] Confirm `test-audit-7r` receives `scope`, `client_slug`, `run_path`, and `client_brief_path` where required.
- [ ] Confirm every producer output lands under `.spec/workspaces/strategy/deliverables/audit/7r-audit/<client-slug>/`.
- [ ] Confirm R0 substrate verification runs before R1.
- [ ] Confirm report coverage verification runs before manual report review.
- [ ] Capture manual report approval before `scope=promote`.
- [ ] Confirm promotion declaration uses `ownership: shared`.
- [ ] Confirm the promoted shared deliverable exists under `.spec/shared/deliverables/audit/7r-audit/`.
- [ ] Add only the narrow `.gitignore` exception needed to track the reference deliverable.
- [ ] Verify the shared reference deliverable is visible to git.
- [ ] Preserve upstream libraries, blueprint, and skill files unless a blocking defect is explicitly escalated to the owning issue.
- [ ] Record any orchestration deviation as a bounded execution note, not as a new default path.

## Rebuttal Addendum

Claude's independent position should materially change the synthesis in one place: the `.gitignore` exception is not just a final tracking cleanup, it is a pre-promote prerequisite. My initial position already required a narrow exception and git tracking verification, but Claude is right that sequencing matters because `.gitignore` currently ignores `.spec/shared/*` except the infrastructure deploy-account path, while `shared-promotion.ts` moves the untracked workspace deliverable with `fs.renameSync` and then runs `git add -A` against the shared root (`.gitignore`, `.claude/hooks/infrastructure/shared-promotion.ts`). If the shared audit path is still ignored at that moment, the promotion can look operationally successful while failing the issue's tracked-reference acceptance goal.

I would incorporate Claude's clean pre-run check as well. Because the promotion infrastructure derives the shared root at the deliverable-name level, `audit/7r-audit`, and can report an already-promoted state when the shared root or forwarding marker exists, the implementation plan should require checking for an existing `.spec/shared/deliverables/audit/7r-audit/` and a stale workspace `promoted-to.txt` before the reference run reaches `promote` (`.claude/hooks/infrastructure/shared-promotion.ts`). That keeps the first canonical reference from accidentally validating a no-op promotion.

I would not turn Claude's orchestrator/canonical-spawn-lane framing into a separate new implementation surface. It is the right execution lane, and the orchestrator contract confirms Blueprint mode should activate the workspace, write handoffs, and spawn the skill through the canonical lane (`.claude/workflow/orchestrator.md`). But the implementation plan should still keep the bounded fallback I named: if runtime machinery is blocked by a setup issue outside this leaf, manually invoking the same scope sequence can prove the skill/run contract, while clearly recording that it did not prove full blueprint orchestration (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`, `.claude/skills/test-audit-7r/SKILL.md`). That fallback should remain secondary and should not be allowed to hand-assemble an audit pack, because that would fail the leaf's end-to-end proof intent.

For synthesis, I would merge the positions this way: use the blueprint-first execution path from both consultants; adopt Claude's pre-promote `.gitignore` ordering and clean-state guard; keep Codex's terminology corrections around `seven-r-audit` versus `audit/7r-audit`; keep the synthetic-but-realistic reference brief default; and make acceptance require `report.md`, non-placeholder R0-R7 parts, manual report approval, actual shared promotion, and a non-empty `git ls-files` result for the slug-scoped shared reference pack (`.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`, `.claude/skills/test-audit-7r/libraries/run-spine.md`, `.gitignore`).

### Rebuttal Of Rebuttal

Claude's rebuttal-of-Codex mostly lands as clarification rather than conflict. I accept the sharper wording that the `.gitignore` exception is a hard pre-promote gate, not a detect-after-promote cleanup, because the live promotion path moves an untracked workspace directory with `fs.renameSync`, writes promotion metadata and a forwarding marker, then runs `git add -A` against the shared root (`.claude/hooks/infrastructure/shared-promotion.ts`, `.gitignore`). The synthesis should say this plainly: choose the reference slug first, add the narrow layered exception before `promote`, then use `git ls-files` only as verification that the precondition worked.

I also accept Claude's correction that the already-promoted short-circuit can affect this very run, not only later runs. The blueprint's promotion-granularity note and `promoteSharedDeliverableForHandoff` both operate at the `audit/7r-audit` name root, so a stale `.spec/shared/deliverables/audit/7r-audit/` directory or workspace `promoted-to.txt` marker from an aborted attempt could make the reference promotion report already-promoted before this leaf has actually proved a clean run (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`, `.claude/hooks/infrastructure/shared-promotion.ts`). The synthesis should make clean pre-run state a setup checklist item, not a future-run note.

Where I would keep a boundary is the fallback language. Claude's revised position now matches the useful distinction: reject hand-authored audit packs, but allow a documented deviation only if it still invokes the real `test-audit-7r` scopes in blueprint order with the same `client_brief_path`, `run_path`, `test-verify` gates, report review, and promote contract (`.claude/workflow/orchestrator.md`, `.claude/skills/test-audit-7r/SKILL.md`, `.claude/skills/test-audit-7r/libraries/run-spine.md`). That fallback proves the skill/run contract but not full orchestration, so it belongs behind an explicit "only if canonical spawn/orchestrator machinery is blocked outside this leaf" condition.

No new decision fork remains for the operator. The merged plan should adopt Claude's sequencing and clean-state corrections, retain Codex's terminology and bounded-fallback language, and require the saved brief path because `r0/record-intake` treats `client_brief_path` as required and the run spine forbids invented or placeholder audit content (`.claude/skills/test-audit-7r/subroutines/r0/record-intake.md`, `.claude/skills/test-audit-7r/libraries/run-spine.md`).

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Codex independent planning position added from the planning brief and live strategy blueprint, skill, promotion, and gitignore surfaces.
- Codex rebuttal addendum added after reading Claude's independent planning position; accepted pre-promote gitignore sequencing and clean-state checks while preserving the blueprint-first proof path.
- Codex rebuttal-of-rebuttal addendum added after reading Claude's rebuttal; confirmed no remaining decision fork, tightened pre-promote gitignore sequencing, clean-state setup, and scope-faithful fallback boundaries.
