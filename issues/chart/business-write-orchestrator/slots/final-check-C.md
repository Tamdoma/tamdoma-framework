# Final check C: late-business-records

No disagreement. Checked 2026-10-21, tier better-than-training.

Each correction resolves its finding from leaf-review-C:

1. D1 resolved. Lane criterion 1 now seeds the prep dispatch completed blocked on a HALT and ends at a fresh prep dispatch admitted for the rerun. That matches completion behavior (`.claude/hooks/posttool/skill-completion.ts`, `HALT` branch of `blockedResult`) and the brief's own halt, lane, rerun procedure. The leaf no longer has to drive a full prep phase close with machinery it does not own.
2. D2 resolved. The no-phase, no-scope handoff identity is now carried as binding in the lane design, citing `resolveExplicitPhaseIdentity` and the `outside-blueprint` allow in `validatePhaseSequence`. I verified both in the previous round.
3. D3 resolved. The brief now bounds dispatch to phases where skill dispatch is admitted, naming user phases, checkpoint stops, and invalid extension selection. The checkpoint-stop clause is correct on the code: STOP status blocks all spawns until RESUME (`.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts`, rule header).
4. D4 resolved. The fork correction and team brief now add only the Phase 0 tree line and a Phase 1 required-information line to ecommerce, leave exit validation unchanged, and scope the agreement check to the Phase 0 tree of every website blueprint running `write-content`. Verified against source this round: national-brand Phase 1 to 1r validation requires only `business/info.md` and its Phase 1 section never asks for team (`.claude/workspaces/website/blueprints/national-brand-website.md`, Handoffs and Phase 1 sections), same as local-business checked last round. The check now passes on all three blueprints within the leaf's owned surface, and the deliberate break (ecommerce tree line removed) matches what the check enforces.

On B's held disagreement in the lane design (prove rerun prep consumes the new records): I cannot show it wrong on the code to leave it held. Prep consumption is model-run prose (`extract-unit-specs.md` team read and Step 2.9), with no mechanical prep runner in the repo, so A's reason for not taking it stands.

Both leaves are implementable as corrected.
