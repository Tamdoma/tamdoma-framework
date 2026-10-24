# Brief: content-length-caps

## What

Satellite content checks stop flagging two forms that break nothing:
- a `meta_description` longer than 180 characters, in `write-satellite-content/scripts/assemble-page.ts`, again in `verify-network.ts`, and in `data/page-frontmatter.schema.json` and `data/page-evidence.schema.json` (an empty or missing one is still flagged) (B,C);
- more than one marked disclaimer sentence, in `assemble-page.ts` and `data/page-evidence.schema.json` `disclaimer_sentences.maxItems` (B,C) (each marked sentence must still appear verbatim in the body, and `disclaimer_body_sha256` must still match the body).

The repair instructions a writer reads for these findings state the same rules the checkers enforce.

## Why

Each of these findings buys a repair round on probabilistic model output with no visitor defect: search engines shorten a long description, and two true disclaimers are not broken copy. The operator's rule (#389): "only fail when something real breaks".

## Done-criteria

1. A page draft whose non-empty `meta_description` is over 180 characters assembles and verifies with no `meta_description_missing_or_invalid` finding and no schema failure (B,C); an empty or missing one still gets that finding in both places.
2. A draft marking two disclaimer sentences that both appear verbatim in the body, with a matching body hash, assembles with no disclaimer finding and no schema failure (B,C); a marked sentence absent from the body still gets `disclaimer_sentence_absent`, and a stale hash still gets `disclaimer_body_sha256_mismatch`.
3. The writer and repair instructions for these fields (`write-satellite-content/subroutines/targeted/repair-links.md`, `repair-paragraphs.md`, `repair-review.md` and any other instruction stating a 180-character or one-sentence limit) no longer state either limit.
