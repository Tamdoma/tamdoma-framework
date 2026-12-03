# Cross-site copy rule

This file is the single source of the cross-site copy rule and its exemption definition for every page kind. The writer guidance, the verify judgment step and the paragraphs repair subroutine point here; never restate the rule elsewhere.

## Rule

- No page repeats another page, on this site or another network site: no authored sentence verbatim, and no framing repeated — the same claim structured the same way, the same headings, openings or client-mention phrasing as another page. Swapping words while keeping the same claim and sentence structure is still a repeat. Each page's headings, opening and client-mention passages sit in the site's own voice and facts. A section intent or required fact the briefs hand every page is a move to make, never wording to reuse as a heading or opening. A sentence the page quotes from a verified source or must carry as a required factual passage is recorded verbatim in the evidence draft's `quotations` or bound in `topic_bindings`/`claim_bindings`; a colliding sentence that is not a required passage is dropped or replaced with a different fact, never merely reworded.
- A heading or framing shape repeated across sites is a cross_site_copy_review finding, including the same heading text or a heading sequence or opening-framing pattern that recurs.
- Headings that narrate the page's drafting inputs, missing sources or drafting constraints are cross_site_copy_review findings on every site that carries them.

## Exempt matches

A repeated sentence is exempt only through one of these verbatim normalized matches against the page's own evidence or config:

- A sentence matching a `supplied_facts` value.
- A verbatim verified quotation recorded in the page evidence's `quotations`.
- A required factual passage bound in `topic_bindings[].passage` or `claim_bindings[].claim`.
- A markdown heading or section-root display title (conventional interface labels).
- A sentence is never exempt only because it names a topic term or provider.
- A unique, reader-useful heading about a ranking or review method or the site's sources.
- A text unit (table cell, sentence or bullet lead-in) that is only a recorded business name — the client name or a dossier provider name — is never a repeat on any page kind.

## Marking

Mark verified quotations like disclaimer sentences: record each quoted sentence verbatim in the evidence draft's `quotations`. Required factual passages keep their existing `topic_bindings`/`claim_bindings` entries; they are not quotations.
