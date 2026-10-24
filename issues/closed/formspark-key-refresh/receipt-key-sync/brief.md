# Brief: receipt-key-sync

## What

`bun run integration formspark provision` writes the current `BOTPOISON_PUBLIC_KEY` into `botpoison_public_key` of every receipt entry named in the run's input, after the existing all-problems gate passes, and keeps every protection state transition as it is today. A rerun after the key changes reports `ready` only with the current key recorded.

## Why

Tamdoma/tamdoma-framework#312: provision writes the key only when it creates an entry. After the operator moves the forms to a new Botpoison key pair and reruns with the new public key, provision reports `status: ready` while `.spec/shared/business/integrations/formspark.yaml` still holds the old key. `prep/forms-provision` and `forms/formspark` wire built forms from that receipt key, so the site would ship a public key that does not match the dashboard secret, with no warning.

## Done-criteria

1. A requested entry recorded `ready` with key A, rerun with env key B while its form reads back `spamProtection: BOTPOISON`, ends with key B in the receipt, `ok: true`, `status: ready`, protection `ready`, and no POST or PATCH sent; a further rerun stays `ready` with key B.
2. A requested `pending` entry recorded with key A, rerun with env key B, ends with key B in the receipt whether the PATCH returns 400 (entry stays `pending` with the existing `botpoison-paste` action) or 200 with a BOTPOISON read-back (entry becomes `ready`); a `ready` entry with key A whose form reads back non-BOTPOISON still goes through the existing demotion and PATCH flow and ends with key B.
3. When any problem is present at the existing all-problems gate (unresolved create intent, drift found while checking recorded entries, input, scope, workspace or form-cap problems), the run writes no new key into any entry and sends no POST or PATCH; existing recovery writes and problems found after a create keep their current behavior. (A,B)
4. Receipt entries not named in the run's input keep their recorded key. Refreshing an entry changes only its `botpoison_public_key`; existing recovery and protection transitions stay as they are, and form id, owner, name, workspace id, intent time, applied settings and recipients confirmation keep their recorded values. (A,B)
5. Neither key A nor key B appears anywhere in the run's stdout result, including problems, actions and info.
