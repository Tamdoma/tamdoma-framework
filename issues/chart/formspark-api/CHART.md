# Chart: formspark-api

## Destination
Agents create and configure Formspark forms through the public API, and every form-wiring blueprint gets real form IDs and spam settings without the operator typing them into intake files.

Route: lifecycle, debate no (handoff review 2026-10-10)

## Forks taken
- [spam protection](forks/spam-protection.md): API does all steps; protected form pauses for one dashboard paste, then PATCH + read-back (1a)
- [coverage](forks/coverage.md): new blueprint builds only, each proven; read-only workspace plan check; client sites later (1a)
- [account binding](forks/account-binding.md): one shared paid agency workspace; reshaped by provenance: operator sets workspace per client, agent halts at the cap only when new forms are needed (1d, 3a 2026-10-10)
- [provenance](forks/provenance.md): token, workspace ID and Botpoison public key in each client .env; form IDs in one formspark.yaml per client, created in build prep (1a | 2a)
- [form identity](forks/form-identity.md): one form per declared purpose per site or offer, fixed keys, variants and pages reuse it; purposes read from goals/conversion.md in prep (1a | 2a + amendments; names Client - Where - What)
- [completion evidence](forks/completion-evidence.md): API read-back + deterministic tests + real blueprint runs; labeled test submissions to proof fixtures allowed, client delivery reports unconfirmed recipients (1a + amendment 2026-10-10)
- [form settings](forks/form-settings.md): lead emails from goals/conversion.md; agency spam words from the formspark library; Botpoison on every form by default (1a | list | 3a); reruns compare to recorded settings, several receivers per purpose (amendment 2026-10-10)

## Systems review 2026-10-10
[merged](slots/system-review-merged.md), A+B. Parts stay (K1-K3). Leaves adopt C1 one resumable `provision` command for the build (`doctor` diagnostic only), C2 one stop with the full list before POST and one paste batch after, C3 room counted on missing keys, C4 compact output, C5 protected-form WARN is expected, C6 legacy intake removed and validator checks the selected key's entry. Proofs: [proofs.md](proofs.md).

## Open forks
None.

## Fog
None.

## Off route
- Email templates, webhooks, Slack, autoresponders: not requested; reopen if named.
- Existing client sites: coverage 1a, migration is a later chart.
- Stale forms.yaml line after a page route rename: existing finalize behavior, form-identity 2a.

## Territory map
slots/map-merged.md, slots/map-B.md, slots/map-rebuttal-B.md

Handed off 2026-10-10
