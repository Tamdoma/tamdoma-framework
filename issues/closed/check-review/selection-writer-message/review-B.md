# Review B: selection-writer-message

Date: 2026-11-13
Phase: check.review, initial blind review
Base: `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7`
Reviewed head: `8fcfb0dfcfe4d800184785724101a40a78a4e246`
Verdict: **ready**

## Findings

No Fixes, Nits or operator actions. Reviewed the whole three-file diff against the brief, binding design, plan and implementation report. No peer review was read or requested. No code was changed.

The sole product change is the planned message literal. The `agentId && /select-mockup\.ts/` condition, ledger record fields, diagnostic concatenation and exit path are unchanged. `exitBlock` still appends the record, prints the message and exits 2. The message preserves the prefix and names Read and Grep without advising copying, renaming, moving or running the script.

Both criteria have real spawned-hook coverage. The helper/script refusal and ledger diagnostic assert Read/Grep, the message line rejects forbidden advice, and the two allowed-call cases still assert exit 0. The ledger case also asserts exit 2, one row, rule and code. No test mocks the hook under test.

## Verification evidence

Read the kept logs below through `akrogon log`. Paths are relative to this leaf.

| Evidence | Result | Kept log |
|---|---|---|
| Planned two-file criterion proof on reviewed head | `check criterion-proof: 0`, 22 pass / 0 fail | `implementation/check-criterion-proof-1794602262408-3342004.log` |
| Old-message proof before product edit | `check criterion1-message-red: 1`, Read assertion fails in hook and ledger cases | `implementation/check-criterion1-message-red-1794602183351-3317888.log` |
| Deliberate forbidden advice (`run it`) | `check denylist-deliberate-break: 1`, message deny-list fails | `implementation/check-denylist-deliberate-break-1794602201661-3322244.log` |
| Deliberate broadened guard (`if (hookData.agentId)`) | `check agentid-deliberate-break: 1`, helper non-script call receives 2 instead of 0 | `implementation/check-agentid-deliberate-break-1794602207193-3323066.log` |
| Required configured check through `akrogon verify` | `check cheap: 0` | `implementation/check-cheap-1794602286150-3342875.log` |

Verified the leaf receipt in the registered checkout's `issues/verify-runs.jsonl`: run `bb0d420a-df72-45e7-8716-4b7e1ecc731d`, reviewed SHA above, setup exit 0, configured `bun run framework:verify:cheap` exit 0. The receipt and timing records agree. The report's approximate duration is inaccurate, but does not affect its command, result or proof.

The criterion proof ran after both test files' final commit `f17f6f34808e5dbb902866616bf08b930cc64228` and product commit `8fcfb0dfcfe4d800184785724101a40a78a4e246`. No helper, fixture, runner, configuration or lockfile changed afterward. Commands match the plan, with the planned two-file command covering criterion 2 as well. No proof-command correction, test skipping, filtering or disabling occurred.

The first planning attempt failed to load `js-yaml`; its kept log was read (`implementation/check-criterion1-message-red-1794602174656-3316687.log`). Setup resolved it before the meaningful red and green proofs. Deliberate edits were discarded. No unresolved red remains.

No rerun was needed: the final-head evidence is complete and the worktree is clean. No covered operation was launched in review. Readiness grants are empty. All seven recorded check launches (two initial attempts, two deliberate breaks, criterion proof, setup, cheap) have matching start/end records and kept logs. No unexplained paid or live activity, abandoned capture or fixture cleanup obligation was found.

## Documentation and consumers

Opened `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/hooks/README.md` and the selection writer's documented flow in `.claude/skills/design-create-mockup/subroutines/targeted/apply-change.md`. No documented behavior changed. The latter already assigns the fork-refused writer to the orchestrator. No AREA file is changed.

Checked `.claude/settings.json`: this hook is registered for Bash. The Read hook does not refuse this workflow script, and Grep has no hook registration. The new advice therefore names usable tools. The diagnostic still derives from the same message plus the original command. No consumer contract or ledger schema changes.

## Test-Change trailers

Commit `f17f6f34808e5dbb902866616bf08b930cc64228` has both trailers required by `src/test-files.ts`:

- `Test-Change: .claude/hooks/tests/selection-fields.test.ts — added a helper call that does not name select-mockup.ts; strengthened the agent_id refusal assertions per brief criterion 1; no existing expectation changed`
- `Test-Change: .claude/hooks/tests/block-ledger.test.ts — extended the C2 ledger case with Read/Grep diagnostic assertions per brief criterion 1; no existing expectation changed`

The cited brief supports the stronger message assertions. The new allowed-call case proves criterion 2. The replaced broad substring assertion is subsumed by the full prefix assertion, preserving its protection. No old behavior expectation, fixture or regression case was removed. The product commit changes no test file.

## Disposition

Ready for merge. No reusable Nit remains to record. No learning file changed.
