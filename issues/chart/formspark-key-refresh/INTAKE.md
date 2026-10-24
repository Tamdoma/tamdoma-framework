# Intake: formspark-key-refresh

## Scope

integrations/formspark provision receipt key refresh.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#312
- Operator: 2026-10-19 autopilot switch-on (door pane wA:pMT)

## Source: Tamdoma/tamdoma-framework#312

# formspark provision keeps a stale botpoison_public_key on ready receipt entries after BOTPOISON_PUBLIC_KEY changes

Source: Tamdoma/tamdoma-framework#312
URL: https://github.com/Tamdoma/tamdoma-framework/issues/312

Unverified intake.

## Observation
`bun run integration formspark provision` was first run with one `BOTPOISON_PUBLIC_KEY` (forms created, protection `pending`). The operator then pasted the secret for a different Botpoison key pair into the three forms' dashboards, and provision was rerun with `BOTPOISON_PUBLIC_KEY` set to the matching new public key.

The rerun reported `status: ready` and every entry `protection: ready`, with no problems or actions, but `.spec/shared/business/integrations/formspark.yaml` still recorded the original public key on all three entries. `forms/formspark` wiring reads the key from the receipt, so the built forms would ship a public key that does not match the dashboard secret.

## Location
`integrations/formspark` provision (`provision-run.ts`, receipt `formspark-receipt-v1`), consumed by `_shared/subroutines/forms/formspark` and dev-build-astro `prep/forms-provision`.

## Reproduction
1. `BOTPOISON_PUBLIC_KEY=<key A> bun run integration formspark provision --input <input.json> --agent-acknowledged-write true` → forms created, `pending`.
2. Paste the Botpoison secret for key pair B into each form's spam protection settings.
3. `BOTPOISON_PUBLIC_KEY=<key B> bun run integration formspark provision ...` → `ready`, receipt still holds key A.

Happened every time in this sequence. Not tested with key A's secret.

## Expected behavior
Provision either records the current `BOTPOISON_PUBLIC_KEY` on the entries or reports the mismatch as a problem, instead of reporting `ready` with a key that differs from the env value.

## Urgency
Medium-high: a site wired from the receipt would present a public key that does not match the form's Botpoison secret, which can cause real submissions to be rejected as spam, with no warning from provision or wiring. Workaround: edit `botpoison_public_key` in the receipt by hand and rerun provision to re-verify.

## Source: operator 2026-10-19 autopilot

d3 yes | d4 check first | For all the rest, tell me exactly what you need, so I can turn on autopilot mode after I give you what you need.

d1 - yes, slot B (already active pane here in your tab in herdr) | d2 - your order | d5 - skip | 2 - you have it in .env, email = ijuras@gmail.com, formspark = what do you need from formspark, exactly? | botpoison = It's in .env | client stuck = i don't know, test | project stuck = none, I don't think but find out | 3 |

d6 yes | d7 drop | autopilot on

"your order" refers to A's proposed order: C1 (#306-309), C4 (#303, #305), C2 (#302, #304), C6 (#311), C5 (#300), C9 (#299), C7 (#301), C8 (#312), C3 (#310), C10 (#296). Consultant B resolved by A to pane wA:pMS (codex), the active consultant pane in A's tab used as B in earlier charts.

## Agent findings

Confirmed on framework main 2026-10-20: `integrations/formspark/provision-run.ts` `runProvision` writes `botpoison_public_key` only when creating an entry, so a recorded entry keeps its first key through pending→ready and ready→ready runs. Formspark's recorded API surface carries no key field (`issues/chart/formspark-api/proofs.md` P7), so provision cannot check the pair. See [forks/key-drift.md](forks/key-drift.md).
