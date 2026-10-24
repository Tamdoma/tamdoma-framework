# Brief: pruned-child-replay

## What

`bun .claude/hooks/scripts/recheck-completion.ts` re-judges a dispatch attempt whose worker's latest recorded stop is `suspended` instead of refusing on the stored outcome, and for each launched child whose `agent_lifecycle` entry is absent it reads that child's own transcript as terminal proof. One shared re-judge serves the deferred, fork-completion and suspended replay routes. Live SubagentStop evaluation is unchanged. The effort-evidence record the replay writes carries the recovered children's proof.

## Why

State recorded before the #361 retention fix (Tamdoma/tamdoma-framework#378) has a worker stop judged `suspended` because its children's lifecycle entries were pruned under the old TTL rule. `ledgerRefusal` refuses on that stored outcome, and `evaluateAgentStopBefore` reads absent children as not terminal, so the step can never close and no legitimate workaround exists.

## Done-criteria

1. For a claimed attempt with a deferred progression, a worker stop recorded `suspended`, and launched children with no `agent_lifecycle` entry whose transcripts each end on a successful SubagentHandback result stamped before that stop with no unresolved launch (untimed metadata records such as `api-request-blob` included), `recheck-completion` completes the attempt through the existing completer, and the same state through the fork-completion route and the suspended route completes too.
2. On the same state, each of these leaves the attempt `unresolved` with a reason naming the child: the child transcript is missing; a line in it does not parse; the final handback result has no parseable `timestamp`; the handback result is stamped at or after the worker stop; an attributed entry follows the handback result; the transcript has an unresolved background Agent or Bash launch; the transcript ends without a successful handback; the offer resolves `unknown`.
3. A child that still has an `agent_lifecycle` entry is judged only by that entry: a retained non-terminal child keeps the attempt `unresolved` even when its transcript would pass.
4. Every other existing refusal still holds on the re-judge path: a worker SubagentStart after the stop, a running background shell, an unmet handback obligation of the worker itself, and an unknown worker offer.
5. After a completed replay that used transcript proof, no `agent_lifecycle` entry or event was created or rewritten by the recovery and the worker's recorded stop still reads `suspended`, while the effort-evidence record the replay wrote names, for each recovered child, its agent id, transcript path, sha256 of the transcript content and the accepted handback timestamp; a replay whose child proof failed writes no recovered-child proof.
6. A live SubagentStop for a worker whose launched child has no lifecycle entry is still judged `suspended` with `child-not-terminal`.
