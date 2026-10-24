# Opening map: satellite-identity-spread, slot A

Evidence read 2026-10-21 (better-than-training, inspected code and data):
- `generate-persona.ts` `generatePersona`: one `deterministicSeed` (niche, geography, site_type, seed, archetype blacklist) feeds both `selectCell` and `renderBusinessName`; `identitySeed` adds the identity blacklist. No name input from peers.
- `renderBusinessName`: per site_type 3 templates; `{descriptor}`, `{stem}`, `{type_suffix}`, `{publication_suffix}` from `name-pools/<brand_archetype>.json`; `{topic}` from the network's frozen `pools/name-topics.json` (`planPoolPaths` -> `networkPoolPaths`). The archetype blacklist blocks `archetype:temperament` cells, so three sites can share `patient_teacher` (3 temperaments) and draw from the same 12 descriptors. #322's "Patient"/"Plain" are both in `patient_teacher.json` descriptors (12 entries). Four pools (field_veteran, master_practitioner, methodical_diagnostician, patient_teacher) hold 12 entries per list, the rest 60.
- `network-plan.ts` persona loop: feeds `blacklist` and `identityBlacklist` in config order, peers not affected push their cell and identity id; a `reservedIdentityIds` retry exists for identities. Nothing collects peer `business_name`.
- `_shared/scripts/site-draws.ts` preview draws only the persona cell (`assignPersonaCell`), not the name; `network-plan` halts `PLAN_DRAW_MISMATCH` on cell disagreement. A name rule inside the generator does not touch cell parity unless it can halt.
- `editorial-identities.json`: 20 records after fb421ec48 (#284 fix, in release 2b0ad8e4). Every `topic_focus` and `research_method` still assumes physical work or products: estimates, tool lists, materials, warranties, spec sheets, failure modes, DIY boundaries, emissions, workmanship. Home nouns are gone, the frame is not.
- The #284 leaf (`issues/closed/satellite-plan-fit/neutral-identities`) asked for "niche-neutral" records judged by review on one non-trade fixture replay. It passed review and shipped the frame #325 reports. A review-judged rewrite already failed once.
- Consumers: `prepare-briefs.ts` copies `editorial_identity` into every brief, `verify-network.ts` passes it to chrome repair, `generate-satellite-tokens.ts` reads it.
- `business_name` is the home page title (chart satellite-page-titles) and the brand in chrome; `business_name_override` (brand-override leaf, #280) lets config pin a name to a domain.

## Forks

F1 Where name distinctness is enforced (#322)
- F1a Network-plan collects peer names (frozen peers included) and passes `business_name_blacklist` to the generator; the generator redraws only the name parts with an attempt label on a clash, cell and identity seeds unchanged, and halts after a bounded number of attempts. Sites with no clash keep today's name. Cost: one new handoff field. Later risk: an override that clashes with a peer must halt, not redraw.
- F1b Post-check only: network-plan halts on a duplicate. Cheap, but turns a solvable draw into an operator stop every time.
- F1c Make names unique by construction (one shared descriptor sequence per network). Changes every existing name draw, breaks determinism for frozen networks.
- Recommend F1a.

F2 What "nearly the same" means
- F2a Normalized word lists (lowercase, strip punctuation, "&"/"and"): clash when equal, or when one word differs and the rest match in order (#322's "Patient Lip Enhancement Desk" vs "Plain Lip Enhancement Desk"). Deterministic, testable with the report's three names.
- F2b Also forbid a shared `{topic}` between siblings. Stronger spread, but the topic pool is network-sourced and may be small; exhaustion becomes reachable and would need the preview to draw names too (parity, pool-parity leaf).
- F2c Edit distance on characters. Catches typos but flags unrelated short names; harder to explain.
- Recommend F2a. F2b invites a parity gap.

F3 How editorial identities fit the niche (#325)
- F3a Rewrite the 20 records a second time as niche-neutral. Cheapest; already failed once under review judgment.
- F3b Niche families: records tagged by family (trade/product, health and aesthetics, professional services, ...) with a config field picking the family, validated at the boundary. Fits by construction, but every new niche class needs 20+ records and a mapping, and `assertIdentityPoolFits` per family.
- F3c Network-sourced identities: the research finalize route writes `pools/editorial-identities.json` for the network from the client niche, frozen and checked like `name-topics`; the generator draws from it. Fits any niche, reuses the frozen-pool path; adds model work and a live replay proof, and pool-parity must cover the new pool.
- F3d Remove the niche-bearing fields: keep `voice` and an abstract angle (`site_reason`/`topic_focus` restated as reader decisions with no subject nouns, such as "compare options before committing", "what to expect afterwards", "costs and how they add up") and drop `research_method` sources that name product documents. Removes the trade frame instead of guarding it; the writer already gets the niche from `client.industry`. Risk: abstract angles read generic; must still differ per site.
- Lean F3d or F3c. F3d removes the fragile part with no new stage; F3c is the only option that is niche-specific.

F4 Proof for F3
- A review on one non-trade fixture passed last time and missed the frame. A proof must check the records against more than one non-trade niche (for example med spa, legal, software) and the trade regression, with recorded examples, not one reviewer's pass.

F5 Frozen networks
- Frozen personas stay (replan lock from satellite-plan-fit). New and replanned sites get the fix. The skinsation network was already hand-fixed.

## Split

One issue, two parallel leaves: name-distinct (#322, deterministic, generator + network-plan) and identity-fit (#325, data + possibly research). No dependency; they touch different fields. Both under one issue or two standalone issues: two standalone issues is simpler since each closes its own report.

## Pitfalls
- Name redraw changing cell or identity seeds: removed by a separate attempt label used only for name parts, and a criterion that non-clashing sites keep their names.
- Override clashing with a peer: halt with both site ids.
- Third identity rewrite review-passing again while still framed: removed by a multi-niche criterion with recorded examples.
- Name rule that can exhaust only at plan time: bounded attempts, plus build-pools parity only if exhaustion is reachable (F2b).
