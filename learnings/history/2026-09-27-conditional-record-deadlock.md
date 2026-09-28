# Conditional record write vs unconditional read deadlock

## Case
blueprint-route review (2026-09-27): admin-satellite-approve wrote the 0.4.0 ledger's `purchase_approval` only when an affected `new`-mode site lacked a ready domain (`pendingNewSites.length > 0`). The purchase route's `runRendererPurchase` called `checkPurchaseApproval` whenever `sitesNeedingPurchase` was non-empty, which also covers `existing`-mode sites awaiting adoption. A network of only existing-mode sites therefore approves at the gate, writes no record, then halts `PURCHASE_APPROVAL_MISSING` at purchase forever: every affected site stays unready, NETWORK_INCOMPLETE repeats, and the phase can never complete.

## Evidence
- `resolve-gate.ts`: `approval = pendingNewSites.length === 0 ? null : ...`, `current.purchase_approval = approval` only when non-null.
- `purchase-approval.ts` `runRendererPurchase`: `checkPurchaseApproval(ledger.purchase_approval ?? null, ...)` reached for any pending surface; `PURCHASE_APPROVAL_MISSING` on null.
- `PurchaseApprovalSite.mode` includes `'existing'` and `checkPurchaseApproval` validates existing sites, showing the record was designed for both modes.

## Learning
When one component conditionally writes a coordination record and another conditionally demands it, the two conditions must cover the identical surface. "Write when X, read when X-or-Y" silently deadlocks Y-only cases; "read when X, write when X-or-Y" silently no-ops. State both conditions against the same predicate (here: any pending planned-domain site), and test the reader's demand surface against the writer's narrowest condition.
