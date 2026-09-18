# Design: docs-connector-contract

## Binding decisions, verbatim
### docs-grounding/forks/connector-contract.md · Taken
Operator 2026-09-18: "12a | 13a - But make sure that the stops do not happen all the time. This is very important. I don't want the stops to be happening all the time because the LLM decided it needed something which it already knew beforehand. Think about this. The intent is to call upon docs when actually needed and to actually also maybe preload some documents that are constantly updated. So maybe consistent updated routes in context7 or something? Basically, I don't want it to stop, but I want it to find the most relevant and newest info when possible."
Q12: context7 plus direct primary docs over plain HTTP; both MCP entries removed. Q13: choice A taken under the constraint that stops are rare and never driven by the model's own uncertainty; mechanism (preload per skill, no halt on unavailability) confirmed in round 2. Foreclosed: MCP transport, always-non-blocking as the only rule.
Operator 2026-09-18, round 2: "2a then"
Evidence held in context for one run only; no cache files, no workspace writes. Foreclosed: persisted cache under .spec/connectors/cache.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: non-browser flow; the real invocation is one live connector call against context7 for `astro` at the recorded baseline, the live connector result remains in context and the implementation report records only lookup metadata and outcome. Negative tests listed in criterion 5. No secret hardcoded; the key is read from env by name. Agent-owned.

## Leaf architecture
Owned surfaces: `_shared/subroutines/connectors/{context7.md,_principles.md}`, `.mcp.json`, `.claude/mcp-tools.json`, `dev-build-astro/SKILL.md:310`, `dev-build-astro/subroutines/phases/whole-skill-default.md:222-227`, `arch-create-analytics-config/subroutines/api/fetch-docs.md`, connector test fixtures.
Interfaces: the evidence block above; warning string `DOCS_UNAVAILABLE:<library>/<query>`.
Exclusions: where skills call the connector and the preload list (docs-lookup-points); persisted cache.
Dependencies: none. Prerequisite for docs-lookup-points.
Credentials: `CONTEXT7_API_KEY` optional, from context7.com dashboard, in the consumer's gitignored .env; absent is a valid state.

