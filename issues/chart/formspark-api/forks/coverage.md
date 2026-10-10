# Coverage

## Question
Q1. The operator asked that the mechanism "actually works and produces results across all workspaces that are using Forum Spark now as well as all the blueprints." What set of targets must the delivered work cover and prove: framework blueprints only, Formspark provider workspaces, existing client installs, or a combination?

### Carries
- spam-protection Taken 2026-10-08 (1a): API does everything else; protected form pauses for one dashboard paste, then PATCH + read-back; one Botpoison pair per client.
- Lock formspark-submission-mode/submission-owner 2026-09-18: deterministic tests, protected delivery-unverified, no live submission without separate authorization.
- Open chart issues/chart/form-uploads (botpoison-csp fork).
- Off route: satellite contact forms send nowhere (issues/closed/publisher-identity-contact/contact-page/design.md).

## Findings
See slots/coverage-B.md, coverage-merged.md, coverage-rebuttal-B.md. Website blueprints (local, national, ecommerce) and template have no form-ID source; integration must close and prove it (B correction F4). Unrelated technical-SEO fixes make zero Formspark calls (B correction F3).

## Taken
Operator 2026-10-08: "1a"
Scope is new builds through framework blueprints: advertising landing page (unbound and offer-bound on static and EmDash hubs), local-business, national-brand and ecommerce websites, global template. Each proven by its real dispatch path with a test form, including a no-form control and a two-offer rerun with no duplicate creation. A read-only check lists every Formspark workspace the token sees and flags free-plan ones. Existing client sites untouched; their migration is a later chart. Foreclosed: client adoption check (1b), client rewire and redeploy (1c).
