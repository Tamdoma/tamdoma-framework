# Final-shape check B: close-lost-stop

Paths are under `.claude/hooks/`. 2b: nothing fails. 1a: no path closes a running worker, and no `### Carries` lock is broken. Four points on 1a.

- C1 (refuses a real finished worker). The predicate "latest ledger event is a `start`" misses an entry with no events. Such an entry exists when the start hook is lost too (3 s limit, same load) and anything else created the entry: a parent's launch (`infrastructure/hook-state-tracking.ts:1771`, `:1785`), a handback (`:1812`, `:1820`) or a shell launch (`:1793`, `:1801`). That worker still reaches `scripts/recheck-completion.ts:312`. Build the predicate as "latest ledger event is not a stop" (no entry, no events, or a start). It matches the taken bind comparison, which already reads -1 for no event.

- C2 (duplicate guard). "`launched_agents` is empty" repeats what the transcript rule already refuses: any async Agent launch in the transcript stays open ("Agent launches never close", `infrastructure/effort-evidence.ts:527`) and `scripts/recheck-completion.ts:413-414` refuses it. Drop the ledger guard. One fact, one home (signpost 1a).

- C3 (resume guard wording). "No ledger `start` after that timestamp" must refuse at an equal millisecond too (`learnings/LESSONS.md:25`). Reuse the refusal text `worker <id> still running` (`scripts/recheck-completion.ts:315`), so `tests/pruned-child-replay.test.ts:959-965` and `tests/lost-receipt-replay.test.ts:780-790` keep their expectation.

- C4 (readers and tests that must change):
  - `tests/lost-receipt-replay.test.ts:767-776` pins `no recorded stop` for a start-only entry.
  - `tests/effort-evidence-reconcile.test.ts:353` covers the deleted taskstop branch. Fold it into the new criterion's proof or delete it (signpost 5a).
  - Field rename: `tests/lost-receipt-replay.test.ts:1176`, `scripts/recheck-completion.ts:613`, `infrastructure/hook-state-tracking.ts:873-874`, `:883`.
  - `scripts/recheck-completion.ts:312` and `:314-316` become unreachable once the predicate routes before the re-judge. Delete them.
  - Header `scripts/recheck-completion.ts:46-50` still says the transcript rule is for pre-ledger records only.
