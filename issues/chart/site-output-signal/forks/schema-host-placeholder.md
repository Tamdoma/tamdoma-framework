# Schema host and placeholder flags (#682)

## Question

Q5. How do foreign-host JSON-LD identities and template placeholder values become flags that reach `findings.json`?

### Carries

Signposts 3a, 4a; needs N4 (saved or synthetic crawl exports, no licence).

## Findings

Merged map K5 and rebuttals. Head: `test-audit-technical-seo/scripts/extract-schema-values.ts:60-68` (flag union), `:158-209` (`buildNested` materialises nested entities, C rebuttal 7), `:233-243` (empty means `""`), `:404-412` (incomplete-entity merges across pages, D RB9), flag sites `:442-555`; `data/schema-value-rules.yaml:176-226`; `test/schema-values.test.ts:235-238` pins the YAML by sha256 to a chart draft; `subroutines/validation/spider-findings-ingest.md:196` emits one `schema-review` finding per `flags[]` entry carrying `rule`, `pages`, `evidence` verbatim (generic); the recorded replay (`schema-values.test.ts:240-260`) shows ingest emitting per-flag findings with rule names and triage marking `schema-review` `review-needed`. Triage row `spider-findings-triage.md:164` lists the four current rule names; editing it needs a paid capture (as Q4). Reproduced: synthetic export through the extractor gives 0 flags (B,C,E).

## Taken

A's pick under full autopilot, not operator words: 5a as the mechanism, parked 2026-11-18 on late need N8.

- Mechanism, kept for resume: `foreign-host` on site-owned positions in the entity walk (business types, Organization, WebSite, WebPage and its subtypes listed in `schema-value-rules.yaml`), `@id`/identifier and `url`, and BreadcrumbList `ListItem.item` as a string or a nested node's identifier/url (C, E F8), http(s) only, host with `www.` stripped compared to the host parsed once from `manifest.site` (D); one flag per foreign host. `placeholder-value`: a whole value that is one bracketed token, per value before any merge (D RB9); one flag per token. The sha256 pin is replaced by one rule-file invariant case (E F9).
- Why parked: a new rule name in `flags[]` matches no triage row, and triage then must emit an `unclassified-finding` error marker (`spider-findings-triage.md:82,164,182-186`, B). Flags and the triage row must ship together, and a triage-row change needs a fresh recorded `claude -p` session (standing design; precedent `issues/chart/spider-triage-rows/forks/live-proof.md`). No grant covers it (N2). No useful outcome survives the cut: flags without the row add error markers to every plan.
- Resume when N8 is supplied: a fresh map on this leaf only.
- Rejected: eTLD+1 compare (E); placeholder limited to URL/email/telephone/sameAs (E); counting placeholders as missing in incomplete-entity (C); build-side `verify-schema-conformance.js` gap (C, recorded only); waiver file (E).
- Standing dissent: E (eTLD+1, property bound), C (build-side fold-in).
