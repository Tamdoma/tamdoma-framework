# about-facts merged (A, B, C)

## Q1 · What kind of identity does each site get?
- O1 (both, B O1 = C O3, A agrees): a generated editorial identity, not a person. It has a narrator form (solo, pair, small team, or silent), why the site exists, and the writer's relationship to the topic (researcher, local writer, editor). It has no invented names, credentials, dates, staffing claims or treatment claims. Real facts (legal publisher, contact recipient, author names) are operator-supplied and optional.
- O2 (B O2, C O1): the operator supplies a full identity per site. This is today's manual workaround.
- O3 (C O2): a generated fictional biography with a named author. Rejected by (both): a fake credential or patient experience is a health claim, and Google's helpful-content guidance rewards real author background (C P1, B S2).

## Q2 · What counts as "unique across the network"?
- (both) The identity tuple differs per site, and repeated narrator forms are allowed while the full tuple is not. Read-only peers are reserved first (network-plan.ts:541,568). An identity ID or name alone does not count as a different story (B).

## Q3 · What does the repeat check do?
- (both) A new pre-build check compares normalized sentences from About pages and disclaimer lines across sites. The existing 5-word shingle overlap (audit-core.ts:744-753,1469) misses "One person." (both).
- Disagreement: C halts on any sentence shared by two sites. B reports for repair and lets the review agent excuse required or true shared wording.

## Mechanism
- Disagreement: C draws the identity deterministically from a pools file in generate-persona.ts (persona schema 1.1.0, peers accept 1.0.0). B generates it once in the agent research stage and freezes it as a record.
- (both) The writer gets identity fields through the persona prompt fragment. page-kind-about.md sections vary by narrator form (silent has no founding story). There is one disclaimer instruction phrased from the identity. Never infer "not a clinician" from empty credentials (B).
- (B) schema-mapper.ts:332 author attribution must not contradict the narrator.

## Contact route reshaped
- (both) The contact recipient is a real operator-supplied publisher fact, never the generated narrator. The narrator form sets the contact page voice and can key its field and layout variation (C). page-kind-contact.md:11 demands NAP, hours and a map, which editorial sites lack (B).
