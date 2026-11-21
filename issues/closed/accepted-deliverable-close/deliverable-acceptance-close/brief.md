# Brief: deliverable-acceptance-close

## What

Change `.claude/hooks/posttool/posttool-core.ts` (`evaluateVerificationDisposition`) and `.claude/hooks/infrastructure/deliverable-verification.ts` (`runDeliverableVerification`, `recordDeliverableOutcome`) so that:

- when every deliverable-verification problem the run just recorded for this dispatch is accepted-current under `residueDisposition`, and there is at least one, the completion is not blocked: it runs shared promotion and returns the normal result, so the existing verdict, `stampVerifiedUnits`, freeze, step commit, progression and `finalizeDispatchRecord` run unchanged (A,B,D);
- every deliverable problem carries `bindings`: `bindings.attempt` always, and `bindings.artifacts` holding the repo-relative path of the regular file the verification scan actually read (under an output root or a promoted root) with its sha, or `{}` when no regular file exists; the binding is computed in one place from the verification result, so the completion path and checkpoint Approve (`deliverableRefusal` in `.claude/hooks/userprompt/userprompt-controls.ts`) store the same object (A,B,D).

Observable outcome: after the operator accepts every `checker:deliverable-verification:*` problem of a dispatch, the printed `recheck-completion.ts` command closes the step with promotion and the step commit; an acceptance no longer covers changed, deleted or newly created bytes at the same path.

## Why

On Korvat the operator accepted all three deliverable problems of `development-page-assembly-finalize`, and the printed recheck still ended in VERIFICATION_FAILED, because the completion path is the one reader that never asks about acceptance; the only way forward, `advance-phase.ts --from`, skipped the step commit (`held: outputs never frozen — 15 paths`) and shared promotion, which `residue-triage.md` warns against. Once acceptance lets a completion commit and promote, an acceptance with no byte binding would also commit a rewritten file that still fails.

## Done-criteria

1. #763 Expected behavior: a dispatch whose only failure is deliverable-verification problems, every one accepted through `record-residue-acceptance.ts`, closes when the printed `recheck_command` runs: on an ordinary phase the recheck succeeds, the step's eligible files are committed once and the walk advances to the next phase; on a final-step or checkpoint phase, where the record survives, it is stored `passed` with its `verified_units`; shared output is promoted (A,B,D; B F4). Proof: own hook test driving the printed command (`promotion-recheck.test.ts` boundary).
2. The recheck still blocks VERIFICATION_FAILED in each of these cases (door's, forks/deliverable-excuse.md): one of two problems accepted; a new failing path after the acceptance; an unrun (`unknown`) check; the phase re-entered after the acceptance; an accepted existing file whose bytes changed and still fail; an accepted existing file that was deleted; an accepted missing file that now exists and still fails. Proof: own hook test.
3. A recheck of the same handoff (same path, id and `inputs_sha`) over unchanged bytes keeps the answer and closes without a second acceptance; a placeholder failure on an output found under an output root binds a path that resolves, so its acceptance closes the recheck (door's, D K1). Proof: own hook test.
4. At a checkpoint phase with shared output, an excused completion whose accepted file is missing is followed by an Approve that is accepted with no second answer; for an accepted existing file that promotion moved to the shared root, Approve refuses naming that problem and one fresh acceptance clears it (door's, narrowed after leaf review B F1, D A1). Proof: own hook test at the `userprompt-deliverable-gate.test.ts` boundary.
5. The excuse leaves shared promotion's own result in charge: when `promoteSharedDeliverableForHandoff` fails for the tree, the completion still blocks with that promotion failure (door's, B F1). Proof: own hook test.
6. With a required artifact missing and only leftover problems accepted, the recheck still names that path and leaves the phase in place (door's, D R2). Proof: the existing promotion-recheck case for a missing required artifact.
