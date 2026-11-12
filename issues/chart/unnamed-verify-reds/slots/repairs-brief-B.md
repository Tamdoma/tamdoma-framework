# Brief: fork notes, fork repairs, chart unnamed-verify-reds

You are slot B. Write blind fork notes for the fork `repairs`.

Read:

- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/unnamed-verify-reds/forks/repairs.md`, sections `## Question` and `### Carries` only. Do not read its `## Findings` or `## Taken`.
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/unnamed-verify-reds/forks/scope.md`, section `## Taken` (the settled scope).
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/unnamed-verify-reds/INTAKE.md` if you need the intake again.
- Your own earlier files under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/unnamed-verify-reds/slots/` (`map-B.md`, `scope-B.md`, `scope-rebuttal-B.md`).
- Any source in `/home/ivan/Work/infra/tamdoma/framework` and, read-only, `/home/ivan/Work/infra/akrogon` that you need as evidence.

Do not read `slots/repairs-A.md`, `slots/repairs-merged.md` or any other slot's work on this fork.

The note definition is in `/home/ivan/.claude/skills/chart-issues/assets/questions.md`, section `## Blind peer exchange`: five parts per question (the pick with its reason and cost, each rejected option with its reason, the evidence with tier, source and date, the pitfalls with what removes each, and any question you would ask that the fork does not ask). The tiers are in the same file, section `## Research`.

For each question also say what the leaf's intact witness and broken witness should be, and name any existing proof the option would weaken.

Limits: read-only apart from the return file. No subagents, no network, no paid call, no verify lane, no git write. A free local probe in a fresh folder under `/tmp` is allowed when it is deleted afterwards and recorded with its command, versions, date, result, cleanup and limits.

Reading rule: read process text by named section for the step you are answering, locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges.

Write the notes to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/unnamed-verify-reds/slots/repairs-B.md`, then run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/unnamed-verify-reds/slots/repairs-B.md"
```
