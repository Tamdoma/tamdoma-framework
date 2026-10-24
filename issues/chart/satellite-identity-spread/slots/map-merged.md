# Merged opening map: satellite-identity-spread

Sources: [map-A](map-A.md), [map-B](map-B.md), [map-C](map-C.md), all read 2026-10-21. Tags name the slots whose own lines say the same thing.

## Agreed evidence

- Names have no sibling reservation. `renderBusinessName` fills a site_type template from the archetype name pool plus the network's frozen `name-topics` (`generate-persona.ts` `renderBusinessName`); `peerState` keeps cell and identity id, never `business_name` (`network-plan.ts` `peerState`) (A,B,C).
- #322's names match `local_qa` `{descriptor} {topic} Desk`; three sites can share `patient_teacher` (one cell per temperament) and its 12 descriptors, which hold both "Patient" and "Plain" (A,C).
- The preview (`_shared/scripts/site-draws.ts` `previewSiteDraws`) draws only the persona cell; network-plan halts `PLAN_DRAW_MISMATCH` on cell disagreement (A,B,C). The preview is the single draw calculation that both network-plan and `build-pools --check` consume (`site-draws.ts` header; `build-pools.ts` imports `previewSiteDraws`) (A, checked after maps).
- The 20 identity records still assume physical work or products after fb421ec48; #284's review-judged proof on one non-trade replay passed them anyway (A,B,C).
- `content-prep` copies `editorial_identity` verbatim into every brief (`prepare-briefs.ts` `briefJson`) (A,B,C).
- Frozen personas stay; the replan lock from satellite-plan-fit holds (A,B,C). The skinsation network in #325 was already rewritten and re-synced by the operator (INTAKE #325 Observation) (A).

## Fork N1: name distinctness (#322)

Q1 Which names count as too close?
- Exact normalized equality only: misses #322's "Plain"/"Patient" pair (A,B,C reject).
- Word rule on the final string: normalize case, punctuation and "&"/"and"; clash when equal or when exactly one word differs with the rest equal in order (A). B asks for a deterministic rule with positive and negative examples (B).
- Structural key from rendered parts: topic plus fixed tail, whatever descriptor or stem was drawn (C). Cost: in a one-topic network every QA site shares the topic, so the key needs enough parts (C).
- Edit distance or similarity threshold: threshold is a guess (A,B,C reject).
- Model or operator judgment: nondeterministic (B,C reject).
- Compare final strings after compaction, overrides included (B).

Q2 Where is the reservation and what happens on clash, override or exhaustion?
- `business_name_blacklist` handoff input to the generator, name-only sub-seed retry, network-plan pre-reserves unaffected peers like identity ids (A,B,C first lean; C calls the preview the cleaner long-term home).
- Draw names inside the shared preview, the way contact slugs are allocated, and pass the drawn name to the generator (C option). A after the maps: a name rule that can run out of names is a pool-dependent failure, so outside the preview `build-pools --check` would pass a network that network-plan then halts on, which breaks the pool-parity contract. This moves A to the preview.
- Override clashing with a peer or another override: halt naming both sites, never rewrite (A,B,C).
- Exhaustion: halt with a named error, bounded attempts (A,C).
- Non-clashing sites keep byte-identical names; cell, persona_id and voice_seed unchanged on a name retry (A,B,C).
- Enlarging the 12-entry pools: lowers odds, guarantees nothing; separate, not blocking (C). Not proposed (A,B).

## Fork N2: identity fit (#325)

Q1 How do records fit any niche?
- Rewrite all 20 at topic level as reader questions and evidence habits that hold for a trade, a medical or beauty service and a non-physical service; ids, schema and seeded draw unchanged (B,C pick; A's "abstract reader decisions, drop product-document sources" is the same move).
- Niche families with a classifier or config field: coverage debt, filtered-pool exhaustion (A,B,C reject).
- `{niche}` templating: niche words are not niche fit (C reject).
- Network-sourced or model-written identities: best fit, adds a model contract and invented-expertise risk (A lean second, B,C reject unless the rewrite comes out interchangeable).
- Drop `topic_focus`: schema change across readers (C reject; A's lean was to drop niche nouns, not the field).

Q2 What proof catches what #284's proof missed?
- Judge every record, not only drawn ones, against three named unlike niches (A,B,C), and show today's pool failing the same judgment before the rewrite (C).
- Keep the mechanical half mechanical: ids unchanged, same seed draws same id, count still covers the largest network (B,C).
- A standing three-niche fixture so later pool edits re-run it (C).
- No banned-word list as acceptance (B,C).

## Split

One issue, two parallel leaves: names (#322) and identities (#325), no dependency (B,C; A accepts over two standalone issues). C: parallel only while N2 stays data-only; any N2 route that changes `HandoffInputs` collides with N1's call site.

## Off route candidates

- Making sibling names avoid a shared template shape so the network does not read as one family to reviewers or raters (C Q1). Out: the destination is distinct, truthful brands, not concealing common ownership (B Q5, E9 Google spam policies) (A).
- Distinctness across two networks for one client (C Q3): intake scopes one network (C).
- Name colliding with the client or a reviewed provider (C Q2): real, not in either report; record only (A).
- Network size beyond the 20-identity cap (C Q5); a printed name-and-identity table at plan end (C Q6): not in the reports (A).
- Duplicate home titles on snapshot-covered homes keep their recorded titles (C R7): consequence of the satellite-page-titles lock, stated, not fixed here (A,C).

## Where slots differ

- N1 Q1: A's one-word rule vs C's structural key.
- N1 Q2: A now picks the preview for parity; B and C picked the generator handoff input first.
- N2 Q2: whether the three-niche check is a standing fixture (C) or a review recorded in the leaf report (A).
