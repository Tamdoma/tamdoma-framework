# Site name and domain from one decision

## Question

Q1. How do newly planned sites get a brand name that matches their planned domain (#512, #518), and what happens to networks already planned?

### Carries

- LESSONS 2026-10-29 drift-locked plan values: fix at the consumer or state that existing networks stay.
- #280 already forwards business_name_override (network-plan.ts).

## Findings

See ../slots/map-merged.md Forks: site-identity.

## Taken

Taken 2026-11-01, A's pick under autopilot (not operator words).

Pick: when business_name_override is absent, the persona business name defaults to the site's working_title. This applies only to sites with no recorded persona. working_title is required on every config site (satellite-network-config.schema.json:906-914,929-932), the examples pair it with its own domain (example.json:185-194), and no production code reads it today (C). Networks already planned keep their recorded names (drift lock, LESSONS 2026-10-29). The leaf states this plainly.

Reason: the operator already writes the matching name, so this closes the inflow of mismatched names with no new field, no word-splitting heuristic and no extra operator work. Neither repo search found a reliable domain-to-name decoder (B, C).

Rejected: deriving the name from the domain label (no reliable split, B, C). Requiring an operator pair through the override (B), which adds work when working_title is already required. A blocking name-vs-domain check (C's backstop), dropped because the operator sets both fields and string equality cannot decide branding (B). A replace-domain command for already-planned networks (Off route: finite existing stock; the #518 workaround exists).

Standing dissent: B wants a pre-purchase amendment path for already-planned networks. C wants a forward consistency check between working_title and preferred_name.

Correction 2026-11-01 after the focused check (slots/final-check-B.md, slots/final-check-C.md), A's pick under autopilot:
- The default lives in the preview draw that network-plan uses as its name source (site-draws.ts previewSiteDraws, EffectiveSite :128-168 gains working_title; network-plan.ts:887-889 passes draw.business_name), not in generate-persona alone (C).
- One check decides whether a title is a valid business name: the persona rule /^[A-Z][A-Za-z0-9 &',.\-]{2,63}$/ (generate-persona.ts:184; persona.schema.json:27). init.ts refuses a site with no override whose working_title fails it, naming the site and the rule. This happens before config_hash is recorded, so the operator fixes the config and reruns init (B, C).
- A ledger initialized before this change can still hold such a title. For those sites only, the preview keeps today's drawn name, and the plan log records why. Halting there would create a dead end, because config edits after init are refused (init.ts:141-146; LESSONS 2026-10-29).
