## 1. Goal
B F2: scope rendered-review IDs to the network.

## 2. Numbered acceptance criteria
1. Distinct real network preps cannot emit the same scratch path. Preserve next round/resume and per-id path contract.

## 3. Read-first list
Read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`. Read rendered-review prep script, current nextRound, its markdown output contract, and the new real fixture case.

## 4. Change list and needed interfaces
Wave 1, no prerequisite or shared test resources. Detached worktree `/home/ivan/.akrogon/worktrees/framework/per-batch-scratch-u3` created at `77a29f36bbcac897fbb930de86317777ff9727d9`. Own `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` and its `subroutines/phases/rendered-review-prep.md`. Use prefix `rendered-review-${networkId}` for both fit and create. At the existing per-network handoff directory count prior legacy filenames and new exact scoped filenames when calculating next round; avoid interpolating raw strings into regex, or escape with existing helper. Keep normal round sequence. No global emitter change or test edit. A will update old spelling expectations with actual output evidence.

## 5. Do-not, reasons and exceptions
Do not modify tests, unrelated paths, or lifecycle state. Existing frozen behavior remains; report any mismatch to A, who may revise this brief. Do not use `git stash` (shared across worktrees); if you need a WIP commit, use `git reset --soft 77a29f36bbcac897fbb930de86317777ff9727d9` before making the one scoped returned commit. No full checks or live calls. A owns criterion proof and fixture corrections.

## 6. Ordered steps
Trace the current path, make the scoped repair, run the named targeted test, and return one commit. Advisory: under 30 turns. Cite remaining known limits.

## 7. Commands
Install with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`. Run `akrogon run-check --name pbs-repair-u3 -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "rendered-review prep isolates scratch across networks"`. A owns final proof, not you.

## 8. Done-when, evidence and report
Return one scoped commit ID and write `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch/implementation/repair-report-u3.md`. Include the check line and read it with `akrogon log`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
