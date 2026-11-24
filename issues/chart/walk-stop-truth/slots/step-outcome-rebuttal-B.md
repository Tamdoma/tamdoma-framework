# step-outcome rebuttal, slot B

Checked at HEAD on 2026-11-23. Paths are under `.claude/`.

## Q1

- R1, wrong count. The dbdc worker made 54 Bash calls in 55 API turns, not 55 Bash calls.
- R2, option C (wording only) is wrong. It leaves the record missing, which is the defect.
  - The stop hook holds the fact at the one moment the worker can still act: worker transcript line 238 prints `killed-run-no-log` and exits 0, with 224,853 tokens of findings in context.
  - C's loop risk does not apply. After the script part a halt writes its own log, so an absent log is never a halt. The refusal fires once, guarded by `stop_hook_active`.
  - Change: keep C's branch only as the fallback if the block probe fails.
- R3, missing reader. `posttool/skill-completion.ts:623` also tests `evidence.startsWith('killed run:')`. It must follow the wording change with `recheck-completion.ts:225`.

## Q3

- R4, unsupported claim: "`processProgression` returns `refused` so a stale-refused run is never marked passed" (C).
  - `processProgression` returns `void` (`posttool/posttool-core.ts:583`).
  - The verdict is fixed as `passed` at `skill-completion.ts:444-448`, before the progression call at `:467-471`, and recorded at `:475`. #859 reports r2 as "passed" for this reason.
  - Change: delete the sentence. As a proposal, reject it: once the DONE-log branch goes, the only stale-refused runs are returns to an earlier phase, and those did pass.

## Q4

- R5, missing pitfall. The refusal rule needs the handback as the worker's "I am done" signal, and not every forked worker has one.
  - Buffalo worker `agent-a28c8ed76519f0c8e.jsonl` line 129: "Nothing was sent: SubagentHandback is not active for this agent." The dbdc worker's tool list has no `SubagentHandback`.
  - For such a worker a stop with a running shell is ambiguous: finished with a leaked shell, or waiting on a build. Refusing it breaks the silent suspension in the merge's third bullet.
  - Change: workers with no handback get only the `shell-running` notice. Add a probe: which forked workers are offered the handback.
  - This weighs against C's `PreToolUse:SubagentHandback` point. It covers fewer workers and cannot serve Q1's missing-log refusal. Use one refusal point, SubagentStop.

## Q5

- R6, C4 misstates the cause. The halt does not stage the root hold. Every `actor: system` phase stages one on every walk.
  - `freezeStepOutputs` has one caller, `skill-completion.ts:566`, behind the `position === null` return at `:559`. A system-phase record is never frozen.
  - `deleteBlueprintPhaseRecords` stages every swept record with no filter (`hooks/infrastructure/hook-state-checkpoint.ts:1021-1024`), and an unfrozen record yields its baseline roots as unproven (`hooks/infrastructure/step-baseline.ts:112-113`).
  - The entry names r1 only because `applyHeldFiles` with `replace: false` keeps the first (`step-commit.ts:377-400`).
  - Change: reword C4. Probe: another completed network's `held_files` should hold the same root entry with no halt.
- R7, correction to my notes. My C3 (a new-id retry gets no transfer) is not why `foundation-init done` is missing. The merge's C3 is right. The same rule explains phase 15, which is `actor: user` (`workspaces/seo/blueprints/satellite-network-v2.md:80`).

### What I would build

B's phase-close sweep, running at advance for every phase without reading the actor, which absorbs C's first part. Not A's completion refusal, and not C's per-unit root declarations.

- Only the sweep gives the stock an outflow. C fixes three known leaks and leaves C2, so the next undeclared helper file is absorbed again.
- C1 leaks are invisible. 404 of the 410 files in `244e687741` were never held. A's refusal reads held entries and fired here only by the accident in R6.
- C's declarations are a second list of what each script writes, fixed per skill (past mistakes 3 and 4).
- C's `overlap_roots` objection does not reach the sweep: it runs after every dispatch of the slot has completed.
- On failed residue: it is already in the tree the gates read. The choice is commit or delete, and no option deletes.
- Unrelated operator edits are a real cost only for website walks with a broad root.
- I concede the root source. If batch handoffs carry no `deliverable_dir`, the root must come from the blueprint binding, one declared field per blueprint.
- Deleted as redundant: `stageDeletedDispatchFiles` and the retry-transfer proofs. With R6 the root hold has no purpose left.
