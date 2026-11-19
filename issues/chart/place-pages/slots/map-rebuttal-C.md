# Map rebuttal: place-pages (slot C, 2026-11-19)

## K1 page identity on the brief
- Q1, Q4: no disagreement.
- Q2: retract C's `facts/local.md#<area>` fragment — `verify-section-traceability.ts:135` calls `readYamlFile` when `#key` is present, which breaks on `.md` frontmatter (2026-11-19). Accept D's topic form (`{client_fact, facts/local.md}`). Disagree with B's ref swap (breaks lock #710 Done when, `forks/seed-decision-710.md:43`) and A's writer-only rule (leaves `PageBrief` silent on local facts, failing lock #709, `forks/seed-decision-709.md:16`).
- Q3: disagree with A/B/D keeping `base_stem` as the only section-set mechanism. Consequence: seed #709 requires sibling pages to differ in section set or order (`forks/seed-decision-709.md:16`); leaving `verify-section-traceability.ts:192` (`ids !== entry.list`) and `wireframe.ts:355` (`sections: entry.list`) locked forces 1 split sidecar per differing sibling (exact workaround #709 reports, `INTAKE.md:53`), and even split stems fail `extract-template-family.ts:659` (`UNRESOLVED_CONTENT_SOURCE`) unless `template-composition-v1` marks differing sections `conditional: true`. Also note a Fix-bar fact against seed #709's "or order": `extract-template-family.ts:684` iterates composition `order`, silently erasing per-page reordering in built HTML until compositions/build support dynamic order. (Minor: C searched Google Search Spam Policies + Sterling Sky/Whitespark live on 2026-11-19, not recalled.)

## K2 #710 joins and risks
- Q1, Q5: no disagreement.
- Q2 (R1): disagree with D keeping `offices[0]`. Consequence: `arch-create-ia/subroutines/mapping/local-pages.md:27` puts multiple same-city offices on one `gbp_landing_page` (`offices.length > 1`); `offices[0]` silently drops `offices[1..]`'s `locations/<office>/geo-areas.md` and wrong-routes serving office downstream.
- Q3 (R2): disagree with D keying `hasRouteFacts` on `area`. Consequence: a read-less, lock-less, service-less `gbp_landing_page` (has `office`, no `area`) gets `hasBrief === false` (`wireframe-scripts.ts:84-85`), `joinRoute` returns `page_brief: null` (`wireframe.ts:350`), and `sectionBriefs` falls back to `stem_brief` (`wireframe.ts:364`) carrying unresolved literal `locations/<office>/geo-areas.md`, violating #710 Done when.
- Q4: retract C's IA-stamp proposal (avoids reopening handed-off `page-plan-carries-identity`) and accept A/B (`PageBrief.office`, already exposed to Step 5b via `read-wireframes.ts` and to carry via `joinRoute`, contingent on Q3 keeping `hasRouteFacts` on `office`). Disagree with D (`write-content` never reads `route-facts.yaml`, `carry-wireframe-briefs.ts:5`; `borrows` is absent on `gbp_landing_page`/`city_service`, `geo-service-pages/design.md:12`).

## K3 #711 child links
- Q1, Q3: no disagreement.
- Q2: no disagreement with D's additions, but note `write-content/libraries/writer-brief.md:41` (HEAD) still lacks `section`-tag link routing (present only in Buffalo's uncommitted `writer-brief.md:67`, 2026-11-19); without adding it alongside the table rule and `custom-page.md:193` carve-out, writers ignore `section: child-links`.

## K4 #719 area facts
- Q1, Q2, Q4, Q6: no disagreement (accept B's place isolation + D's `unit_id` sort; drop C's spillover and history-last script ranking).
- Q3: disagree with D's script word match against service slugs. Consequence: fails on Buffalo `facts/local.md` (2026-11-19) — `"Lyme disease"` (`sanborn-08`) misses `ticks`, `"rodent"` misses `rats`/`mice`, and non-stemmed substrings false-match — substituting a brittle heuristic for a model choice (signposts 3a).
- Q5: disagree with B dropping folder rows for single-place units. Consequence: discards valid owner `folder_text` on entry-less places (tested by `area-facts-allocation.test.ts:266-269`); accept D (once per place across specs).

## K5 recordings and split
- Disagree with applying `#713`'s deferred re-record precedent to `#710` (`map-merged.md:47`). Consequence: unlike `#713`/`#714` (byte-equal `route-facts.yaml`), `#710` modifies `plan-units.ts` output (`route-facts.yaml` gains `office` on Buffalo landing and `city_service` pages), which immediately fails `ia-spine.test.ts:3927` (`expect(route-facts.yaml).toEqual(recEvidence/route-facts.yaml)`); because `route-facts.yaml` and `kit/contracts.md` §Local Area are model-facing stage 6 inputs (`fixtures/ia-spine/README.md:167`), `#710` requires its own Buffalo stage 6 re-record under signposts 4a (never hand-patched).
- Otherwise no disagreement on split/edges.
