# Intake: recipient-set-equality

## Scope

#556 (formspark update reports unexpected-remote-state when Formspark returns notificationEmails in another order; the receipt stays stale and the pending intent blocks further updates).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#556
- Operator: door pane t3k (herdr-app session infra), 2026-11-05

## Source: Tamdoma/tamdoma-framework#556

# formspark update reports unexpected-remote-state when Formspark returns notificationEmails in a different order

Source: Tamdoma/tamdoma-framework#556
URL: https://github.com/Tamdoma/tamdoma-framework/issues/556

Unverified intake.

## Observation
`formspark update --key site/consultation --change '{"notificationEmails":["ops@mdconsultingny.com","info@archivalaesthetics.com"]}'` returned `ok: false`, `status: action-needed`, problem `unexpected-remote-state`: "read-back after PATCH does not hold the intended values for notificationEmails; intent kept for reconciliation". A direct GET of `/forms/E9WZ5aS2s` right after showed the PATCH had applied: `notificationEmails` was `["info@archivalaesthetics.com","ops@mdconsultingny.com"]`, the same two addresses in a different order. The receipt (`.spec/shared/business/integrations/formspark.yaml`) kept the old single recipient, and a pending intent was left under `.spec/shared/business/integrations/formspark-update-intents`. A rerun with the remote order was refused with `intent-conflict` ("a pending update intent ... holds a different change; refusing to overwrite it").

## Location
`integrations/formspark/update-run.ts` (`remoteMismatches` uses order-sensitive `sameStrings` for notificationEmails). Project MDConsultingNY/archival-aesthetics, 2026-11-04. Artifact `.temp/integrations/formspark/update-2026-11-04T15-42-37-513Z-37536.json`.

## Reproduction
Run `formspark update` adding a recipient so the intended list is not in the order Formspark returns it in. Observed once.

## Expected behavior
The read-back accepts the same set of recipients regardless of order, updates the receipt and clears the intent.

## Urgency
Low. The remote form is correct. The receipt is stale and the pending intent blocks further updates on this key. No known workaround through the CLI.

## Source: operator door pane t3k 2026-11-05

Ok, there's a new set of issues that was just pulled in. Take them, consolidate them. Use slot b (codex), slot c (pi) and slot d (agy) as consultants. Full autopilot mode (autopilot signposts). Make sure to think about these issues from a systems thinking perspective. See if the stock and flow and reinforcing and balancing loops are wrong in their core somewhere, and fix them on a systemic issue without messing up with functionality. See if something's redundant, rather than just stacking more and more code.

## Agent findings

none yet
