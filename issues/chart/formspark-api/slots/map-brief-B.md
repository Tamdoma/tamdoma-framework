# Opening map brief, slot B (chart-issues door, blind exchange)

You are slot B for a chart-issues door run by slot A in pane wA:pMT. Map independently. Do not read A's map. Do not edit any repo file. Write only the return file.

## Intake (operator, verbatim)
"Form Spark has gotten an API. That means we don't have to enter the form IDs manually anymore and we don't have to enter public bot poison keys, etc., into the user interface. Look up how the form subroutines work today and let's automate them. The intent is to move away from the UI and to let the agents set everything up that is needed through the API. Use slot b consultant which is already active. Map out the entire territory, we have to cover all potential pitfalls and also make sure that the subroutine or whatever other mechanism you use, as long as it's not something new, actually works and produces results across all workspaces that are using Forum Spark now as well as all the blueprints."

## Repo
/home/ivan/Work/infra/tamdoma/framework (registered akrogon key `framework`). Chart root issues/chart/.

## Live surface paths (start here, extend as needed)
- .claude/skills/_shared/subroutines/forms/formspark.md (wiring subroutine, Botpoison dashboard question, HALT rules)
- .claude/skills/_shared/libraries/formspark/INDEX.md (provider rules, docs verified 2026-07-02)
- .claude/skills/_shared/schemas/forms-config.md (forms.yaml)
- .claude/skills/_shared/subroutines/validation/form-integration.md and fixtures/formspark/
- .claude/skills/dev-build-astro/subroutines/{phases/setup.md,phases/page-assembly.md,finalize/page-assembly-finalize.md,finalize/forms-declaration.md,prep/offer-reservation.md,phases/post-build-gate.md}, dev-build-astro/libraries/csp-security-guide.md
- Blueprints: .claude/workspaces/landing-pages/blueprints/advertising-landing-page.md (form-access-key.txt intake, FORM_ACCESS_KEY), .claude/workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md, .claude/workspaces/global/blueprints/_template.md
- Other integration-by-API precedents: arch-create-analytics-config (creates GTM/GA4 via API), `bun run integration lens ...` runner (dev-lens-connector)
- Related charts/locks: issues/chart/form-uploads (handed off 2026-10-07, includes botpoison-csp fork), issues/chart/form-status-archetypes, issues/closed/forms-declaration-route, issues/closed/formspark-submission-mode
- Client installs using Formspark live under /home/ivan/Work/personal/MDConsultingNY/* (read-only)
- Formspark docs: https://documentation.formspark.io/ (find the new API: auth, endpoints for workspaces/forms/Botpoison/settings, rate limits)

## Task
Produce an opening territory map: material forks (questions whose answer changes the outcome) with options and what each could break or invite later, practitioner questions, pitfalls over the work's lifetime, required live API probes (call shapes, identity, throwaway target and cleanup), human-only prerequisites, and needs (keys, accounts). Ground every claim in an inspected file:line or an outside source with URL and date. Mark the evidence tier: operator, practitioner, better-than-training, model-knowledge. Do not run any mutating API call.

## Return
Write your map to the exact path:
/home/ivan/Work/infra/tamdoma/framework/issues/chart/formspark-api/slots/map-B.md
