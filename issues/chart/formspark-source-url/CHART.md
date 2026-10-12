# Chart: formspark-source-url

## Destination
Every Formspark form a framework build emits sends `page_url`, `landing_url` and the five `utm_*` fields, filled in the browser at page load, and form validation refuses a form missing them.

Route: lifecycle (debate no)

## Forks taken
- [capture](forks/capture.md): 1a two URL fields (page_url, landing_url in sessionStorage) and 2b five utm_* fields
- [reach](forks/reach.md): 1a privacy copy line required, 2a future builds only, 3a field mapping lists the seven fields

## Open forks
None.

## Fog

## Off route
- Formspark form creation (`integrations/formspark` provision): Formspark has no field schema, so creating forms needs no change (settings.ts:6-14, INDEX.md named-inputs).
- Live client sites already shipped: each lives in its own repo and needs its own change and deploy (forks/reach.md Q2 2a).

Handed off 2026-10-11
