# Where do About page facts come from?

## Question
Q1 · Where do a satellite's publisher facts come from?
- A The operator supplies real publisher facts per network. No personal origin story is written when none exists.
- B The persona generator adds a named author or founder.

### Carries
- satellite-network-simplify CHART.md:4 destination: "Core stays: operator-supplied identity".

## Findings
- generate-persona.ts:104-113 has no author fields. page-kind-about.md:11,19-21,33 demands a founding story. (A,B,C)
- B recommends A: a generated founder is invented identity. C: the persona already generates business_name, archetype and voice, so the real fork is operator-supplied versus generated facts for the whole persona.
- Human prerequisite under A: the operator supplies publisher facts per network before content-batch.

## Taken
Blind round 2026-09-28: slots/about-facts-A/B/C, merged, rebuttals. Question reframed to QQ after reading #82 in full.
Operator 2026-09-28: "qq a |"

- QQ-O1: each site gets a generated editorial identity (why the site exists, topic focus, research method, voice), drawn deterministically from a file of complete identity records and unique per network with read-only peers reserved first. Headcount, staffing and personal background appear only when the operator supplies them as real facts. No invented names, credentials, dates or treatment claims. The writer gets the identity in every page brief. About sections vary by identity, and disclaimers are phrased from it. A pre-build check flags sentences repeated across sites as repair entries, skipping operator-supplied strings.
