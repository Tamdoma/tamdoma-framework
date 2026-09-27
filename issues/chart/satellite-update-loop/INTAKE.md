# Intake: satellite-update-loop

## Scope
The missing loop that applies a satellite maintenance suggestion to a live site and redeploys it.

## Provenance
- Operator 2026-09-26: "question before we continue: if these are going to be simple static sites with no framework like Astro, how are they gonna be updated with time?"
- Operator 2026-09-26 Q16: "16a"

## Source: operator note 2026-09-26

if these are going to be simple static sites with no framework like Astro, how are they gonna be updated with time?

## Agent findings
- write-satellite-publish-cadence writes only per-site `09-maintenance/drip-suggestions.json` and a network audit log. Ledger updates are applied only by the wrapper with `--apply` (SKILL.md:65).
- admin-satellite-publish-cadence appends the cadence record to drip_history and never changes deploy state.
- admin-satellite-republish moves a live site back to built so deploy runs again. It does not write pages or rebuild.
- No skill turns a suggestion into a page and rebuilds. This gap exists under Astro too.
