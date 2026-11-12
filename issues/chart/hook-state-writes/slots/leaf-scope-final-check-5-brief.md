# Brief: fifth final-shape check, chart hook-state-writes, after the operator's handoff-review answer (fork leaf-scope)

You are slot B. Limits and the reading rule of the first brief (`/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/slots/leaf-scope-final-check-brief.md`, sections `## Limits` and `## Reading rule`) still apply.

## Context

At the handoff review the operator was shown your F2 dissent (old replay or stop commands running across the switch) and answered "1b": hold the handoff and design a built-in block. A's proposal uses the old code's own checks.

## Task

Read the section `### Fourth correction, proposed after the operator's "1b" (2026-11-10)` in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/forks/leaf-scope.md` (T1, T2, C3c, R1).

Check against the code at HEAD, which is the old version in this scenario:

1. Does every old-version process that judges the ledger refuse on a tombstone, in each read order (state read before or after the conversion)? Name any route in `.claude/hooks/scripts/recheck-completion.ts` or `.claude/workflow/scripts/stop-excluded-worker.ts`, or any other non-hook reader, that still completes or closes.
2. Can a tombstone make any old-version process act wrongly in a way the base does not (fail open), or break the new code?
3. Is T2's removal rule safe without a time bound?
4. Is R1 the only case left, and is it stated correctly?
5. Does C3c leave any crash point where a tombstone is read as a real ledger entry?

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/slots/leaf-scope-final-check-5-B.md`, at most 50 lines: each remaining disagreement with evidence (file, function) and a proposed correction, then what is settled, then what you did not check.

Then run this as your last step:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/slots/leaf-scope-final-check-5-B.md"
```
