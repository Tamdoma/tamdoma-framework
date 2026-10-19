# Brief: formspark-settings-update

## What
A separate `update` command in `integrations/formspark/` takes a recorded form key and a schema-validated partial change. It reads the form, checks account, workspace and receipt identity, PATCHes only requested provider-writable fields, reads back and then saves the receipt. A scoped intent saved before the PATCH lets an interrupted run reconcile by GET. Unrelated drift is reported, never adopted. Provision stays create and verify (A,B).

- Registration: `update` is declared in `integrations/formspark/config.yaml` commands, exported from `index.ts` and listed in its `writeCommands`, so the registry check (`integrations/_internal/registry.ts:50-59,85`) loads it. It takes the form key and the partial change as CLI input and requires the existing write acknowledgement. (A; B F1)
- Writable subset: `notificationEmails`, `customSpamWords`, `automaticSpamFilter`, `emailThreading`, matching the receipt's applied settings (`receipt.ts:9-27`). Provider limits and the existing spam-word trimming apply before PATCH and hashing. Clearing spam words is not supported: an empty or null value is rejected. Name, honeypot, spam protection (Botpoison), workspace, identity and every other field are rejected before any request. The receipt stores only the mapped fields, never the remote response. (A; B F2)
- Identity check: required token scopes from `GET /me`, access to the configured workspace, configured workspace ID equal to the receipt's, and a `GET /forms/{id}` whose ID, workspace and name match the receipt. An incomplete create receipt is rejected. The receipt holds no account ID, so there is no separate account check. (A; B F3)
- Intent: saved before the PATCH next to the receipt, bound to the receipt identity, its prior applied settings and the normalized requested change. A pending intent is never overwritten by a different change. Reconciliation reads first, accepts only the intended post-state, saves only the intended fields and leaves unrelated drift unchanged. A receipt that already holds the intended values retires the intent without a PATCH. Any other remote or receipt state stops with a diagnostic and is not adopted. (A; B F3)

## Why
`integrations/formspark/index.ts:7` exposes doctor and provision only, and provision re-applies nothing on an existing form (`provision-run.ts:208-215`), so a provisioned form's settings cannot change (#238).

## Done-criteria
1. Through the registered CLI runner with the HTTP boundary stubbed, a change to each of the four allowed fields PATCHes only that field, reads it back and saves the mapped receipt value (spam words as their hash). Running without the write acknowledgement is rejected.
2. A field outside the allowed subset (name, honeypot, spam protection, workspace, unknown), an empty spam-word value or an unknown form key fails before any request.
3. A token scope, workspace or form identity mismatch, or an incomplete create receipt, fails after the read-only checks and before any PATCH or receipt change.
4. An unrelated remote change is reported and is neither PATCHed nor written to the receipt, on a first run and on a reconciling run.
5. Interruption cases: stopped after the PATCH and before the receipt save, the next run reconciles by GET without a second PATCH. Stopped after the receipt save and before the intent removal, the next run retires the intent without a PATCH. A different change while an intent is pending is refused.
6. Botpoison policy, form identity and workspace binding are unchanged after an update.
7. One real update on one disposable form under grant G7c (one form per pass, deleted and absence-checked) passes: the harness records ownership before POST, seeds an isolated receipt from the verified read-back, runs the real `update` command changing `emailThreading` only, and reads back. If the POST outcome is unknown it does not create again and finds the form by its unique pre-checked name in a fully paginated list. Cleanup is DELETE, then GET 404 and list absence. Recorded with revision, date and command. If identity or absence cannot be established, the ownership evidence is kept and a blocker is reported.
