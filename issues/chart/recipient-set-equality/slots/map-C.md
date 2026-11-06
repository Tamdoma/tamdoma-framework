# Territory map: recipient-set-equality (seat C)

## System trace
Stocks: receipt `applied.notification_emails`, pending intent (`prior` + `change`), remote form.
Flows: `updateDelta` -> save intent -> PATCH -> read-back (`remoteMismatches`) -> save receipt -> remove intent; reconcile-by-GET for a pending intent; `diffApplied` drift reads in provision and update.
Loop: provider returns recipients reordered -> read-back called a mismatch -> intent kept, receipt stale -> rerun in the remote order called `intent-conflict` -> key blocked for every later update. One wrong equivalence rule, read at five points, keeps the block alive.

## Forks

### F1. Where the one equivalence rule lives
- O1: patch only `remoteMismatches` (the intake location). Breaks later: the already-stuck key stays stuck when rerun in remote order (`sameIntentChange` refuses before any GET), and provision still reports false drift. Rejected.
- O2: change `sameStrings` (provision-run.ts) to unordered and reuse it everywhere, including the duplicated positional check inside `diffApplied` (settings.ts). Cost: `settings.ts` cannot import from `provision-run.ts` (provision-run already imports settings), so the helper must move into `settings.ts` or a leaf module and both run files import it.
- O3: canonicalize by sorting recipients at parse/save/read boundaries. Breaks later: rewrites stored receipt and intent order, needs old unsorted records to still compare, and the remote read still needs a sorted copy, so it is O2 plus record churn. Rejected.
- Pick O2, renamed to a recipient-specific name (for example `sameRecipients`) in `settings.ts`, used by `sameIntentChange`, `appliedMatches`, `remoteMismatches`, `updateDelta`, the provision `recipient-diff` check, and `diffApplied`. Reason: removes the duplicated comparison instead of adding a sixth copy. Cost: touches three files. Later risk if the generic name `sameStrings` is kept with new meaning: a future ordered-list caller silently gets set semantics. The rename removes that invite.

### F2. How an already-stuck key recovers (lock 7a)
- Stuck state from intake: receipt holds the old single recipient, intent `change` holds `[ops, info]`, remote holds `[info, ops]`.
- Rerun with the original order passes `sameIntentChange` even today and reaches reconcile; rerun with the remote order (what the operator actually tried) is refused as `intent-conflict` before any request.
- Pick: no new recovery command and no manual intent deletion. With F1 applied at `sameIntentChange` and `remoteMismatches`, either rerun order reconciles by GET in the existing reconcile branch: receipt saved from the intent change, intent removed, no PATCH on that branch. Cost: recovery still needs one rerun of the same recipient set in the client repo, which needs an operator grant (lock 4a).
- Breaks later if `appliedMatches` is missed: a run interrupted after the receipt save, with the receipt in the other order, fails the prior/intended checks and reports `unexpected-receipt-state` instead of retiring the intent. If `updateDelta` is missed: a reorder-only fresh change still writes an intent and sends a needless PATCH, recreating the stuck-risk window.

### F3. Exact meaning of "same recipients"
- O1 multiset: same length, same exact strings, same counts, any order. O2 true set: duplicates collapse. O3 set plus lowercasing/trimming inside the comparator.
- Pick O1. Reason: inputs are already trimmed at both parse boundaries and nothing dedupes or lowercases today, so O1 changes only order sensitivity and hides nothing else. Cost: a duplicate-intended list that the provider dedupes would still mismatch (see Fog).
- Breaks later: O2 would let a duplicate recipient pass read-back and drift checks, and `updateDelta` would skip the PATCH that removes it. O3 would hide case differences the receipt records exactly, with no provider evidence that it rewrites case.

### F4. Which order the receipt stores after success
- O1 keep the intended order (current behavior: receipt saved from `intentChange`, remote values never adopted). O2 adopt the remote read-back order.
- Pick O1. Reason: with F1 in place, stored order no longer affects any internal comparison, and the receipt stays a record of what was intended (lock 3a). Cost: receipt order can differ from remote order permanently, which can confuse a human diffing the two.
- Breaks later: O2 breaks the "never adopt remote" rule the update flow states for drift, and churns the receipt if provider order is unstable between GETs. Either way, order-sensitive consumers outside `integrations/` still exist: `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` compares `notificationEmails` with `JSON.stringify`. Decide at handoff whether that proof script is in scope; if it proves this fix, it can false-fail.

### F5. Scope boundary
- Apply unordered semantics to recipients only (`notificationEmails`, `notification_emails`, provision `recipients`). No other array flows through these comparers: spam words are one trimmed string compared by sha256, scopes already use membership, the rest are scalars.
- No schema change: receipt `formspark-receipt-v1` and intent `formspark-update-intent-v1` keep the same fields and meaning, old pending intents stay valid, no migration. Cost of the alternative (schema bump or sorted storage) is migration risk for zero behavior gain.
- Breaks later if widened: a generic unordered string-list helper invites reuse on lists where order does mean something.

## Practitioner questions, pitfalls, external operations
- Q1: Does Formspark attach meaning to recipient order (a primary recipient, threading) or dedupe/lowercase on PATCH? The observed reorder suggests order is not preserved, but that is one practitioner observation, not a documented guarantee.
- Q2: Is the stuck client key still in the intake state today, and will the operator grant one rerun in the client repo after the fix lands?
- Pitfall: the comparator must not sort in place. Its inputs are loaded receipt and intent objects that are saved later in the same run, so in-place sorting silently rewrites record order. Sort copies or count with a map.
- Pitfall: remote `notificationEmails` elements are cast to `string[]` unchecked in `remoteMismatches` and `diffApplied`. The new comparator must return mismatch, not throw or coerce, on non-strings.
- Pitfall: existing tests use a mock client that returns recipients in sent order. New cases need the mock to return reversed order on the read-back GET specifically.
- External operations: the fix itself calls none. Proof calls it needs before handoff: mocked tests in `integrations/tests/formspark-update.test.ts` (reordered read-back after PATCH succeeds and clears the intent; pending intent plus rerun in the other order reconciles with zero PATCHes; reorder-only change sends no PATCH and writes no intent; a genuinely different set still fails), `formspark-domain.test.ts` (`diffApplied` reordered returns no problems), and `formspark-provision.test.ts` (reordered remote and input produce no drift or `recipient-diff`). A live rerun on the stuck client form is a real Formspark GET flow in another repo and needs the operator grant (lock 4a); the `intent-reconciled` info line is the live evidence of the no-PATCH branch, since artifacts do not record request counts.

## Evidence (all read 2026-11-05)
- Operator tier: INTAKE.md (door pane t3k, 2026-11-05) for scope and locks; signposts Taken as summarized in the brief.
- Practitioner tier: intake observation from project MDConsultingNY/archival-aesthetics, 2026-11-04 (direct GET showed the same two recipients reversed; rerun refused with `intent-conflict`).
- Better-than-training (inspected code): `integrations/formspark/update-run.ts` (`sameIntentChange`, `appliedMatches`, `remoteMismatches`, `updateDelta`, `runUpdate` reconcile and read-back branches, `UpdateIntent`, intent validator); `provision-run.ts` (`sameStrings`, `recipient-diff` check, `driftProblems`); `settings.ts` (`diffApplied` duplicates the positional compare, `toApplied`); `update-input.ts` `parseUpdateChange` and `input.ts` `recipientProblems`/`parseProvisionInput` (trim, plausible-email check, no dedupe, no lowercasing); `receipt.ts` (`ReceiptApplied`).
- Better-than-training (search): `sameStrings` under `integrations/` has exactly the callers named in F1, all recipient lists; no other integration shares it. Test names in `formspark-update.test.ts` confirm existing interrupted-run cases assert reconciliation without a second PATCH.

## Fog
- Whether provider order is stable between GETs, sorted, or arbitrary is unknown from one observation. The comparator pick is immune either way; the adopt-remote-order option in F4 is not.
- Whether the provider dedupes duplicate recipients is unknown. If it does, F3 O1 still reports a mismatch for a duplicate-intended change and a second, smaller defect remains.
- Whether anything in client repos compares receipt recipient order exactly cannot be checked from here (no client `.spec`, lock 4a).
- Whether `emailThreading` or delivery behavior depends on recipient order is unstated anywhere I read. No question can be formed beyond Q1 until provider behavior is checked.
