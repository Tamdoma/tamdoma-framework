# Review B: client-skill-verify

Date: 2026-11-18. Phase: check.review, initial blind review.
Base: `d96cde15e4dd56df4be5aad6db93b954631658f8`.
Reviewed head: `a3de967fb0ac7fe6bc267ae1083de2dd34acc426`.
Verdict: **fix**.

## Fixes

### F1 — Criterion 1 still fails outside the plan's narrowed file list

Criterion 1 covers every `SKILL.md`, `kit/` and `references/` file under `.claude/skills/`, allowing framework self-tests only in text scoped to the framework repository. The design's binding decision likewise says skill text a client run follows names no framework self-test command. Plan D9/C2 and the report's limitation do not satisfy that observable result.

Two live skill entry points retain the prohibited instructions:

- `.claude/skills/dev-cf-domain-purchase/SKILL.md:146` requires `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts`. Source: a satellite-network domain-purchase or account-status-report handoff reaches the skill's Validation Checklist. Consequence: completion still requires framework fixture tests rather than judging the run's artifacts. The target exists and imports the framework's domain-purchase implementation; this is an actual self-test, not a product validation command. P2's existing head log already records the violation.
- `.claude/skills/meta-create-extension/SKILL.md:122,153` tells an extension-definition run to execute `bun .claude/hooks/tests/test-extension-verify-gates.ts` after writing, then requires it in the checklist. Source: the whole-skill pipeline reaches Inline Verification after a clean definition. Consequence: the run is instructed to execute a nonexistent test path and cannot fulfill that completion requirement. Neither instruction is scoped to the framework repository. The existing P1/P2 patterns miss this `bun .../tests/test-*.ts` spelling, so their expected output does not prove the full criterion. The same instruction in `subroutines/finalize/write-definition.md:58` explains the routed path but is outside the criterion's named file classes and is not a separate requested expansion.

Evidence: `check review-b-remaining-self-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-load/client-skill-verify/implementation/check-review-b-remaining-self-tests-1794997885209-1537459.log`, read back with `akrogon log`. This was a read-only source/path listing, not execution of either skill or test. Excerpt:

```text
exists .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts
missing .claude/hooks/tests/test-extension-verify-gates.ts
exists .claude/hooks/tests/extension-verify-gates.test.ts
```

Required outcome: reconcile the plan/owned-path conflict with the locked criterion, remove the remaining unscoped self-test instructions from the criterion's file classes, and record current proof that includes the missed invocation spelling. Do not mark criterion 1 passed while recording a counterexample as a follow-on limitation. Any needed locked-design correction belongs to A under the repair split.

## Verification and contract review

- Read brief, design, plan, report, installed check-issue references and the design's standing-design source. Reviewed the entire eight-file diff, with a clean worktree at the reviewed head. All explicitly listed deletions match the plan. `write-satellite-content` still ends verification with `run-verification-gates.ts --handoff $ARGUMENTS`. The retained Leaf 9 command reads the config schema and is not a fixture test.
- Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, the changed skill/quickref sections and `.claude/workflow/skill-shape-contract.md`'s verification contract. Changed documented behavior is removal of framework self-test instructions from client skill execution. No `AREA.md` or index file changed, so no changed-area path listing applies.
- P1 head evidence: `check skill-verify-grep-p1: 0 implementation/check-skill-verify-grep-p1-1794997769963-1500794.log`, read back. Five remaining matches are explicitly framework-scoped. Plan C1's five-versus-two correction preserves the criterion's exception and design's unchanged-file list, so it is acceptable.
- P2 head evidence: `check skill-verify-grep-bun2: 0 implementation/check-skill-verify-grep-bun2-1794997769963-1500796.log`, read back. Its sole match is the domain-purchase counterexample in F1. Grep exit 0 means a match was found, not that criterion 1 passed. Read the planning P2 base log (`implementation/check-skill-verify-grep-bun2-1794997676736-1472046.log`), which records nine matches before deletion. No added or changed test needs a deliberate-break run because this is text removal under the design's explicit interpretation.
- P3 evidence: `check skills-scan: 0 implementation/check-skills-scan-1794997772717-1501213.log`, read back. No violations, shape findings, regressions, tracker orphans or scanner errors. The scanner checks skill structure, not the absence required by criterion 1.
- Required checks ran through `akrogon verify` on the reviewed head: `verify cheap: 0 implementation/check-cheap-1794997803071-1501564.log`, read back, and `verify leaf a3de967fb0ac7fe6bc267ae1083de2dd34acc426: green`. Verify record `c4d69ad6-b7b9-4b9b-86e0-b19c6dc572ee` binds the head and configured `bun run framework:verify:cheap` command, has status 0 and is not pending. No planned tests or runner configuration were changed, skipped or disabled. No stale proof from a pre-edit head was used for the edited skill text. No required-check rerun was needed.
- No implementation-time proof-command replacement is recorded. Planning's tightened P2 is the command implementation ran. Its coverage gap and weakened acceptance of a remaining hit are included in F1.
- `Test-Change:` trailers in `d96cde15e4dd56df4be5aad6db93b954631658f8..HEAD`: **none**. Compared all changed paths with `src/test-files.ts`; none is an existing test/fixture path. No test changes require a trailer or cited expectation change.
- No lesson lines were changed. No reusable Nits or operator actions. No covered live/paid operation was launched in this review, and no such operation is part of the plan's text-removal proof.

## Disposition

Request `check.repair` with verdict `fix` for F1. No code or locked artifact was edited during review.

## 2026-11-18 — check.repair

Read both initial reviews, the current brief, design, plan and implementation report. A reports no Fixes. B's F1 is the only open Fix. Head remains `a3de967fb0ac7fe6bc267ae1083de2dd34acc426`, the worktree is clean, and the eight-file implementation diff is unchanged.

No independent B-owned repair remains: F1 disputes plan D9/C2's recorded choice to accept criterion counterexamples as out of scope, and its resolution also needs corrected P2 proof rather than the planned expectation of one prohibited invocation. The check.repair rule reserves recorded model choices and needed proof-command corrections for A. No brief or design was changed, no commit was made, and no covered operation was launched. Existing evidence is unchanged, so no proof or full-check rerun was needed for this handoff. No operator actions or reusable Nits are open.

### Handed to A

- **F1** — Exceptions: recorded model choice and needed proof-command correction. Redo plan D9/C2's scope choice against criterion 1 and the concrete harm recorded in F1, reconcile the owned-path conflict without treating a remaining counterexample as a pass, and correct P2 using the existing `find`/`grep` tooling to include `bun .../tests/test-*.ts`; record the command correction and current proof in the implementation report. The existing head evidence identifies `dev-cf-domain-purchase/SKILL.md:146` and `meta-create-extension/SKILL.md:122,153`; no new proof machinery or live action is needed.

Disposition: request `check.fix` for A. F1 remains open pending A's repair and B's re-check.

## 2026-11-18 — check.review after check.fix

Prior reviewed base: `d96cde15e4dd56df4be5aad6db93b954631658f8`.
Prior reviewed head: `a3de967fb0ac7fe6bc267ae1083de2dd34acc426`.
Handed-off base: `d96cde15e4dd56df4be5aad6db93b954631658f8`.
Reviewed repair head: `4f6e0e841de39e7d9a1140eb4ab41c91333dcbcd`.
Verdict: **ready**. F1 resolved. No new Fixes, Nits or operator actions.

### Scope and F1 resolution

Computed the report's refresh range-diff through `akrogon run-check`: `check review-b-repair-range: 0 implementation/check-review-b-repair-range-1794998165317-1785161.log`, read back with `akrogon log`. The original commit is unchanged and only `4f6e0e841d` is added. No upstream commits or conflict resolutions need repair review. Reviewed the complete two-file repair diff and its surrounding skill instructions; the worktree is clean.

The domain-purchase fixture checklist item and both meta-create-extension test invocations are removed. Revised plan D9/C2 weighs F1's actual counterexamples and applies the criterion's named file classes instead of accepting known violations as a limitation. That resolves the recorded choice's contradiction with criterion 1 without changing the brief or design. The remaining subroutine reference was explicitly outside F1's requested file classes and is unchanged by repair.

Reopened the affected skill entry points and the skill-shape verification contract. The documented behavior changed only by removing the remaining self-test requirements. No AREA.md, index, test, fixture, runner configuration or lesson file changed in repair. `Test-Change:` trailers in the handed-off base..head: **none**; none is required for either repaired SKILL.md path under `src/test-files.ts`.

### Current proof

- P1: `check skill-verify-grep-p1: 0 implementation/check-skill-verify-grep-p1-1794998070350-1675134.log`, read back. The five surviving command lines are explicitly framework-scoped.
- Corrected P2: `check skill-verify-grep-bun3: 123 implementation/check-skill-verify-grep-bun3-1794998066832-1671064.log`, read back, contains no output. For the recorded find/xargs/grep command, grep's no-match status 1 becomes xargs status 123, the expected absence outcome, not a failed configured check. The report records that meaning explicitly.
- Proof-command correction accepted: the report and plan identify the old `/test/` pattern, the new `/tests?/` pattern and the missed plural-directory spelling. The searched file set and all other alternatives remain identical; every former match remains detectable and plural `tests/` paths are added. The earlier preserved nine-match base output supplies the existing removal evidence, and F1's preserved source listing supplies the plural-path counterexample. No existing case was skipped or disabled, no committed test was added, and the re-check rule requires no red run of the corrected command on the rejected head. Current zero-hit output and the repair diff close F1.
- P3: `check skills-scan: 0 implementation/check-skills-scan-1794998070482-1675136.log`, read back, reports empty violations, shape findings, regressions, tracker orphans and scanner errors. P1/P2/P3 were rerun after the repair commit; no pre-edit proof is being used for the edited skills.
- Required checks: verify record `36a68e93-ff08-4b60-9f65-f166a3eb3efc` binds the repaired head, configured `bun run framework:verify:cheap`, status 0 and `pending: false`. `verify cheap: 0 implementation/check-cheap-1794998111277-1677873.log`, read back; `verify leaf 4f6e0e841de39e7d9a1140eb4ab41c91333dcbcd: green`. No missing evidence or new concern requires another suite run. This handoff did not originate from a rejected merge, so no red-merge reproduction applies.

No covered live or paid operation was launched. No reusable Nit remains to record. Request `merge` with verdict `ready`.
