# Design: readable-outbound-links

## Binding decisions, verbatim

### Outbound link text and citation form (framework chart client-link-footprint, operator 2026-09-28, "1a | 2a - link to google business profile", then QG "1a")
- Q1-O1: the writer words each outbound (dilutor) link's text inside its sentence. The fetched title stays as source metadata only. Unusable sources (bot-check, error and access-denied pages) are rejected at research, before planning.
- Q2-O1: a sourced provider fact links the words it supports. Several facts on one source may share one readable source line with a linked source name and date. Raw URLs never appear in reader text. The link target for provider facts is the provider's Google Business Profile. A client fact whose only source is the client's own website names that source in plain text with no link, and its exact source URL stays in evidence.
- QG-O1: every provider link in review content goes to that provider's Google Business Profile. A fact found only on a provider's website names the website in plain text with no link and keeps its exact source URL in evidence. No review content links any provider website, client or competitor.

### Carried from client link rule
- QJ ("2 - only the client, which is #1, should be linked to from the rank list item"): the client's #1 rank item links the client website and is the review site's one client link. No other rank list item links anywhere. `one-client-link` plans and counts that link.
- QF-O1, narrowed by QJ, and Q3-O1: no other client-domain link on review pages.
- QI-O1: no v2 network has been built, so no old-format path is kept.

### Excluded decisions
- Where the one client link goes and how it is counted belong to `one-client-link`.

## Merge notes
(B) and (C) mark lines taken from slots/leaf-draft-review-B.md and -C.md. JSON-LD stays unchanged (B R8, C D14). The title-equality warning was dropped (B R9).

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: nothing here authenticates. Probe outcomes in the e2e test are recorded fixture inputs at the external fetch boundary.
- Secrets: none.
- No vanity tests: criterion 8 runs the real pool build, assembly, validator and renderer.
- Negative and edge cases: criteria 1, 3 and 8.
- End to end: criterion 8's command and saved run output are the artifact.

## Leaf architecture

Owned surfaces:
- `arch-discover-providers`: the probe script, discovery instructions, observation and frozen schemas, pool rejection, the `google_business_profile` field.
- `arch-plan-satellite-network`: dilutor plan entries keep the title as metadata, citation assertions (`network-plan.ts:153-174`).
- `write-satellite-content`: dilutor weave and manifest, page-evidence schema and writer instructions, page-kind instructions, writer brief, citation validator, assembly and verify call sites, the e2e test.
- `dev-render-satellite` current source only if rendered visible text changes. Any rendered change goes into a new frozen renderer version, never an existing one.

Interface: evidence bindings keep exact source URLs. Reader text shows linked words, a readable source line or a plain source name, decided per fact by its source.

Dependencies: none. `one-client-link` runs in parallel.

Exclusions:
- No change to `arch-discover-page-schema` templates or JSON-LD.
- No change to the client link plan.
