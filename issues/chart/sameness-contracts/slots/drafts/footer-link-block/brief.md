# Brief: footer-link-block

## What

In a satellite site package, any `{{{client_link}}}` slot in `chrome.html` sits alone in its own block, whatever the site's placement: (A,C) its nearest non-inline ancestor holds no text other than the slot and no non-inline child elements. The site-design save check refuses any other shape under `SITE_PACKAGE_CLIENT_LINK`, and the rule text says so in the code rules and both design docs.

## Why

#527: site-4's chrome had `<p class="footer-client">Greenwich location: {{{client_link}}}</p>`, so all 18 pages presented the client as the site's own Greenwich location. The check only verified that the slot exists and the rendered anchor matches the link plan; nothing stopped designer text around it.

## Done-criteria

1. A package whose chrome has designer text beside the slot in the same block (`<p>Greenwich location: {{{client_link}}}</p>`, and the same label inside an inline wrapper) fails the site-design save check with `SITE_PACKAGE_CLIENT_LINK`.
2. A slot placed loose in `<footer>` beside other blocks (`<footer><p>© {{site.name}}</p>{{{client_link}}}</footer>`) fails the same check.
3. A slot alone in its own block, bare or inside inline wrappers (`<p><span>{{{client_link}}}</span></p>`), with other footer text in sibling blocks, passes.
4. `SITE_PACKAGE_CLIENT_LINK` in `_shared/libraries/site-design.ts` states the own-block rule, and `design-satellite-homepage/subroutines/units/site-design.md` and `subroutines/repairs/site-design-repair.md` carry it verbatim (their instruction check passes).
