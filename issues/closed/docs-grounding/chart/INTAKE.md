# Intake: docs-grounding

## Scope
One documentation-lookup contract for the whole framework, called at named version-sensitive decision points in skills, with the model's memory never silently replacing required evidence.

## Provenance
- Operator: 2026-09-18, mid-turn note in the chart-issues pass 2 session (same note as ../astro-currency/INTAKE.md)

## Source: operator 2026-09-18
also, add one more thing: the framework needs to be using the latest version of Astro as well. So we need to update it and make sure there are no breaking changes. The skill also needs to use the context7 connector that's already inside the framework, But only in strategic places like subroutines and whenever it needs it. Look up how we can solve it more elegantly than what it is right now. So we have this set up for the entire framework. Basically my intent is to be using that connector that already exists everywhere where it needs to be used when the model doesn't have internal knowledge on how to use some part of the system. For example the Astro developer skill for Astro etc. This could be another chart in of itself or just another fork that needs to be fixed here.

## Agent findings
Inspected 2026-09-18 at HEAD 16184d20a.
- `_shared/subroutines/connectors/context7.md`: curl against context7 v2 (`libs/search`, `context`), picks result zero, HALTs on failure, optional 24h cache keyed by library/topic with no version (`:130-141`), says no auth (`:146`). Endpoints answered HTTP 200 unauthenticated today; search for astro returns `/withastro/docs` with `versions: []`, context returns ~4 KB text (both, measured).
- One caller: `arch-create-analytics-config/subroutines/api/fetch-docs.md:91`, after configuration, non-blocking (`:180-197`), expecting `result.success/content/source` which the connector does not return (B). It fetches view-transitions docs to support the SPA default charted at astro-mpa-default.
- `.mcp.json` declares `astro-docs` (HTTP) and `svelte-docs` (`cmd /c npx`, Windows-only, fails on this host). `.claude/mcp-tools.json:4-15` records astro-docs (B). Only `dev-build-astro/SKILL.md:310 mcp_tools` and `whole-skill-default.md:222-227` ("when uncertain, query the astro-docs MCP tool") reference it. No subroutine step names a required lookup.
- `connectors/_principles.md:16-33,35-50` says inline subroutines, curl over MCP. Forked skills (dev-build-astro, analytics, dev-assemble-batch) expose Bash; MCP availability inside forked workers is unmeasured (B).
- Other connectors (gtm-api 13 calls, ga4-admin-api 4, gsc-api 2, browser-automation 4) are invoked from named subroutine steps; context7 is the only connector without named call sites.
- Context7 docs (context7.com/docs/api-guide) support version-qualified library ids and an API key; Svelte publishes a remote MCP at mcp.svelte.dev/mcp (B).
