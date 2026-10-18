# Chart: dispatch-records

## Destination
Every skill dispatch has one record that opens when the host starts the skill and closes on evidence that holds. A typed slash command is registered or refused before any work, a call the host denied leaves no live record, finished work completes without `stop_reason: end_turn`, a fork waiting on background children is not recorded as killed, and a verified retry owns the pages its blocked predecessor wrote. Phase close then never needs a hand edit of `.hook-state.json`.

Route: lifecycle, debate no. Handed to [issues/open/dispatch-records](../../open/dispatch-records/ISSUE.md): fork-terminal-stop, denied-dispatch and typed-entry-refusal, then completion-replay and retry-ownership blocked by fork-terminal-stop.

## Forks taken
- [Terminal evidence](forks/terminal-evidence.md): a stop completes only when the worker handed back (auto mode) and none of its own shells or agent children is live, tracked in a lifecycle ledger. The replay re-evaluates suspended records and rebuilds effort (A's pick, B's rebuttal adopted).
- [Never-started dispatch](forks/never-started-dispatch.md): the host's `toolDenialKind` stamp on the call's result in the calling transcript retires the reservation, nested calls included (A's pick, B's rebuttal adopted).
- [Retry ownership](forks/retry-ownership.md): a verified retry owns hash-matched pages from its predecessor's terminal snapshot (B's option, A agrees).
- [Typed skill entry](forks/typed-skill-entry.md): refuse a typed handoff skill at UserPromptExpansion (A,B).
- Leaf review: B's LR1 to LR8 adopted as amendments in the three fork files. B's final-shape check narrowed the pre-ledger replay case to a transcript with no async Agent or background Bash launch, because in p12 the fork handed back before its child stopped ([leaf-final-B](slots/leaf-final-B.md)).

## Open forks
None.

## Fog
None.

## Off route
- #295 side item: `write-review-copy` declares `tools: Read, Write, Edit, Glob, Grep, Bash`, and its fork still used `Agent`. Whether a skill's `tools` field limits its fork is a frontmatter contract question, not a dispatch-record outflow. Offered at pass end as a separate seed, so closing #295 does not drop it.

## Pending steps
None.

## Mode record
- mode 2026-10-17T17:04:09Z wA:pMT 773ba851-3d2f-4491-861b-1432f9e5c45a: on, handed list seeds #269 to #295, #297 and #298 plus the 17 open charts, consultant B (wA:pMS, codex), C not used

## Autopilot
- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator 2026-10-17 autopilot`
- consultant: B (wA:pMS, codex), session 01a14ad0-9af1-7b03-828a-abef37155db7. C (wA:pTE) is not a consultant in this mode.
- route: lifecycle, debate no (A's pick: the forks are settled with B and the leaves are scoped hook changes). Usage at handoff: operator wait 102.8 min, operator turns 1, A=390764 and B=58986 output tokens.
- split: created 2026-10-17T18:04:35Z from [walk-resume](../walk-resume/CHART.md) with #241, #290, #291, #293 and #295 and the typed-skill-entry fork, A's pick. Reason in [INTAKE.md](INTAKE.md) Scope.
Handed off 2026-10-17
