# Disclaimer instruction

This file is the single source of the disclaimer rule for every page kind. Page-kind subroutines point here; never restate the rule elsewhere.

A disclaimer is a sentence that qualifies what the page claims about who publishes the site or how it relates to the businesses it covers.

- At most one disclaimer sentence per page, written in the page's own words.
- Phrase it from the brief's `editorial_identity` fields.
- State no headcount or background unless the brief's `supplied_facts` provides it.
- Never reuse a fixed wording or another site's sentence; there is no canonical phrase list.

Marking: record the sentence in the evidence draft's `disclaimer_sentences` (at most one entry, verbatim) and set `disclaimer_body_sha256` to the sha256 of the session body file it appears in. Assembly refuses a marked sentence missing from the session body, a count above one, or a hash that does not match the session body.
