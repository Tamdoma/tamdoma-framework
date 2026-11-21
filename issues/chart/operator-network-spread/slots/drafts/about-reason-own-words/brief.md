# Brief: about-reason-own-words

## What

The About and home writer instructions (`page-kind-about.md`, `page-kind-home.md`) tell the writer to express the site's `site_reason` in the page's own words, and never to copy a sentence of it. That holds whether the reason arrives as the identity field or inside a direction intent that quotes it. The fixture network's About and home units are re-recorded under the new instructions.

## Why

Writers are told that identity statements "state only their `editorial_identity` field", so they copy the catalog's `site_reason` sentence verbatim. Two such sentences appear on the About pages of three of one operator's networks (Tamdoma/tamdoma-framework#732).

## Done-criteria

1. page-kind-about.md and page-kind-home.md carry the own-words rule for `site_reason` from either source, in both the Duties and the Validation lines, and no longer tell the writer to state `site_reason`. The "state only their `editorial_identity` field" phrase stays for the other three fields. Proof: the reviewing seat's reading of the two files.
2. The fixture network's About-kind and home units are re-recorded by real sessions through `record-fixture-weave.ts` under the approved grant. In the reviewing seat's reading, each page, body and frontmatter, gives its site's reason in its own words rather than restating the field. The recorder's verify cycle accepts the run. Proof: the re-recorded units, their recording meta, and the reviewing seat's reading, per the standing design's model-choice line.
3. After the re-record, the fixture network's 07-build, build records and renderer expectations match the new content, through the deterministic refresh fixture-network/README.md describes. Proof: the destination's `checks`.
