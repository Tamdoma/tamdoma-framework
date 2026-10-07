# Brief: privacy-context-record

## What
info-gathering collects one confirmed privacy-context record at `<business_data_path>/legal/privacy-context.yaml` in every website build blueprint (local-business, national-brand, ecommerce) and in advertising-landing-page. The record holds:
- Operating and targeted territories, and any legal-page jurisdiction.
- Confirmed consent scope.
- A separate governing-law field.
- The client's explicit Clarity on/off choice.
- Source and confirmation.

arch-create-analytics-config reads the record as a declared phase input and never prompts. Writer prep injects it into legal unit specs. Goals always derive from conversion.md, and the `inputs.goals` input is retired.

## Why
#148: the analytics skill asks consent and Clarity questions mid-run, infers `[us]`, defaults Clarity from credentials, and lets a goals input override conversion.md. Answers then differ between analytics and legal pages.

## Done-criteria
1. Each of the four blueprints' info-gathering produces the confirmed privacy-context record, and arch-create-analytics-config and legal-page writer prep read it.
2. arch-create-analytics-config never prompts. A missing record or missing answer returns a named missing input to the orchestrator.
3. An explicit global or unknown scope keeps deny-first `regions: []`. No `[us]` region is inferred.
4. Clarity is on only when the record says on, whatever credentials exist. It is resolved before consent is computed. The GTM incompatibility check and consent-lifecycle checks still run.
5. A handoff value that conflicts with the record is reported before generation.
6. On the plan path, goals come from conversion.md. A supplied `inputs.goals` stops with a named error pointing to conversion.md.
7. Supplied requirements fields overlay only recognized fields, and an explicit false or empty array is kept, not replaced with true. inputs-derived.json is always written.
8. Targeted edits and approved-plan consumption do not regenerate goals.
