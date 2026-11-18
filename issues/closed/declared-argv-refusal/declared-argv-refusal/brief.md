# Brief: declared-argv-refusal

## What

When replay selects a case, by name or by inferred match, and that case's declared argv in `cases.json` does not match its own recorded `case.json` argv under the existing `patternMatches`, replay refuses. The refusal names the case, the declared argv and the recorded argv. It is a distinct error that no caller's retry turns into a replay of another case. A drifted declaration of another case does not block unrelated calls. (A,E)

## Why

#672: `cases.json` declared patterns are a second contract that can drift from the recorded argv. Slot B's offline probe: a phantom `{prefix}` added to a declaration let a never-recorded call replay as success (false pass), and the true recorded argv then failed `recording-missing`. No drift exists at head (53 declarations), but nothing stops one.

## Done-criteria

1. A replay call that selects a case whose declaration carries a slot or literal its recording does not match fails, naming the case, declared and recorded argv, for both named and inferred selection. The refusal propagates through the Workers wrapper `wrangler-replay.ts` when a `select.default` is set, rather than replaying the default. A call that selects an undrifted case in the same `cases.json` still replays. Proof: the leaf's own test over a scratch recording pair, in the style of the existing recording-replay tests. (A,E)
2. The existing replay suites pass unchanged on the leaf's head, and no committed declaration is refused. Proof: `bun run test:recording-replay`, `bun run test:cf-workers-deploy` and `bun run test:cf-pages-deploy` pass. The leaf report reruns the static check of all committed declarations against their recordings with `patternMatches` at its head and shows 0 mismatches. (A,C,D,E)
3. The lesson stops: the `learnings/LESSONS.md` line for `learnings/history/2026-10-16-cases-json-argv-drift.md` is removed, and the history file gets `Applied <date> by <commit or file>: replay refuses a declaration that does not match its recording`. Proof: the diff.
