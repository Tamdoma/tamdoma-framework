# Plan: recipient-multiset

Leaf: `issues/open/recipient-set-equality/recipient-multiset`
Worktree: `/home/ivan/.akrogon/worktrees/framework/recipient-multiset` (branch `recipient-multiset`)
Base: `AKROGON_BASE=e429308afb88cc067e2d299964a9519a8dd02725`

The design carries no `Open for the plan:` questions; the fork's binding decisions 1a-4a and corrections 3a/4a are adopted as D1-D4 below.

## Decisions

- **D1 — `sameRecipients` in `settings.ts` (design 1a/2a).** `export function sameRecipients(intended: readonly string[], actual: unknown): boolean` — true only when `actual` is an array of strings, same length as `intended`, and equal after sorting copies. Exact strings: no trim, no case fold, no dedupe. Sorts copies so neither argument is reordered (criterion 7).
- **D2 — All six recipient comparers route through it (design 1a).** `diffApplied` (`settings.ts`), `sameIntentChange`, `appliedMatches`, `remoteMismatches`, `updateDelta` (`update-run.ts`), and the provision input-versus-applied recipient check (`provision-run.ts`). `sameStrings` is deleted from `provision-run.ts`; `update-run.ts` drops that import and imports `sameRecipients` from `settings.ts` alongside the existing `diffApplied`/`sha256Hex` import.
- **D3 — No new command, migration or schema (design 3a/4a).** A rerun of a reorder-equal change reconciles through the existing branch: GET, receipt saved from the rerun's equivalent change, intent removed, zero PATCHes. The receipt and intent keep their stored order; the remote order is never adopted.
- **D4 — Serial-solo.** One implementation unit (the comparator plus its six call sites) is the whole wave; shared paths across any split, so A implements the plan itself with no workers.
- **D5 — No credentials.** `akrogon status recipient-multiset` prints no `Missing:` lines and the design names no env values; every proof runs against the existing mocked Formspark client in-process.
- **D6 — Docs: none affected.** `integrations/formspark/README.md`, `integrations/docs/*.md` and the formspark library files make no claim about recipient ordering; `run-formspark-build-wiring-proof.ts` is excluded by the design.
- **D7 — Existing expectation inverted, not deleted.** `formspark-domain.test.ts` `notification email order matters` becomes `notification email order does not matter`, expecting `[]` — same boundary, opposite result.

## Read-first paths

- `integrations/formspark/settings.ts` — `diffApplied` recipient block; `sameRecipients` lands here (D1).
- `integrations/formspark/update-run.ts` — `sameIntentChange`, `appliedMatches`, `remoteMismatches`, `updateDelta`, reconcile/read-back flow; `Run order` comment at top is normative.
- `integrations/formspark/provision-run.ts` — `sameStrings` (deleted), recipient-diff info check, `driftProblems`.
- `integrations/formspark/receipt.ts` — `ReceiptApplied`/`ReceiptEntry` shapes the compared lists live in.
- `integrations/formspark/update-input.ts` — `UpdateChange`; recipient validation stays upstream and unchanged.
- `integrations/tests/formspark-update.test.ts`, `formspark-provision.test.ts`, `formspark-domain.test.ts` — existing harnesses (`stubApi` mock fetch, `makeRepo`, `receiptEntry`, `makeIntent`, `formBack`, `appliedFixture`, `formFixture`); all new cases reuse them.
- `integrations/formspark/README.md` — confirmed free of ordering claims (D6).
- `docs/reference-index.md`, `learnings/LESSONS.md` — grounding. Relevant lessons: `Test-Change:` trailers are single lines each covering every touched test path (2026-10-24); `bun test <path>` needs the `./` prefix (2026-09-13, applied in the commands below).
- `issues/chart/recipient-set-equality/forks/recipient-equivalence.md`, `signposts.md` — locked decisions the design cites.

## Needed interfaces

- `sameRecipients(intended: readonly string[], actual: unknown): boolean` — the one new export (D1).
- Existing only: `diffApplied(applied, form)`, `loadReceipt`/`saveReceipt`, `intentPath`/`intentDir`, `runIntegrationCli`, `bun test`, `akrogon run-check --name <label> -- <cmd>` → `check <label>: <exit> <path>` on stderr.

## Checklist grouped into waves

Plan-time test commit (this pass, before product code):

- [x-pending-run] `integrations/tests/formspark-update.test.ts` — new `recipient multiset order` describe: reorder read-back (C1), pending-intent reconcile in both orders (C2), retire-after-save with receipt order kept (C3+C7), reorder-only no-PATCH/no-intent (C4), reorder no-drift on update and reconcile paths (C5), changed/added/removed/dup-count still PATCH (C6), intent-conflict on changed recipients incl. dup count (C6), read-back mismatch kept on different addresses/dup count/non-list (C6)
- [x-pending-run] `integrations/tests/formspark-provision.test.ts` — new `recipient order` describe: reorder produces no recipient-diff and no drift (C5), dup-count input still reports recipient-diff (C6), remote non-list `notificationEmails` still drifts (C6)
- [x-pending-run] `integrations/tests/formspark-domain.test.ts` — `sameRecipients` unit describe (equality, inequality incl. dup count and non-list/non-string, input order preserved: C6+C7) and the inverted `diffApplied` order expectation (C5, D7)

Wave 1 (serial-solo, D4):

| Unit | Owned paths | Shared test resource | Must land first |
| --- | --- | --- | --- |
| U1 `sameRecipients` + six call sites + `sameStrings` deletion | `integrations/formspark/settings.ts`, `integrations/formspark/update-run.ts`, `integrations/formspark/provision-run.ts` | none | plan-time test commit |

Docs: no agent or human doc affected (D6).

## Verification — done-criteria → observations

Every proof runs inside this worktree against the stubbed fetch client (`stubApi`/`formBack`); no real Formspark call, no env values. Commands run through `akrogon run-check`; the three file-level runs cover all criteria. Size: seconds each. Rerun trigger: any change under `integrations/formspark/` or the three test files; the run-check logs are the recordings B replays in review.

### C1 — reordered read-back after PATCH reports success, saves requested order, removes intent

- Test: `recipient multiset order > a PATCHed recipient change whose read-back reorders still reports success, saves the requested order and removes the intent` in `formspark-update.test.ts`. Mock `patch` applies the body then reverses `notificationEmails` on the stored form, reproducing the observed Formspark behavior from the brief's incident.
- Observation: before — positional `remoteMismatches` reports `unexpected-remote-state`, intent kept, run fails. After — `ok: true`, one PATCH, `applied.notification_emails` equals the requested order, intent file gone.
- Command: `akrogon run-check --name update-tests -- bun test --isolate ./integrations/tests/formspark-update.test.ts`
- Conditions checked: the read-back compare must stay equal across order (case itself), and must not adopt remote order — receipt assert is the *requested* order (D3/D4, caught by the equality assertion failing if remote order were copied).

### C2 — pending intent already on remote in another order reconciles on rerun in either order

- Test: `a pending intent already on the remote in another order reconciles with no PATCH when rerun in %s` (`the stored intent order` / `the remote order`). Remote holds `['d','c']`; intent holds `['c','d']`.
- Observation: before — `the remote order` row is refused `intent-conflict` (positional `sameIntentChange`) and `the stored intent order` row stops `unexpected-remote-state` (positional `remoteMismatches`). After — both rows `ok: true`, zero PATCHes, receipt holds the rerun's own order (correction 3a), intent removed.
- Command: same `update-tests` run.
- Conditions checked: reconcile must happen through the existing no-PATCH branch (PATCH count assert), in *either* requested order (two rows), saving the rerun's order not the remote's (equality assert on `applied`).

### C3 — stop after receipt save retires the intent with no PATCH (order-independent)

- Test: `a run stopped after the receipt save, the receipt holding the intended recipients in another order than the intent, retires the intent with no PATCH and keeps the receipt order`. Receipt `['c','d']`, intent `['d','c']`, remote `['d','c']`.
- Observation: before — `appliedMatches`/`remoteMismatches` positional both miss → `unexpected-remote-state`. After — `ok: true`, zero PATCHes, intent gone, receipt file byte-identical.
- Command: same `update-tests` run.
- Conditions checked: the retire branch must not rewrite the receipt — byte-identical file assert (C7); must not PATCH — call count assert.

### C4 — reorder-only change sends no PATCH and writes no intent

- Test: `a change that only reorders the recorded recipients sends no PATCH and writes no intent`. Receipt `['a','b']`, remote `['b','a']`, request `['b','a']`.
- Observation: before — positional `updateDelta` emits `notificationEmails`, so an intent is written and one PATCH sent. After — empty delta → `already-applied` info only, zero PATCHes, no intent file, receipt byte-identical.
- Command: same `update-tests` run.
- Conditions checked: no intent is even created (file absent, not written-then-removed), receipt untouched (byte-identical), remote reorder not reported as drift (`problems`/`info` asserts — see C5).

### C5 — reordered recipients produce no settings drift and no recipient-diff notice

- Tests: update side — `a reordered remote recipient list reports no settings drift beside a real change` (non-reconcile path through `unrelatedDrift`/`diffApplied`) and `a reconciling run reports no drift for a remote holding the recipients in another order` (reconcile path's `diffApplied` info report). Provision side — `input and remote recipients in another order produce no recipient-diff info and no drift` in `formspark-provision.test.ts` (input-versus-applied check plus `driftProblems` read-back). Domain side — the inverted `diffApplied` order test (D7).
- Observation: before — positional compares yield `settings-drift` info/problems and `recipient-diff` info. After — all empty.
- Commands: `akrogon run-check --name update-tests -- bun test --isolate ./integrations/tests/formspark-update.test.ts`; `akrogon run-check --name provision-tests -- bun test --isolate ./integrations/tests/formspark-provision.test.ts`; `akrogon run-check --name domain-tests -- bun test --isolate ./integrations/tests/formspark-domain.test.ts`
- Conditions checked: both update drift-report branches and both provision comparers get a case; no decision can leave one caller positional (D2's single-rule trace — every comparator routed through `sameRecipients` means the condition is unreachable for any single call site; the case set covers each call site).

### C6 — different recipients stay unequal (added, removed, changed, dup count, non-list)

- Tests (update): `a request that changes recipients by %s still sends a PATCH and lands the new list` (added/removed/changed/dup-count rows); `a rerun requesting different recipients while an intent pends is refused: %s` (changed address, changed dup count); `a read-back with %s still reports unexpected-remote-state and keeps the intent` (different addresses, different dup count); `a remote notificationEmails of %s still reports a read-back mismatch` (scalar string, numeric element, null).
- Tests (provision): `input recipients differing only in duplicate count still report recipient-diff`; `a remote non-list notificationEmails still reports settings-drift`.
- Tests (domain): `sameRecipients` inequality rows — shorter, longer, dup count, changed address, non-string element, scalar string, non-array.
- Observation: before — all pass (keep-behavior). After — still pass. Product failure caught: a comparator that relaxes more than index order.
- Commands: the three file runs above.
- Conditions checked, decision D1/D2 (compare must stay strict on everything but order): the violation a reachably-wrong comparator can make is comparing as a *set* or coercing non-arrays/non-strings.
  - Set-compare violation red: temporary edit `sameStrings` → dedupe-before-compare (`[...new Set(a)].sort().join()`); shown red on `a changed duplicate count` PATCH row, `a changed duplicate count` intent-conflict row, `a different duplicate count` read-back row, provision `duplicate count` recipient-diff row, domain `a different duplicate count` row. Edit discarded before the test commit. Red output recorded below.
  - Non-list-coercion violation red: temporary edits — `remoteMismatches` guard `Array.isArray(actual) ? actual : String(actual).split(',')` and the `diffApplied` recipient block `const actual = Array.isArray(form.notificationEmails) ? form.notificationEmails : String(form.notificationEmails).split(',')`; shown red on the update `a scalar string` read-back row, provision `a remote non-list notificationEmails` row, domain `a scalar string` row. Discarded. Red output recorded below.
  - Conditions not reachable by a wrong comparator: `null`/`non-array` remote is guarded by `Array.isArray`/`sameRecipients`'s own check — traced, no case needed beyond the coverage rows.

### C7 — comparing never reorders a stored list

- Tests: C3's byte-identical receipt assert; `a rerun requesting different recipients ... is refused` compares intent file bytes before/after; `sameRecipients` `never reorders its input lists` unit test asserts both arguments unchanged after a true compare.
- Observation: before — intent bytes already hold under refusal (passes now); C3 and the non-mutation unit test red (positional stop / missing function). After — all pass.
- Command: the three file runs.
- Condition checked: `sameRecipients` sorts copies only — the unit test fails on an in-place `.sort()` violation; the same violation class as D1's immutability clause, demonstrated by the unit test rather than a temp edit (the function does not exist to violate at plan time).

No criterion needs new proof machinery: `bun test`, `akrogon run-check`, the existing `stubApi` mock and `runIntegrationCli` all exist at `AKROGON_BASE`.

## Limitations / notes

- The C2 `remote order` row and the whole new update describe are red today through three different positional compares (`sameIntentChange`, `remoteMismatches`, `appliedMatches`); the provision rows red through `sameStrings` and `diffApplied`. The domain file is red at import until `sameRecipients` exists (D1) plus the inverted `diffApplied` expectation.
- The live rerun on the client form (MDConsultingNY/archival-aesthetics) is the operator's under grant 4a, outside this leaf.
- `check-formspark-build-wiring-proof` and `run-formspark-build-wiring-proof.ts` are off route; a false-fail there on a reordering provider seeds a new issue.

## Plan-time test evidence

Criterion reds at base (no product code yet):

- `check plan-red-update-tests: 1` — `implementation/check-plan-red-update-tests-1793875802167-460510.log`, 55 pass / 7 fail. All reds inside `recipient multiset order`: the reordered read-back (C1), both reconcile rows (C2), the retire-after-save case (C3), the reorder-only no-PATCH case (C4) and both no-drift cases (C5).
- `check plan-red-provision-tests: 1` — `implementation/check-plan-red-provision-tests-1793875806278-462769.log`, 39 pass / 1 fail: the reorder input+remote row reports `recipient-diff` today (C5).
- `check plan-red-domain-tests: 1` — `implementation/check-plan-red-domain-tests-1793875806451-463231.log`: file fails at import, `Export named 'sameRecipients' not found` (D1 missing; also covers the inverted `diffApplied` expectation and the non-mutation unit test).

Violation-case reds shown by temporary edits at plan time, all discarded before the test commit (`git status` shows only the three test files modified):

- Set-compare violation (dedupe before compare, edits `sameStrings` in `provision-run.ts`):
  - `check plan-red-dedupe-violation-update: 1` — `implementation/check-plan-red-dedupe-violation-update-1793875824487-469689.log`: reds include `a request that changes recipients by a changed duplicate count` (PATCH missing), `a rerun ... refused: a changed duplicate count` (no intent-conflict), `a read-back with a different duplicate count` (no unexpected-remote-state) — C6.
  - `check plan-red-dedupe-violation-provision: 1` — `implementation/check-plan-red-dedupe-violation-provision-1793875824667-469870.log`: red on `input recipients differing only in duplicate count` (no recipient-diff) — C6.
- Non-list-coercion violation (`String(actual).split(',')` inside `remoteMismatches` and `diffApplied`):
  - `check plan-red-coerce-violation-update: 1` — `implementation/check-plan-red-coerce-violation-update-1793875842331-474655.log`: red on `a remote notificationEmails of a scalar string` (no read-back mismatch) — C6.
  - `check plan-red-coerce-violation-provision: 1` — `implementation/check-plan-red-coerce-violation-provision-1793875842515-474916.log`: red on `a remote non-list notificationEmails` (no settings-drift) — C6.

Both violations also keep the still-positional drift rows red — expected: `diffApplied` and `updateDelta` reorder reds exist until D2 lands.
