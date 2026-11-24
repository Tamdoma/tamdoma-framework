# Rebuttal, hook-guards forks, slot B, 2026-11-22

Disagreements and fact corrections only. `H` = `.claude/hooks`.

## Facts

- B1 I withdraw "one real mismatch" from my map. A's check is right. Buffalo `effort-evidence.jsonl` lines 126 and 127 show models `claude-sonnet-5-5` 120 plus `<synthetic>` 1, efforts all `high`, which is the #688 class. The file holds zero true mismatches in 565 records. Consequence for K4: the block has four recorded misfires and no recorded catch.
- B2 The untraced item in "Facts that decide picks" is now traced. The `effort-veto` hard-break problem that `H/infrastructure/hook-state-tracking.ts` `setEffortFailure` writes is read only at phase close, in `.claude/workflow/scripts/advance-phase.ts` (the `state.hard_breaks` scan and the `problem.kind === 'hard-break'` branch). No file under `H/pretool` or `H/infrastructure/enforcement` reads `hard_breaks` or a `hard-break` problem, and `verification-gate-failure.ts` filters triage problems to `kind === 'checker'`. So the `effort-failure` branch is the only thing that blocks other spawns. Removing it leaves two stops on the mismatched phase: `effortEligible` and the hard-break at advance.

## K1 · guard placement

Disagree with putting the `approval_skill` refusal and the deliverable check "into the script (A,C)".

- Evidence: `H/userprompt/userprompt-controls.ts` `handleCheckpointOverride` runs both checks before `resolveCheckpointGate({ action: 'skip' })`. Under K2 (A,C), which I accept below, that hook path stays.
- Consequence if built as written: the hook keeps its copy of both checks for SKIP and the new script holds a second copy for approve. That is two definitions of one rule, against signpost 3a. `resolveCheckpointGate` also stays open to any importer, as `admin-satellite-reject/scripts/resolve-gate.ts` shows.
- Placement in `hook-state-checkpoint.ts` `resolveGateTransition` gives one copy that approve, skip and both satellite scripts all pass through. P9 is the cost and it is one argument at one call site.

## K2 · what else leaves the hook

No disagreement. I drop my O2. SKIP and RESUME stay in the hook, and my Q3 is closed by that.

## K3 · the hook effort level outside TaskStop

Still disagree with keeping it on SubagentStop.

- "Valid evidence" is not the test. The test is whether it can ever be right when the transcript is wrong. `H/infrastructure/effort-evidence.ts` `mismatchReason` returns `hook-effort-mismatch` only after models, efforts and host versions have all matched the pin on every assistant entry. So every record with that reason is a run the transcript says was correct.
- C's 542 SubagentStop records show the two sources agreeing 542 times. That is zero added catches.
- The host docs say of the field: "A level you changed can show here before it starts" (`hooks.md`, "Common input fields"). The host itself says the value can differ from what ran.
- Consequence if built as written: the reason stays reachable from `subagentstop-skill.ts`, the early stop in `posttool-skill.ts` (`held.effort_level`) and `recheck-completion.ts` (`suspended_stop.effort_level`). With K5 (B,C) taken, a SubagentStop record would read `mismatch` at the stop and `verified` at reconcile on the same transcript. The field would then only create a block that a command removes.

## K4 · what a mismatch stops

Still disagree with "keep the block on every later pinned spawn" (A map, C).

- B1 and B2 above: no catch on record, and the phase is already held twice without the branch.
- The stated purpose is a host that ignores pins. The branch does not stop spend in that case. It admits a rerun of the same skill (`effortFailureRerunMatch`), and the rerun runs on the same host and mismatches again.
- Consequence if built as written: the next fault in evidence reading blocks all dispatch a fifth time. The transcript entry format is undocumented and "changes between versions" (`sessions.md`), so that fault does not need a framework bug.

## K5 · clearing a false record

Disagree with "no extension" (A).

- The seed's Expected behavior has two sentences. The second is "A false record like this can be cleared without rerunning the whole skill." The lock says fix it in the framework. Removing one source of false records answers the first sentence only.
- 6a does not apply. The Buffalo record is a fixture input. Nothing in Buffalo changes.
- Without the extension a false mismatch has no exit except a rerun. `H/scripts/effort-evidence-reconcile.ts` targets only open pending inline completions and deferred progressions, and `hook-state-core.ts` `hardBreakProblem` marks the problem "never acceptable", so residue acceptance cannot clear it either.
- Consequence if built as written: under K4 (A map, C) the next false record again blocks every dispatch until a full rerun, which is #822 unchanged for any source other than TaskStop. Under K4 (B) it holds one phase, and that phase still needs the full rerun.

## K6 · other hooks

No disagreement.

## K7 · closing #830 and #831

No disagreement. I accept A's option. F1 is already run. F2 is still "named, not run", so the close waits on that one run.

## Open questions and leaf split

No disagreement. With K7 (A), L3 is dropped.
