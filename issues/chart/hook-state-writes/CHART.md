# Chart: hook-state-writes

## Destination

An agent event (launch, start, handback, stop) cannot be lost to the state lock: each is its own small file written without the lock, so recording one costs the same however many agents the run has started, and no hook waits on another hook's ledger write. This holds in a converted spec root: a spec root converts in the first ledger write that runs a short grace after the new code first touched the ledger there and finds no framework process of the checkout still running from before that moment, and until then events take the lock as today (forks/leaf-scope.md C3b, D1). Only the agent ledger moves. The state file keeps the dispatch records under its lock, and the recovery rules stay. How big that file stays in a network build is unmeasured (forks/leaf-scope.md Q1). Map: slots/map-A.md, written 2026-11-10.

Route: lifecycle

## Forks taken

- [Shape](forks/shape.md): 1a. Only the agent ledger moves out of the shared state file into per-event files written without the lock. Recovery rules stay.
- [Leaf scope](forks/leaf-scope.md): 1a and 2a. The lock-timeout error also names the state file's size and its three largest keys. Agent files of sessions quiet for an hour that no kept dispatch names are deleted when a session records its first agent event, never under the lock.

## Open forks

## Fog

## Off route

- The lock's wait rule (5 s wait, 50 ms retry, 3 s host limit on lifecycle hooks): no change. After 1a the 3 s lifecycle hooks record without the lock (forks/leaf-scope.md S4), and issues/chart/lost-completion-replay/forks/lost-receipt.md:43 rejected a longer timeout or a bounded retry.
- Hook time per tool call end to end: not needed for this destination. Measured parts: cold import 17 to 48 ms (P4), one rewrite 10 ms at 4.4 MB (P3).
- The 6 chain issues with other causes (forks/shape.md F3): each has its own closed leaf.
- The October `js-yaml` hook failures (forks/shape.md F6): gone in November.
- Seeds: none of the 6 mirrored seeds matches. #580 (step-commit holds) is adjacent only.
- The size of dispatch and attempt records in the state file: no field breakdown exists after the 2026-10-29 phase-end cleanup (forks/leaf-scope.md Q1, operator pick 1a). The leaf's printed breakdown supplies the number for a later chart.

## Pending steps

none

## Mode record

- mode 2026-11-10T07:39:30Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/159a9c4b-b372-42f1-9df4-e90d18b2d137.jsonl: handover 2026-11-10T07:39:30Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/door-reset.log: attended next hook-state-writes; consultants none; signposts issues/chart/framework-systemic-wins/forks/signposts.md; instructions none (every operator answer is in the signposts record's Taken and Needs)
- mode 2026-11-10T07:40:14Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4af9d623-db5c-4373-9e5f-467fa63de577.jsonl: continue attended (handover 2026-11-10T07:39:30Z)
- mode 2026-11-10T09:34:55Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4af9d623-db5c-4373-9e5f-467fa63de577.jsonl: attended, consultant added: B t127 fw-slot-b (codex, gpt-6.1-sol, high), door-created on the operator's words of 2026-11-10 "Also, make sure to respawn slot b agent (codex)." Model and effort taken from the machine config's slot b, not asked. First exchange: slots/leaf-scope-final-check-brief.md

Handed off 2026-11-10
