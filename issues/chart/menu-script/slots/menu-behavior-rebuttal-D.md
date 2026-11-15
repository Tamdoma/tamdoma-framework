# Rebuttal D: menu-behavior

Slot D, 2026-11-14. Disagreements only.

- R1. Dropped question. My X3 is missing from "Open questions raised": if b is taken, who proves it in Safari and Firefox, and is that proof required before handoff? The merged Evidence line itself says no run proves Safari tap focus, Firefox or real package CSS. The closest listed question (C XQ2, B R7) covers assistive technology only.

- R2. Dropped evidence gap that decides the C versus D findability line. My E8 said it is not checked whether PublicWWW or NerdyData index external stylesheet files. The renderer rule would live in `assets/site.<hash>.css`, not in page source. Until that is checked, neither "small marginal findability" (C) nor "rarer selector than the script" (D, mine) is proven. I withdraw the strength of my own claim to that extent. One free search on each service for the existing fixed line `.site-menu > summary { list-style: none; cursor: pointer; }` would settle it: hits mean stylesheet text is indexed and a new rule under b is a new exact-match string across clients.

- R3. I disagree with C's reason on its own terms. "It names hooks already in the HTML" compares a class token with a whole rule. A source search matches exact snippets (map M10). The hook names are short generic tokens. A rule built from `:has(:focus-visible)`, `[open]`, `:not(:focus-within)` and those hooks is one long exact string that no unrelated site would carry. If stylesheets are indexed (R2), the rule is the better search key of the two.

- R4. The pitfall "Under b, overlay painted outside the `> ul`" is removed only for new packages. The removal listed is one sentence in the design brief, which is my X1 applied by A. A brief sentence cannot change a package that already exists. Built sites take b by upgrade with their current stylesheet, so on those sites nothing shows whether the rule hides the covering paint, and B measured a case where it does not. The stated benefit of b on the 172 reported sites is therefore unmeasured. What would remove it: run the chosen rule against real built package stylesheets, for example the repo's fixture packages, before handoff, and record how many paint the overlay on the list.

- R5. One cost of b has no removal listed. After Tab-out, a mouse click on blank content shows the panel again over the page (A, D measured). The merged notes list it as a cost under Q1 b but not under Pitfalls. Nothing short of a script removes it, and the notes should say so.

- R6. My position is stated correctly and does not change: a, with b as fallback. If R2 comes back "stylesheets are not indexed" and R4 shows the rule works on existing packages, my first reason against b falls away and only the open-but-invisible state and R5 remain. I would then accept b.
