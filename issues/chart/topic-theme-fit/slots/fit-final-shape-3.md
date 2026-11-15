# Proposed final shape, revision 3: forks/fit.md B1 and B8

Round: the operator's answer of 2026-11-13T12:14:55Z, verbatim `c4 1a 2a 3a - loosen the themes, don't make it too strict`. Revision 1 is slots/fit-final-shape.md (checks slots/fit-final-check-B.md, -C.md, -D.md); revision 2 is slots/fit-final-shape-2.md (checks slots/fit-final-check-2-B.md, -C.md, -D.md). Revision 3 changes only C3 and C4, marked `rev 3`. Changes from revision 1 carry the slots that asked for them. Everything not marked is unchanged from forks/fit.md `## Taken`.

## B1

The judgment is one model pass over the whole network, made in its own research subroutine that runs after the pool search and before the pool build. It reads every site's `persona_angle` and `target_keywords` together, with `working_title` and domain as context only. It writes `00-network/topic-ownership-judgments.json`. `subroutines/discovery/search-pools-citations.md` and `pool-observations.json` keep their bytes.

- [C1] (C) It reads each theme broadly: the named subjects plus the closely related subjects in the same subject or service family, problem area or audience. A record does not need to repeat the persona or keyword words. Medical example on the reported network: the knee, hip and shoulder site may own elbow, ankle and sports-injury joint pages; the PRP and prolotherapy site may own other regenerative injection pages.
- [C2] (B,C,D) A record is kept away from a site only when it is outside that site's own broad subject area. A record inside two sites' areas is C3's case. Example: PRP for the knee is outside the spine site's area, so the spine site never owns it; the joints site or the PRP site may.
- [C3] (C,D; rev 3 C) A record inside more than one site's area goes to exactly one of them, never two. C2 comes first: a record is never assigned to a site whose broad area it is outside, not even to keep a group together. Among the sites whose area holds the record, groups break the tie: a child record goes to a site that owns a section of its group, and a section goes with the children it needs. A child counts toward a site's fill only when that site owns a section of its group. The first judgment uses no need figures. On a re-judgment, the gate's shortfall line for a site is the need, and an overlap record goes to the short site when it fills that shortfall.

## B8

The new subroutine owns the themed top-up.

- [C4] (D; rev 3 D) For each (site, pair) shortfall the gate names, where a pair is topic hub with article, top-N list with comparison, or QA topic with question: one top-up pass over that site's broad subject area that gathers the pair together, sections and the children that name their group, the persona and keyword subjects first and then the related subjects from C1, under the existing source, value, group and probe rules (one pass may hold several queries), then one new judgment. A shortfall the gate names again for the same (site, pair) after its own top-up, whether on section size, child size or group match, refuses the pool build per shortage-and-recording 1a (site, page kind, need, count on hand). The loop ends with at most one top-up per site and pair. The gate keeps reporting the first failure per site, so a second short site or pair gets its own top-up when it is first named.
- [C5] The broad reading is not a filler rule. A record outside a site's broad subject area is never assigned to fill a count; the operator did not pick 1b (nearest-related filler).

## Proof contract

- [C6] (C,D) The recording proof's test-authored record-to-theme map lists: core records of each theme, records clearly inside one sibling's area only, `either` records inside two areas, and clear no-site records, including at least one nearest-related filler candidate for the planted short theme. Core and sibling-only records pass only on their site; no-site records pass only unowned; `either` records pass on any of their sites or unowned. The planted short theme stays short with every core, adjacent and `either` record that could go to it counted under the group fill test. The proof also checks that the short site's final owned stock holds at least one record that was not planted, and that the real pool build and prospective draw pass. The deliberate break stays: today's generator (forks/fit.md R10) gives sites sibling-only records and fails the map.
- Not adopted (A): C's rule that an `either` record must go to the short site whenever that site needs it. After the top-up the short site may fill from newly found records, so an `either` record on a sibling or unowned is valid; the real build and draw passing is the proof that need was met.

## Unchanged and still binding

B5: scripts check function only, never meaning, wording, a score or a taxonomy. Sibling sites stay disjoint by id. B9: a conflict between `persona_angle` and `target_keywords` gets no automatic precedence and is reported.
