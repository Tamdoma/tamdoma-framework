# Leaf review: Slot B

## F1. Criterion 3 must name the preflight boundary

Disagreement: `receipt-key-sync/brief.md`, Done-criteria 3, says any existing problem prevents key writes and all POST/PATCH operations. Existing settings-drift problems can also arise after a create POST. The criterion currently covers a case where its zero-POST promise is already impossible without changing the existing creation flow.

Evidence: `integrations/formspark/provision-run.ts`, `runProvision`, checks `problems.length === 0` before the create loop. Inside that loop it saves a creating entry with the environment key, POSTs the form, then GETs it and appends settings-drift problems when read-back differs. `integrations/tests/formspark-provision.test.ts`, section `create loop (criterion 6)`, explicitly covers a created form with a workspace mismatch: one POST has occurred and the receipt remains unverified. The taken fork's Q1 mechanism scopes the refresh to after the all-problems gate, not to a guarantee that no later operation can discover another problem.

Exact change: replace Done-criterion 3 with:

> If any problem is present at the existing preflight all-problems gate, the run performs no key-refresh write and sends no POST or PATCH. This includes unresolved create intent, drift found while checking recorded entries, input, scope, workspace and form-cap problems. Existing recovery writes and problems discovered after creation retain their current behavior.

This preserves the intended boundary without requiring rollback, foreknowledge of a create response, or a change to the creation flow.

## F2. Criterion 4 must exempt existing protection transitions

Disagreement: `receipt-key-sync/brief.md`, Done-criteria 4, says “every other field of a refreshed entry ... is unchanged.” Protection is another field, and criteria 2 and the binding design require it to change on existing pending-to-ready and ready-to-pending paths. The parenthetical list omits protection but does not resolve the universal wording.

Evidence: `integrations/formspark/provision-run.ts`, `runProvision` and `enableProtection`, update `entry.protection` during recovery and protection handling. The draft's Done-criterion 2 explicitly requires those transitions, and `design.md`, Binding decisions Q1, requires retaining them.

Exact change: replace Done-criterion 4 with:

> Receipt entries not named in the run's input keep their recorded key. Refreshing an entry changes only its `botpoison_public_key`; existing recovery and protection transitions remain unchanged. Form ID, owner, name, workspace ID, intent timestamp, applied settings and recipient confirmation retain their recorded values.
