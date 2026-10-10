# Intake: formspark-api

## Scope
Replace manual Formspark setup (form IDs, Botpoison keys typed into intake files and the dashboard) with agent-driven setup through the Formspark public API, using an existing mechanism, working across every framework workspace and blueprint that wires Formspark forms.

## Provenance
- Operator: chart-issues session 2026-10-08

## Source: operator 2026-10-08
Form Spark has gotten an API. That means we don't have to enter the form IDs manually anymore and we don't have to enter public bot poison keys, etc., into the user interface. Look up how the form subroutines work today and let's automate them. The intent is to move away from the UI and to let the agents set everything up that is needed through the API. Use slot b consultant which is already active. Map out the entire territory, we have to cover all potential pitfalls and also make sure that the subroutine or whatever other mechanism you use, as long as it's not something new, actually works and produces results across all workspaces that are using Forum Spark now as well as all the blueprints.

https://formspark.io/features/public-api/ <- Here's the API. You can also use Context 7 to find info you need.

https://documentation.formspark.io/api/#api
This is the actual API docs

[screenshot: API tokens page, scopes table and "Billing, team management, workspace deletion and token management stay in the dashboard."] <- look into all of these as well

double check that, it must be available somehow?

## Agent findings
See slots/map-merged.md (A,B) and slots/map-rebuttal-B.md. Corrections accepted from B's rebuttal: client build provenance is unproven (only "no forms.yaml found in searched .spec trees"); "all workspaces" scope is an operator question; honeypot-only is a protection-policy change for new forms only.
