# nav-contract, merged notes (A from nav-contract-A.md, B from nav-contract-B.md, C from nav-contract-C.md)

## Q1 nav contract
- 1a (A,B,C): optional chrome-only `{{{nav_links}}}` renders a renderer-owned `<nav class="site-nav"><ul>…</ul></nav>` from the same `packageNav` entries as `{{{nav}}}`, one shared items builder so labels and order cannot diverge (C); `{{{nav}}}` stays required exactly once (phone disclosure plus Escape/focus-leave script), `{{{nav_links}}}` at most once (C; logo already counts at-most-one). Package switches forms per width with `display: none`, stated in site-design instructions (C). Cost: new frozen renderer version, binding set/count change in site-design.ts, a duplicate link list in the DOM on opted-in sites.
- 1b rejected (A,B,C): ::details-content is Baseline 2025 (Chrome 131, Safari 18.4, Firefox 143), older browsers keep the box; a closed disclosure with hidden summary and forced-visible content is a state mismatch for AT/focus/find-in-page (B,C via Roselli, O'Hara); identical DOM on every site (C).
- 1c rejected (A,B,C): packages cannot ship scripts, so package disclosures lose renderer-owned Escape/focus-leave; measures fall back to structural guessing (#497 class).
- Where the chrome is found: package-supplied chrome hook checked at save (B) vs renderer hooks only at document scope, which are unique per page by the binding counts, so a rail may sit outside `<header>` (C) vs nav's closest('header') (A).
- Consumer-local renderers such as `1.12.1-local` (#497): not a supported surface; their packages convert to `{{{nav}}}` plus `{{{nav_links}}}` on rebuild (B,C ask; A agrees).

## Q2 desktop rule
- 2a (A,B,C) with definitions (C): lists located by renderer hooks only (`.site-nav`, `details.site-menu`, pooled `.site-header`/`.site-topbar nav ul`); report visible form `inline` / `collapsed` / `none` / both visible; for inline: `wrapped` (more than one row with some row holding two or more links, rows grouped by getBoundingClientRect top within a tolerance, not offsetTop), `broken_labels` (a single word split across lines via per-word Range; wrapping between words is not a break), `overflow_px` against the nav container and viewport; every link of the visible list counted (C). Fail wrapped, broken labels, overflow > 0, none, both visible. Pass one row, single-column rail, visible collapsed toggle. `rows` may stay as a diagnostic the verifier does not judge (C).
- Verifier wiring (B, confirmed by A at verify-rendered-review.ts requireMeasuredJudged, which skips header captures at width >= 1024 and projects phone fields only): the desktop branch of measuredStateFailures is dead code today; desktop rule enforcement is rubric-only. 2a must wire desktop header captures into the verifier so reviewer and checker run one rule (B).
- Limit (B): the wrap heuristic is evidence, not intent detection; a top bar wrapped to one item per line looks like a rail; screenshot judgment covers it. Deliberate multi-row desktop nav is not a sanctioned form (C R5; B asks).
- 2b rejected (A,B,C): keeps rows-0 empty pass and mid-word pass. 2c rejected (A,B,C): loses cheap repeatable evidence.
- Recapture: measurementIdentity already hashes page-measure.mjs (A,B,C); missing new fields halt REVIEW_CAPTURE_RECAPTURE.
- C extra: hit-test each link (visible list painted under an overlay passes 2a). Not observed in any report.

## Q3 variety
- 3a with half cap (C): required direction field `top-bar`/`side-rail`/`collapsed`, checker refuses one form on more than half the sites; C's own pitfall: nothing compares shipped to assigned form, so 3a degrades to 3b unless rendered review checks it; existing directions files need repair.
- 3a plain (A): all-same refusal.
- Amended 3b (B): site-design learns the forms (prefer visible links when they fit, NN/g); network-plan's existing joint `direction` prose names each site's desktop nav treatment and varies it across sites; the existing variety unit (rendered-satellite-variety.md `desktop-chrome` pair entry over 1024/1440 header captures) judges actual sameness on renders. No enum, no checker change. B: form labels prove nothing about rendered difference; nine bars plus one collapsed pass 3a.
- 3c rejected (A,B,C).
- Evidence: NN/g Pernice and Budiu 2016 (A,B,C) hidden desktop nav hurts discoverability; NN/g Kaplan 2025-06-13 icon recognition improved, task performance not shown (B).

## Where slots differ
1. Chrome location for the new list: package hook at save (B) vs renderer hooks at document scope (C) vs closest('header') (A).
2. Q3: amended 3b on existing owners (B) vs 3a with half cap (C) vs 3a plain (A).
3. Per-link hit test (C only).
