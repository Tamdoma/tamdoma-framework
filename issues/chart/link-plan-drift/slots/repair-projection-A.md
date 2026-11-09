# repair-projection: A's notes (2026-11-08)

## Pick

One exported projection from a link-plan row to the writer-facing `client_link` (url, anchor_type, anchor_text, position 'body', or none), moved out of prepare-briefs.ts `clientLinkFor` into a module both writers import; verify-network.ts repairBrief's topn_list branch calls it instead of copying `planRow.client_link`. verify-network also validates every repair brief against `data/page-brief.schema.json` with the same compiled validator before writing it, halting with the brief path and schema errors. Assembly keeps its own validation.
Cost: one shared module and one validator call per repair brief.

## Rejected

- Strip `body_link_planning` at the repair copy site only: fixes this field, leaves the next planner-only field to repeat #572 (signpost 5a, one derivation per artifact).
- Loosen the schema (allow extra keys): hides planner data in writer briefs and weakens the contract the prep tests guard.
- Validate only at assembly (today): fails late, inside a batch worker, where workers improvised a fallback to the prep brief and the repair content was silently unused.

## Evidence

- better-than-training · verify-network.ts repairBrief: `if (planRow?.client_link?.position === 'body') base.client_link = planRow.client_link;` (topn_list branch only), read 2026-11-08.
- better-than-training · prepare-briefs.ts clientLinkFor keeps url, anchor_type, anchor_text, position; prepare-briefs validates with validateBriefSchema before write; prepare-briefs.test.ts asserts body_link_planning is dropped (Haiku report, spot-checked clientLinkFor).
- better-than-training · link-allocator.ts emits body_link_planning on every body client_link (Haiku report).
- better-than-training · assemble-page.ts compiles page-brief.schema.json and fails BRIEF_SCHEMA_INVALID; schema client_link has additionalProperties false with four properties (Haiku report, spot-checked assemble-page).
- better-than-training · verify-network.ts repair write uses atomicWrite with no schema validation (Haiku report).
- operator-tier report · #572: two repair briefs rejected; workers assembled against prep briefs.

## Pitfalls

1. Other repair bases: non-topn repairs keep the prep brief's client_link, which prep already projected; the write-time validator covers every base anyway. Done-criterion: a repair brief for a body-link topn page passes assemble-page's schema; a repair brief with an unknown key halts verify at write.
2. Worker improvisation: a bad repair brief now stops verify before any worker runs, so no fallback path exists to take.
3. Drift between writers: one projection function, prep tests keep asserting its output.

## Question the fork does not ask

None material.
