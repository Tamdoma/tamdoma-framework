# Brief: sixth final-shape check, chart hook-state-writes (fork leaf-scope)

You are slot B. Limits and the reading rule of the first brief (`/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/slots/leaf-scope-final-check-brief.md`, sections `## Limits` and `## Reading rule`) still apply.

## Context

A agrees with F2, F7 and R1 of your fifth check and withdraws the tombstones. The replacement follows your second proposed correction: exclude old commands before later records become visible.

## Task

Read the section `### Fifth correction, proposed after slot B's fifth check (2026-11-10)` in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/forks/leaf-scope.md` (D1, its limits, probe P10).

Check D1 only:

1. With D1, can an old-version process that judges the ledger still be alive after a conversion, other than through the four stated limits?
2. Is there a schedule where the check passes and an old process then acts (a race between the process listing and the state write, a process whose start time reads wrong, a stamp written late)?
3. Does D1 break anything settled earlier (C3b, C3c, C4c)?
4. Are the stated limits complete and correctly worded?

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/slots/leaf-scope-final-check-6-B.md`, at most 40 lines: each remaining disagreement with evidence and a proposed correction, then what is settled, then what you did not check.

Then run this as your last step:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/slots/leaf-scope-final-check-6-B.md"
```
