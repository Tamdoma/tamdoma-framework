# Settings update

## Question
Q1: Does an already-provisioned Formspark form get settings changes through a new explicit `update` command limited to provider-writable fields, leaving provision as create and verify?

### Carries
- Lock: [formspark-api form-settings](../../formspark-api/forks/form-settings.md) line 26, "Re-applying a new policy to old forms is a separate operation the operator asks for."

## Findings
- `provision-run.ts:208-216` reports recipient-diff and re-applies nothing. The commands are doctor and provision only (A,B,C).
- All slots pick an explicit update command (A,B,C). Limit it to fields the provider lets you write (B).
- Proof before handoff: one real settings update on a throwaway Formspark form.

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md).

1. A separate `update` command by recorded form key with a schema-validated partial change. It reads the form, checks account, workspace and receipt identity, PATCHes only requested provider-writable fields, reads back and then saves the receipt. A scoped intent saved before the PATCH lets an interrupted run reconcile by GET. Unrelated drift is reported, never adopted. Provision stays create and verify (A,B).
2. Writable fields come from the provider reference (Formspark API reference, checked by B 2026-10-17). Botpoison policy, form identity and workspace binding are kept (B).
3. Held: the real proof PATCHes one disposable form, and the grant for it is the operator's (G1 in [B's map](../slots/forks-map-B.md)). The earlier three-form grant is used up (`issues/chart/formspark-api/proofs.md:21`).
4. Rejected: provision re-applying policy (A,B: breaks the form-settings lock), adopting dashboard state (A,B: removes drift protection).

## Proof records
G7a charting proof, 2026-10-18T06:31Z, operator grant G7a (2026-10-18 "G7a yes"), script `../slots/settings-update-probe.ts`:
- Identity: `FORMSPARK_TOKEN`, `FORMSPARK_WORKSPACE_ID` from `/home/ivan/Work/personal/MDConsultingNY/formspark-proof/.env`. `GET /me` 200, scopes forms:read, forms:write, workspaces:read. API `https://api.formspark.io/public/v1`.
- Workspace held 15 forms before, none named `akrogon-proof-20261018-1`.
- `POST /forms` 201, id ZQE52AcuP, recipients [hello@tamdoma.ai] (the account default, so no confirmation email), automaticSpamFilter true, emailThreading true, customSpamWords "probe-alpha". `GET` read back the same.
- `PATCH /forms/ZQE52AcuP` with only emailThreading false and customSpamWords "probe-beta": 200. `GET` showed both changed and every other field (name, recipients, automaticSpamFilter, customHoneypot, spamProtection) unchanged.
- Cleanup: `DELETE` 204, `GET` 404, absent from the list, count back to 15. Nothing retained.
- Limits: no submission, no Botpoison form (spamProtection stays dashboard-gated, `issues/chart/formspark-api/proofs.md` P6, P9), no interrupted-run reconcile.
