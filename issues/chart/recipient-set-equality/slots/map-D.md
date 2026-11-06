# Territory Map: recipient-set-equality (Seat D)

## Systems Model (Stocks, Flows, Broken Loop)
- **Stocks**: (1) Receipt (`ReceiptEntry.applied.notification_emails` in `.spec/shared/business/integrations/formspark.yaml`), (2) Pending update intent (`UpdateIntent.prior` and `UpdateIntent.change.notification_emails` in `.spec/shared/business/integrations/formspark-update-intents/<key>.yaml`), (3) Remote form (`form.notificationEmails` on Formspark `/forms/{id}`), (4) Caller input (`ProvisionFormInput.recipients`, `UpdateChange.notificationEmails`).
- **Flows**: `updateDelta` (gates `PATCH`), `PATCH /forms/{id}` -> `GET /forms/{id}` read-back (`remoteMismatches`), intent reconciliation (`sameIntentChange`, `appliedMatches`, `remoteMismatches`), post-reconcile and unrelated drift (`unrelatedDrift` -> `diffApplied`), provision create/recorded verification (`driftProblems` -> `diffApplied`), and provision input-vs-receipt check (`runProvision` `recipient-diff`).
- **Broken Reinforcing Loop**: `PATCH` succeeds remotely, but Formspark returns `notificationEmails` in its own order. Positional `sameStrings` in `remoteMismatches` fails read-back (`unexpected-remote-state`), keeping the receipt stale and leaving the pending intent on disk. Rerunning with the remote order fails `sameIntentChange` (`intent-conflict`); rerunning with the original order fails `remoteMismatches` on reconcile again. Meanwhile, `diffApplied` in `settings.ts` holds a duplicate inline positional check that flags `settings-drift` on reordered recipients in both `update` and `provision`.

## 1. Material Forks & 2. Downstream Consequences

### F1: Recipient-set equivalence semantics and duplicate handling
- **Options**:
  - **F1a (Pick)**: Set equivalence over trimmed strings: `sameRecipients(a: readonly string[], b: unknown): boolean` checks `Array.isArray(b)` with all string items, builds `Set`s of trimmed entries, and requires `left.size === right.size && [...left].every((v) => right.has(v))`. Deduplicate trimmed `notificationEmails` / `recipients` at parse (`parseUpdateChange`, `parseProvisionInput`) with `[...new Set(...)]`.
  - **F1b**: Sorted-array (multiset) comparison (`a.length === b.length` after sorting copies).
  - **F1c**: Length check plus `a.every((v) => b.includes(v))` without `Set`.
- **Reason & Cost**: Recipient lists represent a set of target mailboxes; `Set` equality is exact, handles `unknown` JSON read-back safely in one predicate, and is O(n) for `<= 100` emails. Cost: negligible allocation.
- **What each breaks or invites later**:
  - **F1a**: None for recipient sets; must not be used for ordered non-recipient arrays.
  - **F1b**: If a caller passes duplicate emails and Formspark deduplicates remotely, multiset length differs on read-back and re-triggers `unexpected-remote-state`.
  - **F1c**: Classic asymmetry defect: `['a@x.com', 'a@x.com']` against `['a@x.com', 'b@x.com']` passes length and `every(includes)`, silently ignoring missing `'b@x.com'`.

### F2: Single source of truth for recipient comparison (1a remove redundancy)
- **Options**:
  - **F2a (Pick)**: Export `sameRecipients` from `integrations/formspark/settings.ts`; use it inside `diffApplied` (deleting the duplicate inline `.every((email, index) => ...)` loop) and import it in `provision-run.ts` (`runProvision` `recipient-diff`) and `update-run.ts` (`sameIntentChange`, `appliedMatches`, `remoteMismatches`, `updateDelta`). Remove `sameStrings` from `provision-run.ts`.
  - **F2b**: Mutate `sameStrings` in `provision-run.ts` to unordered set equality and import it into `settings.ts`.
  - **F2c**: Patch only `update-run.ts` comparers and leave `settings.ts` / `provision-run.ts` positional.
- **Reason & Cost**: `settings.ts` is already the shared leaf module imported by both `provision-run.ts` and `update-run.ts`. Naming the helper `sameRecipients` prevents accidental unordered comparisons on unrelated arrays (lock B). Cost: 3 source files and their test suites.
- **What each breaks or invites later**:
  - **F2a**: Cleanly removes `sameStrings`; no external callers exist in the repo.
  - **F2b**: Creates a circular import (`settings.ts` <-> `provision-run.ts`) and a misleading generic name (`sameStrings`) that invites unordered bugs on ordered arrays later.
  - **F2c**: Leaves `diffApplied` positional — right after reconciling an intent, `runUpdate` calls `diffApplied` and emits false `settings-drift` info; subsequent `formspark provision` runs fail recorded-entry verification with `settings-drift`, and `POST /forms` read-back in `provision` breaks if Formspark reorders on create.

### F3: Recorded order in `ReceiptApplied.notification_emails` and `UpdateIntent.change`
- **Options**:
  - **F3a (Pick)**: Keep recording the caller's requested (trimmed, deduplicated) order in `toIntentChange`, `createPayload`/`toApplied`, and `Object.assign(entry.applied, intentChange)`, while all 6 comparers treat recipient order as immaterial via `sameRecipients`.
  - **F3b**: Overwrite `entry.applied.notification_emails` with `readBack.notificationEmails` order or lexicographically sort on save.
- **Reason & Cost**: Preserves human-authored order in `formspark.yaml` and keeps existing receipt-mapping assertions valid while making order differences invisible to every state check. Cost: zero.
- **What each breaks or invites later**:
  - **F3a**: None once all 6 comparers use `sameRecipients`.
  - **F3b**: Creates noisy `.spec` receipt diffs whenever Formspark's internal ordering differs from input, and breaks existing unit tests asserting `entry.applied.notification_emails` equals the requested array.

## 3. Practitioner Questions, Pitfalls & External Operations
- **Existing test asserting the bug**: In `integrations/tests/formspark-domain.test.ts`, section `describe('diffApplied')` -> `test('notification email order matters')` explicitly expects `settings-drift` when `notificationEmails` is reversed. This test must be inverted to assert `[]` (no drift) on reordered recipients while still asserting drift on added/removed recipients.
- **Stuck-key recovery path (lock 7a)**: In `runUpdate` (`integrations/formspark/update-run.ts`), when a pending intent exists on disk (`prior` = old single email, `change` = two emails in order A) and the remote form already holds the two emails in order B:
  1. Rerunning `formspark update` with order A or order B passes `sameIntentChange(pending.change, requested)` and enters `reconcile`.
  2. `delta = updateDelta(reconcile.prior, parsed.change)` computes the 2-email change against `reconcile.prior`.
  3. `appliedMatches` validates `entry.applied` against `reconcile.prior` (or `{ ...reconcile.prior, ...reconcile.change }` if receipt save succeeded before crash).
  4. `remoteMismatches(intentChange, form)` returns `[]`, entering the `intent-reconciled` branch: `entry.applied` is updated, `formspark.yaml` is saved, the intent file is deleted, `diffApplied` emits no drift, and **zero** `PATCH` requests are sent.
- **Other integrations**: No other integration (`lens`, `portal`, `seo-spider`, `pagespeed`, `hyperframes`, `_internal`) shares `sameStrings` or compares recipient sets. `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` (`checkRetainedReadBack`) checks a retained fixture form with fixed read-back order and is outside the `formspark` CLI comparers.
- **External operations**: Live `formspark update` / `provision` perform HTTP calls (`GET /me`, `GET /workspaces`, `GET /forms/{id}`, `PATCH /forms/{id}`, `POST /forms`). Per lock 4a, live calls require an operator grant; local proof runs via `bun test` on `integrations/tests/formspark-*.test.ts` with stubbed `fetch`.

## 4. Evidence
- **operator** | `issues/chart/recipient-set-equality/INTAKE.md` (sections `Observation`, `Location`, `Expected behavior`, `Source: operator door pane t3k 2026-11-05`) | Read 2026-11-05
- **practitioner** | `issues/chart/recipient-set-equality/forks/signposts.md` (section `Taken`) & `slots/map-brief.md` (section `Locks`) | Read 2026-11-05
- **better-than-training** | `integrations/formspark/update-run.ts` (`toIntentChange`, `sameIntentChange`, `appliedMatches`, `remoteMismatches`, `updateDelta`, `unrelatedDrift`, `runUpdate`) | Read 2026-11-05
- **better-than-training** | `integrations/formspark/provision-run.ts` (`sameStrings`, `driftProblems`, `runProvision`) | Read 2026-11-05
- **better-than-training** | `integrations/formspark/settings.ts` (`createPayload`, `toApplied`, `diffApplied`) | Read 2026-11-05
- **better-than-training** | `integrations/formspark/input.ts` (`recipientProblems`, `parseProvisionInput`), `integrations/formspark/update-input.ts` (`parseUpdateChange`), `integrations/formspark/receipt.ts` (`ReceiptApplied`, `loadReceipt`, `saveReceipt`) | Read 2026-11-05
- **better-than-training** | `integrations/tests/formspark-domain.test.ts` (`describe('diffApplied')`), `integrations/tests/formspark-update.test.ts` (`describe('interrupted runs (criterion 5)')`, `describe('unrelated drift (criteria 4 and 6)')`), `integrations/tests/formspark-provision.test.ts` (`describe('recorded entries (criteria 4 and 8)')`) | Read 2026-11-05

## 5. Fog
- Whether the Formspark API ever alters email casing (e.g., lowercasing mixed-case local/domain parts) on `POST`/`PATCH` read-back in addition to reordering; `#556` only exhibited reordering of lowercase addresses.
