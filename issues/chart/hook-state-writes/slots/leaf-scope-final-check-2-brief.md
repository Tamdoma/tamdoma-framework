# Brief: second final-shape check, chart hook-state-writes, round 2 (fork leaf-scope)

You are slot B. Your first check is `/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/slots/leaf-scope-final-check-B.md`. A adopted corrections that add mechanisms, so they get one focused check. Limits and the reading rule of the first brief (`/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/slots/leaf-scope-final-check-brief.md`, sections `## Limits` and `## Reading rule`) still apply.

## Task

Read the section `### Correction after slot B's final-shape check (2026-11-10)` in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/forks/leaf-scope.md`. It holds corrections C1 to C8. For each of your F1 to F6 and Q1 to Q5, say whether the correction settles it. Return only what still fails, with evidence, and any new flaw a correction introduces.

Points where A did not take your correction as written, for you to test:

- F1 across agents: A holds that a stop judged from child facts read at one instant leaves the same saved data as the lock order "stop first, child event after", so no new result exists. Name a concrete saved state that the lock cannot produce today if you still disagree.
- F2: A keeps the old key frozen for a grace instead of defining re-import, identity and duplicate suppression. Test whether an old-version process can still reach a wrong "finished" from the frozen key, and whether a held stop index written by an old process can be drained against the wrong event.
- F5: A uses "unlink only the files listed when the session was judged quiet" instead of a writer-side protocol. Test it against your hard-link probe case, concurrent cleaners, a resumed session and an interrupted cleanup.

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/slots/leaf-scope-final-check-2-B.md`, at most 80 lines: remaining disagreements with evidence and a proposed correction, then one line per settled item, then what you did not check.

Then run this as your last step:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/slots/leaf-scope-final-check-2-B.md"
```
