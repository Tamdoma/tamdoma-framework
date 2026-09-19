# Connector contract

## Question
Q12. One provider policy: context7 via curl as the only framework lookup and the MCP entries retired, or context7 for library lookup plus the official Astro and Svelte MCP servers kept (Svelte moved to its remote endpoint)?
Q13. When required evidence is unavailable, HALT before dependent edits, or continue from memory with a warning as fetch-docs does today?

### Carries
- `_principles.md` "curl over MCP".
- Consumer of the connector expects a `result` object; connector returns a text block.

## Findings
- better-than-training (both): context7 endpoints measured 2026-09-18; context7 API guide (version ids, API key, rate limits) read by B; Svelte remote MCP docs read by B; Astro build-with-ai docs read by B.
- better-than-training (A): svelte-docs MCP connection failure on this host at session start.
- Q12 (A): context7 curl only. Works in forked workers and hooks, one transport, matches the stated principle; svelte-docs is already broken.
- Q12 (B): context7 plus kept official specialists; fewer transports lose specialist coverage and make coverage depend on one index. Disagreement stands.
- Q13 recommendation (both): classify evidence. Required migration/API correctness evidence halts; supplementary guide excerpts stay non-blocking. Declare `CONTEXT7_API_KEY` support, encode URL params, reject HTML/error bodies, distinguish auth, rate limit, ambiguity and absent version coverage. One minimal return contract with evidence or an explicit unavailable outcome. In-memory reuse by default; a persisted cache needs a named writer and a version in its key.

## Taken
Operator 2026-09-18: "12a | 13a - But make sure that the stops do not happen all the time. This is very important. I don't want the stops to be happening all the time because the LLM decided it needed something which it already knew beforehand. Think about this. The intent is to call upon docs when actually needed and to actually also maybe preload some documents that are constantly updated. So maybe consistent updated routes in context7 or something? Basically, I don't want it to stop, but I want it to find the most relevant and newest info when possible."
Q12: context7 plus direct primary docs over plain HTTP; both MCP entries removed. Q13: choice A taken under the constraint that stops are rare and never driven by the model's own uncertainty; mechanism (preload per skill, no halt on unavailability) confirmed in round 2. Foreclosed: MCP transport, always-non-blocking as the only rule.

Operator 2026-09-18, round 2: "2a then"
Evidence held in context for one run only; no cache files, no workspace writes. Foreclosed: persisted cache under .spec/connectors/cache.
