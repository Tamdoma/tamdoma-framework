# Brief: kind-arrangement-spread

## What

Each entry in a network's `homepage-directions.json` carries a sibling `arrangements` map keyed like `kinds` (the `kinds` idea strings are unchanged), declaring for each page kind an arrangement: `one-column`, `two-column`, `grid`, `stepped` or `split`. For each page kind used by 3 or more sites, the arrangement takes at least two values across those sites and no value covers more than two thirds of them. The directions check enforces it beside the existing lockup and pinning spread, the network-plan rule text states it, design prep passes each site's arrangements into its spec as declared values, and the site-design unit treats the arrangement as that kind's container arrangement. Existing networks get the field through the existing directions plan repair at their next design prep.

## Why

All 10 `kinds.about` ideas in network sbb-greenwich-ct-2026-11 use one composition, one large sentence, a single-column body and a ticked method list, because network-plan only requires each idea to differ as text, so paraphrases of one composition pass (Tamdoma/tamdoma-framework#536, item 3).

## Done-criteria

1. A directions file whose entry lacks an arrangement for one of its kinds, or holds a value outside the set, is refused naming the site and kind; idea text checks behave as before.
2. A network where one value covers more than two thirds of the sites using a kind (3 or more sites), or only one value is used, is refused naming the kind and its participating sites; a network of 1 or 2 sites using a kind is not constrained for it; lockup, pinning and nav rules behave as before.
3. The network-plan instructions hold the exported arrangement spread rule verbatim beside the existing spread rule, and the instruction check refuses them when it is missing; plan repair of a directions file whose only violations are arrangements adds or replaces those values and keeps every direction and idea text.
4. Design prep puts each kind's declared arrangement into the site spec, the spec check accepts it, and the site-design unit tells the designer to arrange that kind's container accordingly, without a `layout:` token.
5. Recorded fixture replays and the homepage-chain spine pass, with the hand-written directions fixture and the derived chain seed design specs carrying arrangements that pass the real check.
