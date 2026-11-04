# Brief: package-text-repeat

## What

After every site package of a design round is saved, one network-wide pass of the package gate (`check-site-design.ts` in a network mode over the network's site packages) refuses each site whose designer-written literal sentence (text in chrome.html or a page template, outside bindings, inline HTML inside a sentence ignored) also appears in another site's package, naming the sentence and the other sites. Renderer bindings and interface labels (short non-sentence strings such as menu or button labels) are not compared. Refused sites go to site-design repair like the gate's other violations, and the design skill runs this pass as the closing step of each design round, after the parallel site dispatches finish.

## Why

In network sbb-greenwich-ct-2026-11 designers wrote stock lines into package chrome, for example the footer "General education, not medical advice." on sites 1, 6 and 9 (45 pages); no check compares package-authored text across sites (Tamdoma/tamdoma-framework#536, item 4).

## Done-criteria

1. Over three saved packages, the network pass refuses the two sites whose footers carry the same sentence (after normalization), naming the sentence and each other; the same pass refuses a sentence in one site's page template that equals a sentence in another site's chrome even when one copy wraps words in inline HTML; with the sentence reworded on one site, the pass accepts.
2. Bindings (the binding ids of each page kind) and interface labels shared across sites do not cause a refusal; a network with one site passes.
3. The design skill runs the network pass after a round's site packages are saved and routes refused sites to site-design repair; the hand-written homepage-chain site packages pass in the satellite fixture spine.
