# Design: formspark-settings-update

## Binding decisions, verbatim

### Settings update
Verbatim from [settings-update](../../../../chart/forms-wiring/forks/settings-update.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/forms-wiring/slots/forks-merged.md) and [B's rebuttal](../../../../chart/forms-wiring/slots/forks-rebuttal-B.md).

1. A separate `update` command by recorded form key with a schema-validated partial change. It reads the form, checks account, workspace and receipt identity, PATCHes only requested provider-writable fields, reads back and then saves the receipt. A scoped intent saved before the PATCH lets an interrupted run reconcile by GET. Unrelated drift is reported, never adopted. Provision stays create and verify (A,B).
2. Writable fields come from the provider reference (Formspark API reference, checked by B 2026-10-17). Botpoison policy, form identity and workspace binding are kept (B).
3. Held: the real proof PATCHes one disposable form, and the grant for it is the operator's (G1 in [B's map](../../../../chart/forms-wiring/slots/forks-map-B.md)). The earlier three-form grant is used up (`issues/chart/formspark-api/proofs.md:21`).
4. Rejected: provision re-applying policy (A,B: breaks the form-settings lock), adopting dashboard state (A,B: removes drift protection).

### Other forms-wiring decisions
Excluded: owned by the sibling leaves forms-capture-cases, forms-declaration-scope, shown-prop-coverage, deferred-form-action, project-status-pages, emdash-forms, satellite-no-inert-form.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: one `update` run on one disposable form under grant G7c (operator 2026-10-18), changing `emailThreading` only.
- Synthetic, labelled: the interrupted run, drift and mismatch comparisons with a stubbed client, as comparison-logic evidence only. Authentication and the identity check are proved only by the real G7c run (`GET /me`, `/workspaces`, `/forms/{id}`, as `provision-run.ts:219-222`, `:244-248`).
- Secrets: `FORMSPARK_TOKEN` and `FORMSPARK_WORKSPACE_ID` load in-process with `bun --env-file=/home/ivan/Work/personal/MDConsultingNY/formspark-proof/.env`, never printed.

## Leaf architecture
Owned surfaces: `integrations/formspark/config.yaml` (commands), `integrations/formspark/index.ts` (export and `writeCommands`), a new update entry, `settings.ts` (`diffApplied` `:62-92`), `receipt.ts` (`:65`), their tests in `integrations/tests/`.

Literal interfaces: Formspark `PATCH /forms/{id}` and `GET /forms/{id}` (provider reference), `formspark-receipt-v1`.

States and their consumers: intent saved, applied and read back, receipt saved, drift reported. Consumers: forms-provision and the operator.

Exclusions: provision behavior, adopting dashboard state.

Dependencies: none. Grant G7c recorded in readiness.yaml.

Open for the plan: the exact intent filename next to the receipt. The intent rules are fixed in the brief.
