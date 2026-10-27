# Brief: network-copy-review

## What

The writer's verify phase compares repeated authored sentences across every authored page kind, not only About bodies and disclaimers, and exempts verified quotations, required factual passages and conventional interface labels by one definition. It collects cross-site evidence (headings, opening paragraphs, client-mention passages, heading sequence per kind) into one evidence file. The verify phase runs in order: collect, then the session judges repeated framing and token synonyms against one rule that the writer instructions also state and writes a verdict bound to the exact compared bodies (read-only peers included), then acceptance. A missing or stale verdict prevents acceptance, and a repair makes the verdict stale. (A,B) Findings become `paragraphs` repairs on the affected site's page, naming the colliding passages and the other sites' versions. A page gets one copy repair, then the network blocks to the operator. Read-only peer sites are never repaired.

## Why

The network check misses short repeated headings, openings and client-mention framings across sites, because it compares only About bodies and disclaimers (`verify-network.ts`) and whole-page shingles (#400).

## Done-criteria

1. On a hand-written two-site fixture, a repeated authored sentence on two sites' non-About pages yields a `paragraphs` repair item for an affected page naming both passages.
2. The same fixture with a repeated verified quotation or required factual passage yields no repair, while a sentence that only shares a topic term or provider name with another site is not exempted for that reason.
3. The evidence file lists each site's headings, opening paragraph, client-mention passages and heading sequence per page kind.
4. A hand-written verdict naming repeated framing routes a `paragraphs` repair to the named page; a verdict that names a read-only peer page routes the repair to the affected page of the site being written.
5. A page already repaired once for copy and named again blocks the network to the operator with the finding.
6. With no verdict file, or a verdict whose bound bodies differ from the current bodies (a changed or repaired page), verify does not accept and names the stale or missing verdict; a hand-written passing verdict bound to the current bodies lets verify accept. (A,B)
7. The writer instructions and the verify instructions read one rule and exemption definition, checked by an agreement test.
