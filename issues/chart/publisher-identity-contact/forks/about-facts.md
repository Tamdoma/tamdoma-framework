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
