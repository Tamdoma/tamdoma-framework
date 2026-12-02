# Design: pagespeed-lab-pool

## Binding decisions, verbatim

From issues/chart/ownerless-reports/forks/decision-955-pagespeed-concurrency.md, Taken (seed decision, copied whole):


## Operator decision (Ivan Juras, 2026-12-01)

1. File one report that holds every finding and proposal from the speed review.
2. Integrate now only the changes that cut time immediately. Integrated in consumer commit `be742d9ba` and ported uncommitted to the framework working tree (`integrations/pagespeed/commands/collect.ts`, `integrations/pagespeed/README.md`, `integrations/tests/pagespeed.test.ts`):
   - The PSI lab pass runs six URLs at a time. A URL's mobile and desktop calls stay in turn, never at the same time.
   - The CrUX field pass runs alongside the lab pass instead of after it.

Not in scope: the other proposals below. They are background for a later decision.

seed decision from Tamdoma/tamdoma-framework#955, taken at import on 2026-12-01, not asked, decided by ivanjuras

From issues/chart/ownerless-reports/forks/leaf-scope.md, Q2:

2. #955: the leaf lands the main checkout's port, copied from `slots/955-port.patch` (saved by A from `git diff` on 2026-12-01), byte for byte unless review finds a named defect. A Pending step names the main checkout's three files for reset after the land. Rejected: rewriting the port (risks the autostash conflict for no gain).

Correction 2026-12-01 (A, while drafting): Q2's byte-for-byte rule cannot hold, because criteria 3 and 4 need new cases in `integrations/tests/pagespeed.test.ts`. Replaced by: at handoff A stashes the main checkout's three files (`git stash push -m "955 port, ownerless-reports" -- <three files>`, restorable with `git stash pop` or `git apply slots/955-port.patch`), so nothing of the port is left for the autostash to restore. The leaf starts from the patch. The Pending step for a reset after the land goes.

Exclusions: every other proposal in #955 (the decision's `Not in scope:`), including the 3-sample stop (P2) and multi-process run-folder locking (P8). The #789 sample rule (up to 5 samples, median by LCP) is unchanged.

/home/ivan/.akrogon/releases/04ea7eda86151339397addffab536d10aa89e63f/skills/chart-issues/assets/standing-design.md

Interpretation: no new machinery; proofs are the port's own cases and the existing cases in `integrations/tests/pagespeed.test.ts`, stubbed fetch over recorded responses; no live PSI call. The concurrency criteria are mechanical (timestamps or in-flight counters in the stub), one right answer each.

## Leaf architecture

- Owned surfaces: `integrations/pagespeed/commands/collect.ts` (`labPass` pool, `runPool`, `LAB_CONCURRENCY` 6, the `settleAllOrThrow` call that runs `labPass` and `fieldPass` together), `integrations/pagespeed/README.md` (+6 lines), `integrations/tests/pagespeed.test.ts`.
- `persist` and `persistSamples` write synchronously by temp file and rename (`fs.writeFileSync`, `fs.renameSync`), so in-flight calls in one process do not interleave inside them (C); no change.
- Shared state the change alters: `labPass` and `fieldPass` now both update the in-memory `file` and call `persist` while the other runs. Open for the plan: confirm each pass writes only its own fields of each entry and that a persist from one pass never drops the other pass's latest fields.
- The main checkout's uncommitted copy of the port is stashed by the door at handoff (`git stash push` naming the three files), so akrogon's `git rebase --autostash` (`akrogon/src/sync.ts`) has nothing of it to restore after the land.
