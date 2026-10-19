# Review A: formspark-settings-update

Base `5c32d6c4bdc9bb730e8457159f2fe78858bbb6a7`, reviewed head `49f00232f` (product diff `5b9fe6d67` + trailer-only citation). Debate `no`, so no positions/rebuttals. Evidence: `check formspark-update-tests: 0` (32/32 green on head), `check formspark-suite: 0` (491/491), `akrogon verify` green on `5b9fe6d67`, `check g7c-update-proof: 0` (live PATCH emailThreading only, DELETE+404+absence). Diff inspected in full against brief, design, plan D1–D8.

## Fix

### F1 — The update intent's receipt-identity binding is recorded but never enforced

Source: a real user action — the receipt is operator-editable YAML, and provision's own `unresolved-create-intent` problem explicitly instructs the operator to "repair the receipt". If `form_id`, `name`, or `workspace_id` on the entry changes while an update intent is pending (receipt repaired between the interrupted update and the next run), `update-run.ts` reconciles anyway: the reconcile path compares only `entry.applied` against `intent.prior`/`intent.change` (`appliedMatches`) and the remote via `remoteMismatches`. `intent.form_id`, `intent.workspace_id` and `intent.name` are written by `saveIntent` and never read anywhere.

Consequence today: an interrupted update followed by a receipt repair makes the next run reconcile against a form the intent does not name — a PATCH or receipt adoption directed at the wrong form, exactly the outcome the intent's identity binding and criterion 5's "any other receipt state stops with a diagnostic and is not adopted" exist to prevent. The brief's contract is "bound to the receipt identity"; as implemented the binding is decorative.

Also under F1, same mechanism: `loadUpdateIntent` validates `schema` and `key` only. A malformed intent missing `prior` or `change` makes `appliedMatches`/`sameIntentChange` wildcard-true over the missing fields, so a corrupt intent can retire itself or claim a match instead of stopping with a diagnostic — the same class the receipt loader rejects hard.

Criterion: 5 (interrupted-run rules) and the brief's intent-binding line. Repair: compare `intent.form_id === entry.form_id`, `intent.workspace_id === entry.workspace_id`, `intent.name === entry.name` before reconciling and stop with a diagnostic on mismatch; validate the intent's `prior`/`change` shape at load so a malformed file stops rather than wildcard-matching.

## Nits

### N1 — Unused `upsertEntry` import in `update-run.ts`

`integrations/formspark/update-run.ts:9` imports `upsertEntry` and never calls it (applied is mutated via `Object.assign` before `saveReceipt`). No consequence today; deferred since a lint pass does not flag it. Would matter only if the import boundary rules start checking unused exports.

### N2 — `intentPath` sanitization collision only from hand-edited receipt keys

`site/contact` → `site__contact` collides with a literal `site__contact` key. Provision-validated keys (`KEY_SEGMENT` allows `[a-z0-9-]` only) can never produce `__`, so the collision needs a hand-written receipt key, which sits outside validated inputs. Deferred: no provision path produces it; a receipt-format validation gate would subsume it.

## Doc check

`integrations/formspark/README.md` gained one accurate `update` line matching the real CLI (`bun run integration formspark update --key <key> --change <JSON> --agent-acknowledged-write true`, verified against `_runner.ts` and the green tests). No other doc names formspark commands (`integrations/docs/` has no formspark page; no AREA.md in the diff). No AREA.md paths to verify.

## Verification reruns

None — the green runs on the head are current and no diff changed since. `git status` clean outside `issues/` at review time.

## Verdict: fix

One Fix (F1) against the intent-binding contract; N1/N2 deferred. After F1 lands, the reconcile path needs a test covering a receipt-identity change and a malformed intent under criterion 5.
