# Correction check, slot B

Checked at HEAD on 2026-11-23. Paths are under `.claude/`. Problems only.

## shell-stall-notice

- K1, DC1 names a recording that does not exist. No recorded stop after a `SubagentHandback` carries a running shell. In `hooks/tests/fixtures/fork-terminal-stop/events-p10.jsonl` the shell runs at stop 4, the handback is event 7, and stop 8 lists no shell. `events-p6`, `-p11` and `-p12` hold no shell at all. Fix: DC1 says the fixture is an edited copy of p10 with the handback placed before the shell-running stop, not a recording.
- K2, a gap the correction opens. A worker never offered a handback stays silent with a leaked shell (Buffalo `agent-a28c8ed76519f0c8e.jsonl` line 129: "SubagentHandback is not active for this agent"). Fix: the brief's Why names this as left open with #858.

## phase-close-commit

- K3, unsupported claim. The design says foundation-init emits `outputs.deliverable_dir`, inferred from its #802 root hold. No file under `skills/arch-plan-satellite-network/` names `deliverable_dir`, and a root hold also comes from `work.items` paths (`hooks/infrastructure/step-baseline.ts` `resolveStepOutputs`). If the root comes from items, the close sweeps nothing for phase 1 and DC1 holds only in its fixture. Fix: restore the `Open for the plan:` question, answered from a recorded foundation-init handoff.

## path-segment-check

- K4, wording in the fork's correction. It calls the refused set "the set `.gitignore` already names", but `.gitignore` does not name `.envrc`. Fix: say `.envrc` is kept from today's root refusal.

## Others

- halt-record, admission-reads-phase, gate-approval-one-rule: no problem. Test files are inside `tsconfig.hooks.json`, so the `// @ts-expect-error` proof works. `stageDeletedDispatchFiles` has the two callers the correction names (`hook-state-checkpoint.ts:1024`, `:1556`).
