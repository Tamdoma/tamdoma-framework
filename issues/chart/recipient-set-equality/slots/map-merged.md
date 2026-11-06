# Merged map: recipient-set-equality (#556)

Sources: A's reading, slots/map-B.md, map-C.md, map-D.md. Read 2026-11-05.

## Stock, flows, loop (A,B,C,D)

- Stocks: receipt `applied.notification_emails` (formspark.yaml), pending intent (`prior` + `change`), remote form `notificationEmails`. (D) caller input too.
- Flows: `updateDelta` gates the PATCH, intent saved, PATCH, GET read-back (`remoteMismatches`), receipt saved, intent removed; reconcile by GET for a pending intent (`sameIntentChange`, `appliedMatches`, `remoteMismatches`); drift via `diffApplied` (settings.ts) in update and provision; provision input-versus-receipt `recipient-diff`.
- Loop (A,B,C,D): the provider returns recipients reordered, read-back calls it a mismatch, the receipt stays stale and the intent stays pending; a rerun in remote order is refused `intent-conflict` before any request (C), so the key blocks every later update. Reinforcing block.
- (A) one positional rule, written twice: `sameStrings` (provision-run.ts:93, imported by update-run.ts:10) and an inline copy in `diffApplied` (settings.ts:66-69). Six readers.

## Q1 where the rule lives (agree)

- (B,C,D) one recipient-named function in settings.ts (`sameRecipients`), read by all six: `sameIntentChange`, `appliedMatches`, `remoteMismatches`, `updateDelta`, provision `recipient-diff`, `diffApplied`. Delete `sameStrings` and the inline copy. (C,D) settings.ts is the leaf module both run files already import; moving it the other way makes a cycle. (B,C,D) a generic unordered name would invite reuse on ordered arrays.
- Rejected by all: patch only `remoteMismatches` (stuck key stays stuck, provision keeps false drift); sort records at save (record churn, old records still need the compare).

## Q2 what "same recipients" means (differ)

- O1 multiset: same strings, same counts, any order (C pick). Changes only order sensitivity. Cost: if the provider dedupes, a duplicate-intended list still mismatches.
- O2 set: duplicates collapse (B pick). Cost: a duplicate-only change sends no PATCH and shows no drift.
- O3 set plus dedupe at both parse boundaries (`parseUpdateChange`, `parseProvisionInput`) (D pick). Cost: a new input rewrite; changes stored record content.
- Rejected by all: case folding or other normalization (no provider evidence; inputs already trimmed at parse).
- (D) a length-plus-`includes` check is asymmetric: `[a,a]` vs `[a,b]` passes. Any option must avoid it.

## Q3 recovery of the stuck key (agree)

- (B,C,D) no new command, no manual intent deletion, no extra PATCH. With Q1 at `sameIntentChange` and `remoteMismatches`, a rerun in either order enters the existing reconcile branch: GET, receipt saved from the intent change, intent removed, zero PATCHes. (C) missing `appliedMatches` gives `unexpected-receipt-state` after a crash between receipt save and intent removal; missing `updateDelta` sends a needless PATCH on a reorder-only change. (C) the live rerun on the client form needs an operator grant (4a); `intent-reconciled` is its evidence.

## Q4 receipt order (agree)

- (B,C,D) keep the intended order already recorded; never adopt the remote order (update flow's no-adopt rule, C). No schema change, no migration (C).

## Pitfalls (C,D)

- (C) compare copies or counts; never sort in place: the loaded receipt and intent are saved later in the same run.
- (C) remote `notificationEmails` is cast to `string[]` unchecked (update-run.ts:160, settings.ts:66); the new function returns mismatch on non-strings, never throws.
- (B,C,D) `formspark-domain.test.ts` `notification email order matters` pins the defect and must invert; the mock client returns sent order, so read-back cases need reversed order.

## Scope edge (differ)

- (C) `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts:973` compares read-back recipients with `JSON.stringify` against a fixed fixture: could false-fail on a reordering provider. (D) a retained fixture proof outside the CLI comparers; out of scope.
- (C) spam words are one hashed string and scopes use membership, so recipients are the only array these comparers touch.

## Where slots differ

- Q2: multiset (C), set (B), set plus parse dedupe (D).
- Scope edge: proof script in (C open) or out (D).
