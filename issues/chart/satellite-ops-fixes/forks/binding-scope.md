# #725 where the proposal binding fix sits

## Question

1. A drip proposal binds an open update cycle through each site entry's `suggestions_sha256`. Republish, predeploy swap and rebalance store marker hashes in the same field, so planning refuses PROPOSAL_BINDING_MISMATCH. Where does the fix sit?
   - 1a The reader binds only open-cycle entries that carry a `new_article` idea; writers unchanged.
   - 1b 1a plus non-drip writers store null and the ledger schema allows null.
   - 1c A per-entry origin field.

### Carries

Signposts 3a (fix where wrong state is created, no new gate), 5a, 6a (no old-shape fallback, open cycles covered, no migration). Seed #725 has no decision section.

## Findings

- Reader: link-allocator.ts:191-210 refuses for every proposal site with an open entry; callers network-plan.ts:1189-1192 and site-draws.ts:828-831 (A,B,C). Fits are read only by `new_article` idea id (network-plan.ts:1423-1430, site-draws.ts:1304-1305) and only drip writes `new_article` ideas (run-drip-cadence.ts:337,351) (A,B,C).
- Writers: drip proposal hash (run-drip-cadence.ts:605); republish (republish.ts:96); swap and rebalance through dilutor-opener.ts:962-1026 (predeploy-dilutor-swap.ts:307, rebalance-dilutors.ts:223) (A,B,C); test machinery record-fixture-weave.ts:618 (C).
- Mirror case "republish first, drip adds later" cannot occur: drip apply refuses UPDATE_CYCLE_OPEN (run-drip-cadence.ts:434-438, update-cycle.ts:181-185) (A,B,C). Real mirror: drip-proposal.json is never removed, so any later non-drip cycle on a network that once ran drip refuses (A,B,C). Archiving it at close rejected: the status report reads it (gather-network-state.ts:152) (B).
- No test covers the refusal; dilutor-fit.test.ts lists one proposal site only (B,C).
- Rebuttals: B against 1b, null changes nothing a run can observe once 1a lands and adds a schema change; C for 1b under 3a, the field keeps two meanings.
- Merged notes: slots/fork-merged.md Q1; rebuttals slots/fork-rebuttal-B.md, slots/fork-rebuttal-C.md.

## Taken

A's pick under full autopilot, 2026-11-19, not operator words: **1a**.

Reason: removing over adding. The binding exists to protect recorded fits, which are read only for `new_article` ideas, so scoping the check to those entries removes the whole class (republish, swap, rebalance, fixture weave, stale proposal) with one rule, and it lets the consumer's already-open cycle f53f2515 plan with no ledger edit (signpost 6a). Under 3a the wrong state is the reader's assumption that every entry is proposal-bound; the schema requires every writer to store a 64-hex value (ledger.schema.json:918-922) (B).

Rejected: 1b, no done-criterion distinguishes it from 1a and it adds a schema type change and writer edits; 1c breaks every 0.4.0 ledger (`additionalProperties: false`) or needs a schema bump, and the reported cycle stays blocked.

Binding mechanisms: a drip entry carrying a `new_article` idea whose proposal entry was edited still refuses PROPOSAL_BINDING_MISMATCH (negative done-criterion); proof runs through `network-plan.ts --preview` and the site-draws preview, both callers.

Standing dissent: C prefers 1b (writers store null).

Correction 2026-11-19 from leaf review (A's pick, not operator words): rebalance never meets the binding, it covers never-deployed sites (rebalance-dilutors.ts:85-87) and a proposal lists only engine-processed sites (run-drip-cadence.ts:506-508) (B). The reader decides from the open entry the callers pass (B). Proof boundaries are `network-plan.ts` (real run and `--preview`) and `previewSiteDraws` called directly (B, C).
