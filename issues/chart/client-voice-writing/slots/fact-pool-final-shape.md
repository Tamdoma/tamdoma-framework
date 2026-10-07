# Fact pool: proposed final shape after operator answer (A draft for one focused check)

Operator 2026-10-07, verbatim: "1 - Is this another run, another subphase? What I don't want to happen is research on a per page basis because that spends a lot of tokens and doesn't help. We can do it in batches if that's okay. And then we can distribute to different pages, different types of info, which is local. ut this is only for local website builds. | 2a | 3a | 4a |"

## Changes to the merged view
- Lane: local website builds (LBW) only. NBW, ECOM, landing, pitch and satellite get no fact pool and no gap research. Claims their own sources do not back are omitted or narrowed by the review step. This replaces F5 and B R1.
- No new phase and no new run. The `info-gathering-research` skill gets a `routes:` map (skill schema routes, as arch-create-ia/SKILL.md:156-175): `default` gathers VOC only (NBW, ECOM, landing), `local` gathers VOC then area facts (LBW phase sets `route: local`). This amends voice-voc's "no scope or route" note, the phase is unchanged.
- Research is batched per service area or location (arch-create-ia/SKILL.md:52-57 inputs), never per page. One pass per site, saved to a declared business path beside voc/research.md (proposed `facts/local.md`), reused across projects.
- Each entry carries a `type` (proposed: history, landmark, neighbourhood, community, geography, market) beside F2's fields.
- Prep (extract-unit-specs, existing step) distributes: for each area, sibling pages that use that area's facts get different entries, spread across types. Fewer entries than pages means some pages get none. No research is triggered from prep.
- Q2 2a: the review step checks numbers, dates and names against the page's assigned entries. No new script. Proper-noun validation stays.
- Q4 4a: target a few solid entries per area, no retrieval or clock cap, log calls, time and tokens, ask the operator for an area with none.

## Check
Report only disagreements or gaps with file:line evidence, under 15 lines, codes F1..Fn:
1. Is `routes:` the right mechanism for local-only area facts, or does a per-skill `produces` entry the default route never writes break write authority or exit checks (voice-voc write authority: exact path in produces plus live declared-output window)?
2. Which LBW pages consume area facts (location pages, service-by-location pages, others), and is prep the right place to distribute?
3. Anything wrong or missing.
