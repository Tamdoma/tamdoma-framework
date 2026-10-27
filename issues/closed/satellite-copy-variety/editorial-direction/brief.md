# Brief: editorial-direction

## What

The writer's prep phase session, which already runs once per network and sees every site, writes one editorial direction per affected site before `prepare-briefs.ts` runs. A direction gives the site's reader purpose and, for each page kind the site uses, an ordered list of section intents. Briefs and repair inputs carry the page's direction and the persona's voice fields. Page-kind instructions stop prescribing part order, glossary, closing heading and sitemap presentation order, and keep required coverage. The 20 `site_reason` values lose their shared "This site exists" frame. Assembly refuses a heading that equals one of the kind's internal part labels.

## Why

Every site in a network gets the same instructions and the same order, so parallel writers produce the same outlines, headings and "This site ..." openings (#397, #398, #408, #409). The persona's voice fields are dropped before writing (`prepare-briefs.ts` takes only `editorial_identity`).

## Done-criteria

1. On a hand-written fixture network, the prep gate `editorial-direction-complete` passes when every affected site has a direction covering each page kind it uses, and prints one refusal line naming site and kind for a missing kind and for two sites whose section-intent sequence for a kind is equal after normalization.
2. A brief written by `prepare-briefs.ts` for a fixture page carries its site's section intents for that page kind, `tone_of_voice`, `temperament`, `writing_instructions` and the `voice_seed` sentence band, formality and clause depth, and carries no signature or banned transition phrases.
3. A `paragraphs` repair input for a fixture page carries the same direction as that page's brief.
4. No page-kind instruction prescribes a part order, a glossary, a closing heading or sitemap presentation order, and each still states its required coverage: supplied-fact limits, child coverage, attribution, client-link placement and sentinels.
5. No two `site_reason` values in `editorial-identities.json` share their first three words and none starts with "This site"; home and about instructions tell the writer to use its meaning and never open with the site describing itself.
6. Assembly refuses a fixture page whose heading equals an internal part label of its kind and names the heading; the instructions' agreement test reads the same label definition.
7. An update cycle over a fixture network with one built read-only site and one new site writes a direction only for the new site, with the built site's direction or briefs given as read-only context, and the built site's stored briefs stay unchanged.
