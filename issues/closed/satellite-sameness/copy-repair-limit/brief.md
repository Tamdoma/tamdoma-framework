# Brief: copy-repair-limit

## What

Content-verify no longer keeps a per-page lifetime copy-repair limit: it neither halts `VERIFY_COPY_REPAIR_LIMIT` on a page with a recorded `copy_repairs` row nor writes new rows. Existing ledgers with rows still validate and the rows have no effect. The verify instructions say that repeated copy repair is bounded by the shared repair-round rule in `_shared/common-boilerplate.md` HALT Protocol (prose, followed by the agent), not by a mechanical cap.

## Why

Tamdoma/tamdoma-framework#465: rows written by the #428 false list-marker findings survived the detector fix and halted later, unrelated real copy repairs on 55 pages; the operator had to hand-delete ledger rows. Any future detector fix would leave the same stale rows. Per-page memory from past detectors is the defect class.

## Done-criteria

1. A network whose ledger holds a `copy_repairs` row for a page, with a changed body and a new copy finding on that page, gets that page's paragraphs repair in `repairs.json` instead of halting. Shown red on the base.
2. A fail verdict with copy findings writes no `copy_repairs` rows to the ledger.
3. A ledger carrying legacy `copy_repairs` rows still passes the ledger schema and every ledger read in content-verify.
4. verify.md no longer names `VERIFY_COPY_REPAIR_LIMIT` and states that copy repair rounds follow the shared HALT Protocol round bound.
