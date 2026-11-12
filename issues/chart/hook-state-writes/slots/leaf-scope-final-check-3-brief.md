# Brief: third final-shape check, chart hook-state-writes, round 2 (fork leaf-scope)

You are slot B. Your second check is `/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/slots/leaf-scope-final-check-2-B.md`. A adopted further corrections that add mechanisms, so they get one focused check. Limits and the reading rule of the first brief (`/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/slots/leaf-scope-final-check-brief.md`, sections `## Limits` and `## Reading rule`) still apply.

## Task

Read the section `### Second correction after slot B's second check (2026-11-10)` in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/forks/leaf-scope.md`. It holds C3b, C4b and C9. Say whether each settles your remaining F2, F5 and Q3. Return only what still fails, with evidence, and any new flaw a correction introduces.

Points to test:

- C3b: name a process that can still write or judge from the old key after the switch, or a state the switch can leave where neither ledger is authoritative. Check the claim that only hooks write the ledger.
- C4b: test the single-cleaner claim against your two-cleaner and paused-cleaner cases, and the "next position above the highest present" rule against name reuse.
- C9: A did not preserve legacy timestamps. Say whether that choice can delete something today's rule keeps.

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/slots/leaf-scope-final-check-3-B.md`, at most 60 lines: remaining disagreements with evidence and a proposed correction, then one line per settled item, then what you did not check.

Then run this as your last step:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/slots/leaf-scope-final-check-3-B.md"
```
