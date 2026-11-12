# Review B: inline-dispatch-finish

Date: 2026-11-12. Phase: initial check.review. Verdict: **fix**.

Base: `7ec8aee5c611c79d6dd9c54d89651bce50afc6b7`.
Reviewed head: `15120b28490c16e033ffc16954db71605fc3b387`.
The worktree was clean and stayed at that head. Reviewed the whole diff, brief, design, plan and report independently without reading the peer review.

## F1 — Fix: recheck bypasses the pinned host-inline completion guard

Location: `.claude/hooks/scripts/recheck-completion.ts:906-938`, especially `isInlineSkill(dispatch.skill) || dispatch.forked === false`.

**Realistic source:** a registered `context: fork` skill that the host runs inline, explicitly preserved by the brief and design K4/L4 and exercised by the existing pinned-inline posttool tests. The real posttool stamps `forked: false` on its receipt-less response and stores `pending_inline_completions`, leaving the dispatch unclaimed until its transcript interval closes. An operator invokes the existing `recheck-completion.ts --step <skill>` recovery command after the log lands. The new advance-phase hints also advertise recheck for open records without restricting them to registry-inline skills.

**Trace:** posttool stamps false → pinned deferral → recheck eligibility admits the unclaimed record → `inlineAttempt` claims it → `completeDispatchResult(..., { recheck: true })` receives no `effortEvidence`. At `skill-completion.ts:215`, this skips `recordEffortEvidence`; at line 384, null effort is eligible. The dispatch passes without proving its required model/effort or waiting for the inline interval to close. Its pending reconciliation entry survives.

**Consequence today:** recovery can close and commit a still-pending pinned run without the evidence its ordinary completion requires. Blueprint completion can consequently progress early. This breaks the brief's unchanged forked/pinned contract and criterion 5's defer-then-complete-once outcome. Plan D2's broadened predicate does not override that locked requirement.

**Boundary proof:** a disposable copy of the existing posttool test harness copied the real `dev-build-astro/SKILL.md` into its temporary project, seeded its pinned admission using `openPinnedWindow`, and drove the actual posttool with a receipt-less Skill response and a caller transcript containing only the tool result. It stored one pending entry and left the record unclaimed. After writing a DONE/complete log, the actual recheck returned:

```text
recheckStatus: 0
recheck-completion: step 'dev-build-astro' completed
completion: passed
evidence: []
pending: ["review-pinned-inline:review-call"]
```

The same probe using the base revision's recheck script, importing unchanged current dependencies, returned status 1, `refused: no caller transcript on record`, and left the record uncompleted. This isolates the new routing.

Kept evidence, read back with `akrogon log`:

- `check review-b-pinned-inline: 0 implementation/check-review-b-pinned-inline-1794502415481-1017645.log`
- `check review-b-pinned-base: 0 implementation/check-review-b-pinned-base-1794502495156-1023494.log`

These diagnostic tests assert the observed difference, so their runner exits are green while the head observation proves the defect. They are not acceptance proofs.

**Required repair:** confine the evidence-free route to registry-inline skills, or preserve existing pinned reconciliation/evidence obligations for host-inline fork skills. Add a regression at the posttool-to-recheck boundary that refuses completion while the pinned interval remains unverified. Existing next-Skill reconciliation tests do not exercise this recovery action.

## N1 — Nit: no retained evidence for the planned hooks:verify run

The plan names `bun run hooks:verify`, but the report, leaf logs and timing rows contain no completed run. `framework:verify:cheap` does not include `hooks:selftest` or the whole hooks:verify chain. The report also corrects test paths to `./.claude/...`, after an initial filter matched no files, without a separate proof-command correction record.

Deferred because the corrected current run demonstrably executed all seven changed test files with 295 passes, and no brief criterion relies solely on the additional whole suite. No runner configuration changed and no planned test was disabled. Promote if a criterion lacks proof or the omitted suite exposes an attributable failure. Do not claim hooks:verify ran. The path correction is equivalent: the same seven files/cases ran, with the initial diagnostic and final test-file headings explaining the necessary `./`.

## N2 — Nit: shared lifecycle prose omits inline Return completion

Reviewed the changed SKILL.md Returns and unchanged behavior pages reached through `docs/reference-index.md`, the relevant AREA files, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/docs/validation.md` and `.claude/docs/phase-lifecycle.md`.

The Returns correctly name recheck. The invocation contract still describes fork-only execution and posttool-owned completion. Validation prose only names PostToolUse/reconcile window closure. Neither describes the new registry-inline Return boundary, contrary to the plan's claim that no agent/human doc is affected.

Deferred because the affected skills carry their own working Return command and no actual consumer failure was traced to the shared prose. A consumer following it and failing to finish an admitted inline dispatch would promote this to a Fix. No AREA.md changed, so the changed-AREA path-listing rule does not apply.

## Verification and criteria audit

- Read `implementation/check-plan-red-inline-1794502116326-975184.log` through `akrogon log`: 11 intended red cases on the pre-product tree. The preceding `...1794502105499-975057.log` is a no-matching-tests invocation, not product proof.
- Read `implementation/check-impl-criteria-1794502260276-989363.log`: 295 pass, 0 fail across all seven changed test files on the final rebased head, including the last admin-mini-blueprint change. C1-C4 main outcomes and kept C5 happy paths pass. F1 identifies the missing C5 recovery case.
- Read `implementation/check-plan-green-final-1794502152394-981824.log`: hooks:typecheck passed. Read `implementation/check-cheap-1794502282767-994581.log`: configured cheap checks ended green and identify the reviewed base/head. No required red check or known-red judgment encountered.
- Additional concern: other posttool/recheck consumers and fixture classification. Ran the three unchanged files `stop-excluded-worker.test.ts`, `session-lease-replay.test.ts` and `phase-advance-replays.test.ts` through `akrogon run-check --name review-b-neighbors -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test ./.claude/hooks/tests/stop-excluded-worker.test.ts ./.claude/hooks/tests/session-lease-replay.test.ts ./.claude/hooks/tests/phase-advance-replays.test.ts'`. Result: 89 pass, 0 fail. Read back `check review-b-neighbors: 0 implementation/check-review-b-neighbors-1794502504306-1021039.log` with `akrogon log`.
- No paid calls, model launches, live operations or applicable grants. Every review run printed a completed check line. Review proof projects and temporary scripts are cleaned up before handoff.

## Test-Change trailer audit

Applied the installed akrogon `src/test-files.ts` path rule. All seven changed existing test files have trailers in `5db5bfa461`. The later `15120b2849` also covers its posttool test change. No existing test or assertion was deleted.

- `.claude/hooks/tests/posttool-skill.test.ts`: new inline handoff/positional/notice cases and real-skill fixture, accepted against C1/L5. The later trailer cites once-landed admin-mini-blueprint coverage, accepted against the design and landed file.
- `.claude/hooks/tests/lost-receipt-replay.test.ts`: inline replay and TTL cases, accepted against C2/C4 and K1-K3/L2-L3/L6.
- `.claude/hooks/tests/phase-advance-decisions.test.ts`: open-record plain/checkpoint hints, accepted against C3/K5/L1.
- `.claude/hooks/tests/hook-state.test.ts`: context: fork fixture correction preserving posttool completion, accepted against its existing completion scenario and C5.
- `.claude/hooks/tests/declared-output-window.test.ts`: context: fork fixture corrections, accepted against existing admission/window scenarios and the registry-based inline distinction.
- `.claude/hooks/tests/gate-runs-outside-hooks.test.ts`: context: fork and pin fixture corrections, accepted against existing gate admission/consumption scenarios and C5. No assertion changed.
- `.claude/hooks/tests/promotion-recheck.test.ts`: context: fork fixture correction, accepted against existing promotion completion/recheck scenarios and C5.

## Operator actions

None.

## Disposition

Request check.repair with verdict fix for F1. N1/N2 do not block. No code edits or commits during review.

## 2026-11-12 check.repair

Starting head: `15120b28490c16e033ffc16954db71605fc3b387`. Repaired head: `42d63f4426`. Read both initial reviews and re-read the skill, references, brief, design, plan and report. No design change, live operation, operator action or delegation was needed.

### B-F1: product repair and regression

- `52132ffd17` adds the single reproduction test in `posttool-skill.test.ts`, with a Test-Change trailer citing B-F1's real pinned host-inline source and criterion 5. It drives the actual posttool and recheck using the real dev-build-astro frontmatter. On the rejected product, recheck returned 0 and passed the dispatch while its interval remained pending. The new expectation requires refusal and checks that the claim, completion, pending entry, output window and evidence remain untouched.
- Red proof: `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1794502794424-1035342.log`. Read back with `akrogon log`: 23 pass, exactly the new reproduction fails because recheck returned 0 instead of 1. The reproduction was committed before the fix.
- `4e36f0330b` restricts `inlineAttempt` to `isInlineSkill(dispatch.skill)`. Both the deferred bypass and the evidence-free completer branch now use that registry fact. Searched the script's `inlineAttempt`/`forked === false` uses: no second broadened route remains. The brief's forked/pinned invariant already supplies the distinction, so no extra guard or fallback was added. One dated implementation note records the correction to plan D2.
- Green proof written by A: `check repair-b-criteria: 0 implementation/check-repair-b-criteria-1794502961076-1049270.log`, read back with `akrogon log`. The planned posttool-skill, lost-receipt-replay and phase-advance-decisions files ran after the final source/header changes: **178 pass, 0 fail**. This includes the new regression and the existing inline, killed-run, next-Skill pinned reconciliation and phase/refusal proofs. B wrote no other test.

### A-F1: lifecycle documentation repaired

`42d63f4426` updates the invocation contract, posttool header and recheck header named by A, and aligns validation's output-window paragraph with that same completion boundary. This also resolves B-N2.

Before: the invocation contract said the skill runs in a fork and posttool runs gates/advances unconditionally; the posttool header claimed universal completion; the recheck header said every unclaimed record takes the fork route. Validation described only PostToolUse/reconcile closure.

After: the invocation contract identifies the context-based execution choice, names the registry-inline Return command and its phase/skill selectors, and distinguishes pinned fork-context reconciliation. The headers describe that same distinction. Validation states registry-inline Return recheck closure. Read back the changed text and compared it with both live routes. No prose assertion test was added. `git diff --check` passed.

### Verification and remaining acceptance failure

- Full seven-file planned targeted run: `check repair-b-f1-green: 1 implementation/check-repair-b-f1-green-1794502848506-1039466.log`, read back with `akrogon log`. **295 pass, 1 fail**, solely `t8a-recheck: a blocked claimed record replays through gates executed by recheck-completion` in `gate-runs-outside-hooks.test.ts:748`. This is a causal result of restoring fork evidence requirements, not an unrelated red needing a retry/base comparison.
- That fixture was changed by the implementation from unpinned to `context: fork` plus model/effort. Its `admitPlain`/posttool path provides no transcript, so completion records an unverified-effort deferral. The repaired recheck executes and stamps both missing gates successfully, then correctly refuses the deferred fork replay with `no worker transcript or agent on record`. The test still expects exit 0. Its existing gate execution/binding assertions pass. The old broad inline route hid the mismatch by skipping effort evidence.
- `check repair-b-typecheck: 0 implementation/check-repair-b-typecheck-1794502963371-1051359.log`, read back with `akrogon log`: `bun run hooks:typecheck` passed after the final edits.
- The 178-test green run is evidence for its three files, not a replacement for the failed seven-file run. B-N1's missing hooks:verify evidence remains explicit. No full hook suite or configured check receipt is claimed for the repaired head. The handoff to check.fix runs neither akrogon verify nor merge_checks, as the skill requires.
- All dependency-using runs first used the configured frozen install under the git-path install lock. Every run printed its final check line. Temporary test projects were cleaned by the harness; the owned hc test terminals were removed. The worktree is clean and all product changes are committed. No operator actions remain.

### Handed to A

- **B-F1 acceptance / t8a:** correct the existing gate-run test's expectation or fixture contract so it proves gate execution without allowing a pinned fork dispatch to pass without effort evidence. This meets the skill's explicit **test expectation correction** exception. Use the existing gate test and its transcript/fork helpers, retain its gate execution and attempt-binding checks, and rerun the planned seven-file command on the corrected head. No proof machinery is missing. B leaves this existing test untouched.

Destination: check.fix. Both product/doc Fixes have commits; acceptance remains red until A resolves the test contract. Remaining Nits are not promoted or repaired as extra work, and no merge is requested.

Handoff guard: the first check.fix move required citations for the frozen product files as well as test paths. Added the requested Test-Change trailers citing A-F1/B-F1 to the documentation commit. Only its message changed; the verified tree is unchanged.

## 2026-11-12 check.review after check.fix round 1

Verdict: **nits**. No blocking findings remain and no defect introduced by the repair was found.

Reviewed base: `84e53c1e1155a4732934e5d063b4f9b9cc8bcd15`. Reviewed head: `be597f3f52ada2bbd75a888b28b9884eb3e87676`. Worktree clean. This pass reviews the repair, not upstream's added issue records.

### Rebase and repair scope

Computed the report's ranges independently with `akrogon run-check --name recheck-b-range -- git range-diff 7ec8aee5c611c79d6dd9c54d89651bce50afc6b7..15120b28490c16e033ffc16954db71605fc3b387 84e53c1e1155a4732934e5d063b4f9b9cc8bcd15..be597f3f52ada2bbd75a888b28b9884eb3e87676`. Read back `check recheck-b-range: 0 implementation/check-recheck-b-range-1794503292034-1073875.log` with `akrogon log`.

All three original implementation commits are equal after rebase. Four additions comprise the repair: `72b8778185` (B regression), `33071b1808` (B route fix), `2d0ba19de9` (B docs), and `be597f3f52` (A gate fixture correction). The rebased B handoff has the same `.claude` tree as `42d63f4426`. A's only additional code diff is the gate test fixture, so no conflict resolution or unrelated product change needs review.

### Earlier findings resolved

- **B-F1:** live recheck still selects the evidence-free path only with `isInlineSkill(dispatch.skill)`. The regression using real dev-build-astro frontmatter is retained and green. Pinned host-inline attempts cannot claim or finish through this route while pending.
- **A-F1 / B-N2:** read back the invocation contract, validation paragraph and both hook headers. They distinguish registry-inline Return completion from fork-context worker completion and pinned host-inline reconciliation. No additional documented behavior changed in A's fixture repair.
- **B-F1 acceptance / t8a:** A replaces the transcript-free pinned setup with the existing `forkDispatch`, successful handback receipt and real SubagentStop. The record is genuinely claimed and blocked on missing gates before recheck. Both gate execution and attempt-binding assertions remain, and the final exit-0 assertion is retained. The fixture pin is medium, matching its existing worker transcript. This repairs the setup rather than bypassing effort evidence or weakening the gate assertion. Accepted against the brief's unchanged forked/pinned contract and the explicit handoff.

### Current verification and trailers

Read back `implementation/check-checkfix-criteria-1794503215455-1057305.log` through `akrogon log`: **296 pass, 0 fail**, all seven planned test files, including the new pinned recheck regression and corrected t8a. The report's 295 count is a harmless summary typo. The log and timings show the current complete run after the final test/helper change. No planned test was removed, skipped, filtered or disabled by the repair.

Read back `implementation/check-cheap-1794503246331-1062403.log`: configured cheap checks are green, with the reviewed base/head in the schema-version check. This supplies current typecheck and configured-check evidence. No new test run was needed during this re-check because current retained proof covers the entire changed input set. The prior B reproduction's red and green logs remain valid; A's change corrects the fixture contract and adds no product repair needing a separate red-before proof. No rejected merge run preceded this pass.

New repair trailers, in addition to the seven original-file trailers already audited above:

- `72b8778185`: `Test-Change: .claude/hooks/tests/posttool-skill.test.ts` cites B-F1's pinned host-inline source and criterion 5. Accepted: adds the retained reproduction without changing old expectations.
- `2d0ba19de9`: frozen-file trailers for `.claude/hooks/posttool/posttool-skill.ts` and `.claude/hooks/scripts/recheck-completion.ts` cite A-F1's headers and B-F1/criterion 5. Accepted: only documentation and the separately committed route correction.
- `be597f3f52`: `Test-Change: .claude/hooks/tests/gate-runs-outside-hooks.test.ts` cites the handoff's evidence requirement. Accepted against the real fork/handback/stop helpers and matching transcript pin. All prior gate result/binding expectations remain.

### Remaining Nit and disposition

**B-N1 remains non-blocking:** no retained hooks:verify run exists, and configured cheap checks are not that suite. The current criterion proofs and required checks are independently green. Preserve the prior promotion bar rather than adding a new whole-suite gate. Recorded the reusable reporting judgment in the registered akrogon checkout's `learnings/LESSONS.md` and `learnings/history/2026-11-12-check-evidence-scope.md`, after checking the active list for the same mechanism. These edits are left uncommitted for the operator. This is a judgment lesson, so it requires no seed report. A's TTL-fixture and comment-count Nits remain local informational observations, not additional work.

No operator actions, paid/model/live activity, abandoned captures, branch edits or review commits. No AREA.md changed in the repair. Request merge with verdict nits.
