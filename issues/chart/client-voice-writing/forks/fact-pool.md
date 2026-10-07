# Fact pool

## Question
Q1: Does prep give each page its own facts, or does every page get the area's facts and the writer picks?
Q2: Does a script check numbers, dates and names against the assigned facts, or does the review step alone?
Q3: Where and when is the fact record built?
Q4: What bounds the research run?

### Carries
- Map K7, K9, practitioner Q4, P6, P9. Source #189.
- voice-voc final check B F8: batch workers read only declared items (write-batch/SKILL.md:38-41,70-74), so how customer quotes from the research deliverable reach each page is decided here with the facts.

## Findings
Merge: [slots/fact-pool-merged.md](../slots/fact-pool-merged.md), rebuttals applied.
- F1 The review step checks claims but cannot supply missing knowledge, so one outside-fact record is still needed. Owner facts stay in the business folder and customer words in voc/research.md, no second copy. Outside evidence already in the folder is reused first (A,B,C).
- F2 Entry: id, statement, verbatim excerpt with context, URL, retrieval date, subject, place and time qualifications (B,C).
- F3 Built once and reused on unchanged scope. Gap research or operator refresh only. The old record stays until the new one succeeds (A,B,C).
- F4 Conflicts: owner-business claims go to the operator with both values and sources, research never edits the folder. Outside facts follow the better public source with both logged. Unresolved claims are not written. Approved text is flagged only. A conflict field prevents repeat research until evidence changes or the operator refreshes (A,B,C). Former Q3 answered.
- F5 Scope is outside facts (areas, landmarks, market), not every claim. Former Q2 answered. Website lanes use it, landing reaches it through info-gathering-research, pitch and satellite keep their own sources and may research only a named gap (A,B,C).
- F6 Delivery: prep embeds per-page fact entries in the spec. Shared whole files (voice.md, approved copy, voc/research.md) reach workers through a list field `source_paths` in work.items and batch.reads. check-batch-reads.ts:75-80 already checks array entries exist. Prep selects, never summarizes or strips qualifications. Answers voice-voc B F8 (A,B,C).
- F7 Service areas are an IA input (arch-create-ia/SKILL.md:55-57), so area facts can be gathered before IA (C).
- F8 Depends on rewrite-round: acceptance proves a create and a rewrite read the declared facts and quotes (B,C).

## Taken
Operator 2026-10-07, verbatim: "1 - Is this another run, another subphase? What I don't want to happen is research on a per page basis because that spends a lot of tokens and doesn't help. We can do it in batches if that's okay. And then we can distribute to different pages, different types of info, which is local. ut this is only for local website builds. | 2a | 3a | 4a |". Restated once ("elid"). Final shape checked by B and C: [slots/fact-pool-final-shape.md](../slots/fact-pool-final-shape.md), [B](../slots/fact-pool-final-check-B.md), [C](../slots/fact-pool-final-check-C.md).

- Lane: local website builds (LBW) only. NBW, ECOM, landing, pitch and satellite get no fact pool and no gap research. Claims their own sources do not back are omitted or narrowed by the review step. Replaces F5's lane list.
- No new phase and no extra run. The `info-gathering-research` skill gets a `routes:` map (skill.schema.yaml:190-202, precedent arch-create-ia/SKILL.md:156-175): `default` gathers VOC (NBW, ECOM, landing), `local` gathers VOC then area facts, and the LBW phase sets `route: local`. Amends voice-voc's "no scope or route" note only.
  - `produces` stays route-neutral and lists both paths. The skill text says which route writes which. The handoff's declared-output window names the exact paths the route writes: VOC only for default, VOC and facts for local. No business-root window. One write-lane reachability edit covers both paths (validate-write-lane-reachability.ts:69-80) (B F1-F2, C F1).
  - Acceptance covers default without facts, local with facts, and local reuse (B F1).
- Q3-3a: research is batched per place, never per page, one pass per site, saved to a declared business path beside voc/research.md (proposed `facts/local.md`) and reused across projects. Places come from the folder before IA: SAB `service_areas`, PLB each location's `locations/<city>/geo-areas.md` (C F4). If IA later adds an unresearched place, prep reports the gap and never researches (B F4).
- Entries carry F2's fields plus `place` and `type` (proposed: history, landmark, neighbourhood, community, geography, market).
- Q1 distribution in prep (extract-unit-specs, the existing one-per-site prep run, local-business-website.md:32-36): for each place, sibling pages get different entries spread across types, via one `inputs.area_facts[]` block on any unit whose real sections use area facts. In the consumer that is service pages, location pages, homepage and contact (C F3). Not restricted to one unit type, and no area section is added to pages that lack one (B F3).
  - location-page reads `area_facts[]` instead of the separate `location_details.neighborhoods/landmarks` lists (C F3).
  - Add `area_facts[].place` to the unflagged list at extract-unit-specs.md:194, or prep halts with CANONICAL_SOURCE_VIOLATION (C F5). Do not reuse the trade-only Step 2.6c (:199) (C F6).
  - Allocation is stored and reused across selected rewrites, so a rewrite never takes an entry an untouched sibling holds. Exhaustion is reported (B F5).
  - A page with no entry left uses the folder's own area text, no research (C F7).
- Q2-2a: the review step checks local outside numbers, dates and names against the page's assigned entries. Addresses, credentials, prices and service availability are checked against their business records, never an area entry (B F6). No new script. Proper-noun validation stays.
- Q4-4a: a few solid entries per place, no retrieval or clock cap, calls, time and tokens logged. A place with none goes to the operator. A failed facts pass keeps usable VOC, saves what is supported and never overwrites a good earlier record (B F6).
- Carry: location-page.md:58 "Emphasizes geographical entity vectors" is scope 2a text to remove (C F8).

Foreclosed: per-page research, fact pools outside LBW, a separate facts phase, a numbers script (2b), keeping facts only in the workspace (3b), a retrieval or clock cap (4b).
