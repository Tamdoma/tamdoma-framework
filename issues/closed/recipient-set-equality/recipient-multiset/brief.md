# Brief: recipient-multiset

## What

Formspark recipient lists compare equal when they hold the same addresses the same number of times, in any order. One function in `integrations/formspark/settings.ts` does this comparison, and every recipient check in update and provision uses it: intent identity, receipt match, read-back, update delta, provision input check and settings drift. The old positional `sameStrings` and the positional loop in `diffApplied` are removed. Receipts and intents keep the order of the request that wrote them.

## Why

`formspark update` added a recipient on MDConsultingNY/archival-aesthetics. Formspark applied it but returned the two addresses in reverse order. The read-back called that a mismatch, so the receipt stayed stale and the pending intent stayed. A rerun in the remote order was then refused `intent-conflict`, which blocks every later update on that key (Tamdoma/tamdoma-framework#556).

## Done-criteria

1. An update whose PATCH succeeds and whose read-back returns the same recipients in another order reports success, writes the requested recipients to the receipt and removes the intent.
2. With a pending intent whose change is already on the remote form in another order, a rerun with the recipients in either order reconciles: the receipt is updated, the intent is removed and no PATCH is sent.
3. A run stopped after the receipt save, where the receipt holds the intended recipients in another order than the intent, retires the intent with no PATCH.
4. A change that only reorders the recorded recipients sends no PATCH and writes no intent.
5. Reordered recipients cause no settings drift in update or provision, and no input-versus-receipt recipient notice in provision.
6. Different recipients stay unequal: an added, removed or changed address, or a changed duplicate count, still produces a PATCH delta, a pending-intent conflict, a read-back mismatch or drift as today. A present remote recipient value that is not a list of strings reports a mismatch or drift.
7. Comparing recipients never reorders a stored list: a pending intent keeps its stored order, and the receipt holds the order of the request that succeeded.
