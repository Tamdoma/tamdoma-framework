# Round 2 proposed shapes (A), for B's focused check

Operator round-1 answers are recorded in issues/chart/*/forks/*.md under Taken. Two answers carried constraints or questions:
- Q11 (astro-currency/forks/baseline.md): "How will this tested upgrade look like? What do I tell the developers? Or is it gonna be automatic? The sides must not break."
- Q13 (docs-grounding/forks/connector-contract.md): stops must be rare, never because the model "decided it needed something it already knew"; preload constantly-updated docs; "Basically, I don't want it to stop, but I want it to find the most relevant and newest info when possible."

## Shape 1: migration route (Q11)
- New subroutine `dev-build-astro/subroutines/phases/version-migration.md`, invoked from environment-check when an existing project is detected (existing-project branch at environment-check.md:77-111). Same style as the two existing named migrations there: each step recognizes one known shape and refuses unknown authored shapes by name.
- Steps: read installed astro from package.json + lockfile; compare with the recorded baseline in the kit; if lower, apply ordered named steps (router removal per astro-mpa-default, `z` import from `astro/zod`, experimental csp block to stable key, Node engine check, integration bumps), install to baseline, then run `astro check`, build, the existing verification gates, and the existing Playwright smoke.
- Not automatic across repos. A developer runs the build skill on that project; the skill migrates or halts naming the unrecognized shape. Projects nobody runs it on stay untouched.
- "Sites must not break" = gates in the route: build passes, every existing route renders, sitemap URL set unchanged, forms validator passes, one pageview per navigation. Routing model change (MPA) is intentional and stated in the run output.
- Framework tests: two fixture projects (a 5.x origin, a 6.4.7 origin) materialized from the old kit, run through the route in CI.

## Shape 2: docs mechanism (Q13 + Q14)
- Connector never halts. Failure is WARN + recorded `DOCS_UNAVAILABLE:<library>/<query>` in the run evidence, and the step continues with the skill's static library file. The existing HALT table in context7.md is replaced.
- Preload: each skill that depends on an external library declares `docs:` in SKILL.md frontmatter (library, query, source: context7 | url). A shared subroutine `connectors/docs-preload` runs once at skill start, fetches the list, writes it into the run workspace, later steps read from there. This covers "constantly updated" material like the Astro baseline upgrade guide and GTM import format, with no per-step fetch.
- On demand: only at the three Q14 moments, with the real question and target/installed version. Preloaded material is checked first; a fetch happens only when it does not answer.
- Source policy: context7 for library lookup; direct primary URLs (upgrade guides, references) when the index has no matching version. Both over curl. `.mcp.json` entries removed.
- Retry: one warned retry on network/429, then WARN and continue. `CONTEXT7_API_KEY` used when present, never required.
- fetch-docs.md in analytics becomes a caller of docs-preload before desired state, not after configuration.
