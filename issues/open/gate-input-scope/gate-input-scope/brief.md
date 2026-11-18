# Brief: gate-input-scope

## What

1. `gateInputs` in `.claude/hooks/infrastructure/verification-gates.ts` stops binding gate arguments that are directories, judged by stat when the gate runs. File arguments, `evidence.path` and declared `gate.artifacts` stay bound. A declared artifact that is a directory is refused as a gate config error.
2. Every gate that passes a directory argument carries an `artifacts` key: its deliverable files, or `[]` when it needs none. That includes `home-display-complete` (its site's `04-content/home-display.json`) and arch-create-analytics-config (`outputs.json`, `analytics-apply-branch.json` under `${deliverable_dir}`).
3. When completion finds a passed run for this attempt that is no longer current, it reports the gate and which bound path changed (across the run's artifacts, inputs and build), instead of "unrun". A run stored before the change with a directory input reads stale the same way, and the notice names the gate rerun command.
4. `formatCompletionNotice` in `.claude/hooks/posttool/skill-completion.ts` no longer deletes words from notice details.
5. The directory walk in `gateInputRevision` and `generated_artifacts` are deleted if no other caller remains.

## Why

#691: all 10 display-copy dispatches in one satellite network stopped `GATE_UNRUN` although the worker's gate run passed, and a recheck passed at once. The gate passes `${network_root}` as a path, the whole tree is hashed, and completion's own `evaluateAttempt` write to `00-network/unit-outcomes.json`, or a sibling site's write, voids the run before `consumeVerificationGates` reads it. The notice showed `home-display-` because the formatter strips the word "complete".

## Done-criteria

1. A display-copy dispatch whose gate passed completes at its stop when completion writes its unit outcomes and a sibling site writes its own `home-display.json` under the same network root. Fails before the change (GATE_UNRUN), passes after.
2. An edit to that site's `home-display.json` after the gate passed still blocks completion, and the notice names the gate and the changed path.
3. A missing run, a failed run and a run for another attempt still block as today.
4. arch-create-analytics-config's case where `outputs.json` changes after the gate still blocks.
5. A gate config that declares a directory artifact is refused with an error naming the gate.
6. Across every `verification-gates.json` in the repo, each gate that passes a directory argument has an `artifacts` key; removing one makes the check fail, naming the gate.
7. A blocked notice for `home-display-complete` prints the full gate id, and a log-facts instruction keeps the word "complete".
