# Cross-site copy rule

This file is the single source of the cross-site copy rule and its exemption definition for every page kind. The writer guidance, the verify judgment step and the paragraphs repair subroutine point here; never restate the rule elsewhere.

## Rule

- Never repeat another network site's authored sentence verbatim.
- No repeated framing: the same claim structured the same way, the same headings, openings or client-mention phrasing as another site.
- Write each page's headings, opening and client-mention passages in the site's own voice and facts.
- When the page quotes a verified source or must carry a required factual passage, record the sentence verbatim in the evidence draft's `quotations` (quotations) or bind it in `topic_bindings`/`claim_bindings` (factual passages).

## Exempt matches

A repeated sentence is exempt only through one of these verbatim normalized matches against the page's own evidence or config:

- A sentence matching a `supplied_facts` value.
- A verbatim verified quotation recorded in the page evidence's `quotations`.
- A required factual passage bound in `topic_bindings[].passage` or `claim_bindings[].claim`.
- A marked `disclaimer_sentences` entry.
- A markdown heading or section-root display title (conventional interface labels).
- A sentence is never exempt only because it names a topic term or provider.

## Marking

Mark verified quotations like disclaimer sentences: record each quoted sentence verbatim in the evidence draft's `quotations`. Required factual passages keep their existing `topic_bindings`/`claim_bindings` entries; they are not quotations.
