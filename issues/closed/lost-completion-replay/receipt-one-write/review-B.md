# Review B: receipt-one-write

Date: 2026-11-02. Phase: check.review. Verdict: **fix**.

Base: `a151e5e005bb731ae7f14b6076ff0f65aa5c606e`.
Reviewed head: `e6ce226ac777292d7afe410490db9573d43e1e61`.

Reviewed the whole five-file diff against brief, design, plan and implementation report. Initial review was blind. No product files changed and no commits made.

## Fixes

### F1: Bind the worker before lifecycle pruning can delete its evidence

Location: `.claude/hooks/infrastructure/hook-state-tracking.ts:756`, in the newly exported `bindDispatchAgentInState`.

The helper calls `pruneSkillDispatches` before assigning `agent_id`. That calls `pruneAgentLifecycle`, whose retention roots include only already-bound dispatch identities and fresh ledger entries. An unbound worker's expired ledger can therefore disappear immediately before this write makes it reachable.

Realistic source and trace: a long-running blueprint Skill can have a retained admission record but no bound worker identity until its receipt arrives. `subagentstart-lifecycle.ts:26` records the worker start, and `lifecycle-posttool.ts:55` records its background Agent launches. When those entries age past the one-hour TTL and the receipt precedes the worker's stop, `posttool-skill.ts:132` calls the new receipt writer, which calls this helper before storing the worker identity. The next `subagentstop-skill.ts:93` judges the stop against the now-empty ledger. Receipt-before-stop is a supported live ordering, also exercised by existing completion test 2a. Delayed recovery of a lost receipt is the other expressly intended consumer of this exported helper.

Consequence today: the receipt writer can erase the record of an unfinished child, so the next worker stop becomes terminal instead of suspended. Separately, calling the exported helper for an old completed worker deletes its terminal evidence while returning `bound`. This defeats the safe shared helper that this leaf must deliver to lost-receipt-replay.

Contract hit: design's 2026-11-02 correction explicitly requires no pruning before the recovered agent identity is written, and this leaf's architecture repeats, “No prune runs before the bind writes the agent id.” Plan D2's verbatim extraction retained the conflicting old ordering. The existing behavior predates this leaf, but the newly exported helper fails an explicit requirement of this leaf.

Evidence: two isolated probes used the real admission/start/launch/stop recorders with their supported time arguments, then the exported helper or receipt writer. No raw ledger fixture was injected. Both temporary project roots were removed in `finally`.

- `check review-B-bind-retention: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lost-completion-replay/receipt-one-write/implementation/check-review-B-bind-retention-1793649751027-4155586.log`: old terminal ledger exists before bind, then `status=bound`, `ledger_retained=false`.
- `check review-B-receipt-terminal-retention: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lost-completion-replay/receipt-one-write/implementation/check-review-B-receipt-terminal-retention-1793649802010-4156485.log`: before receipt, `suspended` with `child-not-terminal`; after receipt, `bind=bound`, `ledger_retained=false`, next recorded stop `terminal` with no conditions.
- `check review-B-launch-source: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lost-completion-replay/receipt-one-write/implementation/check-review-B-launch-source-1793649782845-4156103.log`: live producer and consumer trace above.

Required repair: preserve the worker's lifecycle evidence until its bound identity roots retention, while keeping existing bind selection/rejection and public wrapper contracts. Add a regression at this boundary covering expired worker/child evidence. This needs no edit to `recheck-completion.ts`.

## Verification

Read back the implementation logs with `akrogon log`. The lock-count proof ran after the final product commit and after the latest test/preload change. Its unchanged new tests failed before the product change (nine failures, observed counts 2–4), then passed on the reviewed head (10 tests). The six planned receipt/completion/slot suites total 122 passing tests. All planned files ran with `bun test --isolate`; the existing suites ran individually with the same arguments and scope rather than in one combined invocation. No planned test or runner was skipped, filtered or disabled in the diff.

Kept proof logs, all under this leaf's `implementation/`:

| Evidence | Kept log | Result |
| --- | --- | --- |
| Before-change lock count | `check-receipt-one-write-1793649372508-4126396.log` | 1 pass, 9 expected failures |
| Current lock count and end states | `check-receipt-one-write-1793649551009-4132916.log` | 10 pass |
| Receipt/completion ordering | `check-receipt-suites-1793649512629-4130064.log` | 11 pass |
| Terminal/suspended/superseded drains | `check-fork-drain-1793649535383-4130939.log` | 25 pass |
| Slot release contracts | `check-slot-dispatch-1793649543111-4131541.log` | 40 pass |
| Unbound identities/non-fork stamp | `check-stop-excluded-1793649547296-4132568.log` | 16 pass |
| Other posttool paths | `check-posttool-skill-1793649552903-4133127.log` | 20 pass |
| Configured cheap check, through implementation's `akrogon verify` | `check-cheap-1793649575260-4133992.log` | Green on reviewed head |

The existing tests do not cover F1. The focused probes establish its consequence without replacing the required check receipt. No full check rerun was needed for this review-only pass.

## Test-Change trailers

`src/test-files.ts` in the installed akrogon repository matches both changed test paths. In `a151e5e005bb731ae7f14b6076ff0f65aa5c606e..HEAD`, commit `15f3470cb96be5ff98c71941fce6a034fd1556c5` has:

```text
Test-Change: .claude/hooks/tests/receipt-one-write.test.ts
Test-Change: .claude/hooks/tests/harness/receipt-lock-count-preload.ts
```

Both files are new and implement brief criterion 1's real-hook acquisition count. No existing assertion, fixture or recorded output changed. The preload observes successful lock acquisition rather than mocking receipt logic. No other commit changes a test file.

## Documentation and scope

Read `docs/reference-index.md`, hooks `AREA.md`, `orchestrator/parallel.md` and the hook's cited `orchestrator/invoke-contract.md`. No documented behavior changed. No `AREA.md`, documentation/index pointer, lesson or excluded replay file is in the diff. Slot release, identity stamping, admission-proof lease refusal and held-stop drain otherwise match the planned behavior. No operator action is required. No Nits remain.

## 2026-11-02 check.repair

Reviewed both initial reviews on `e6ce226ac777292d7afe410490db9573d43e1e61`. F1 was the only Fix. It is repaired. No items are handed to A and no operator actions are open.

Reproduction commit: `214c73d34becf1472ca11d3683b5c6f88189b54a`. Its one regression test uses real admission and lifecycle recorders, then exercises the exported in-state helper, public bind wrapper and receipt writer. Before the product repair it fails because the next worker stop is `terminal` instead of `suspended`. Its `Test-Change:` trailer cites F1 and the long-running Skill receipt source. No existing test or expectation changed.

Fix commit and repaired head: `77d0836490f841a920ef43354aa61ca44815a096`. The shared helper no longer prunes. Both writing callers prune only after binding roots the worker. The existing expiry decision is shared with pruning so expired direct-mode records still select a fresh attempt and preserve the old attempt evidence. Blueprint rejection reasons, pin/task handling, slot release and lock counts remain intact. The missing required step is recorded in one implementation note in `plan.md`; no locked design changed.

The original extraction carried pre-bind pruning into all three bind paths. Searched every `bindDispatchAgentInState` call and both writing callers, and repaired the common mechanism rather than only the receipt call. Other non-binding prune operations remain unchanged. Existing lifecycle-prune tests confirm expired unreachable entries still expire and retained descendants survive. No documented behavior changed. A's N1/N2 remain deferred observations from its initial review; B holds no reusable Nit requiring a lesson.

Verification totals: 159 passing tests across the new regression, six planned receipt/completion suites and the existing dispatch/lifecycle suites. The original planned proofs were not written by B, and they pass with the repaired product code. The four-file planned command and posttool suite ran on the committed repaired head. Earlier green runs used identical product and test content, with no subsequent content edits. All kept logs below were read back with `akrogon log`.

```text
check repair-B-F1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lost-completion-replay/receipt-one-write/implementation/check-repair-B-F1-red-1793650066355-4162273.log
check repair-B-F1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lost-completion-replay/receipt-one-write/implementation/check-repair-B-F1-green-1793650097640-4163140.log
check repair-B-bind-contracts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lost-completion-replay/receipt-one-write/implementation/check-repair-B-bind-contracts-1793650097720-4163138.log
check repair-B-receipt-one-write: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lost-completion-replay/receipt-one-write/implementation/check-repair-B-receipt-one-write-1793650098104-4163139.log
check repair-B-planned-suites: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lost-completion-replay/receipt-one-write/implementation/check-repair-B-planned-suites-1793650161136-4164251.log
check repair-B-posttool: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lost-completion-replay/receipt-one-write/implementation/check-repair-B-posttool-1793650132460-4164250.log
```

No model or external service was used. Temporary regression fixtures are removed through the existing cleanup helper in `finally`. No temporary scripts were created. The first merge move refused because the repaired head had no green leaf verify receipt. Running `akrogon verify` separately supplies the receipt the move requires; no merge_checks command was run in this repair pass.

Final gate: `akrogon verify` exited 0 and reported `verify leaf 77d0836490f841a920ef43354aa61ca44815a096: green`. Configured cheap-check log: `implementation/check-cheap-1793650265812-4169079.log`, read back with `akrogon log`. The worktree is clean at the repaired head. All Fixes are resolved and the repair is ready for merge.
