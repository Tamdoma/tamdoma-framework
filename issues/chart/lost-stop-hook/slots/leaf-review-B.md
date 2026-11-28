# Leaf review B: close-lost-stop

Leaf paths: `slots/leaves/close-lost-stop/`. Code paths: `.claude/hooks/`. Every Taken decision has a home or exclusion. No criterion names a test file, assertion or count. Five points.

- L1 (criterion 4 rests on a timeout). `brief.md:22` proves order by seeing the stop in the ledger while the lease lock is held. Today's code shows the same thing: `acquireLeaseLock` gives up after 5 s (`infrastructure/session-lease.ts:138`), `refreshLease` returns (`:338-343`), and the hook then writes the stop with the lock still held. The proof is red first only inside those 5 s. Restate the observable as an order of two recorded facts with the lock never released: the stop event precedes the lease-refresh skip warning (`:339`).

- L2 (criterion 1 contradicts the Taken). `brief.md:19` reads as two transcript shapes times three record kinds. A deferred record with a final reply must stay refused: the deferred route is handback-only (`scripts/recheck-completion.ts:478-482`) and the Taken keeps "the one existing rule". State that a deferred record closes on a handback only.

- L3 (design reopens a bound decision). `design.md:37` leaves "whether `rejudgeLatestWorkerStop` keeps any start-after-stop branch" open for the plan. The Taken deletes `:312` and `:314-316` (`design.md:11`). Remove the open item.

- L4 (signpost label collision). `design.md:19` lists 5a as applied (no sleep, no timeout raise) and as excluded. `design.md:23` then cites "signpost 5a" for the no-sleep rule. Name the applied one "2a's 5a", as the Taken does for 1a and 3a.

- L5 (key parts not reached).
  - The resume guard rests on the terminal entry's timestamp. It exists (`infrastructure/effort-evidence.ts:508-512`, precedent `infrastructure/absent-child-proof.ts:107-110`) but the leaf cites neither. The #533 fixture carries no timestamp.
  - Criterion 3 rests on `combineDisposition`, read from code and never run. `unit-outcomes.ts` is outside the owned surfaces (`design.md:31`), so a failing criterion 3 cannot be fixed inside the leaf.
