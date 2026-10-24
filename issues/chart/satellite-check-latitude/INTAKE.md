# Intake: satellite-check-latitude

## Scope

One destination in the framework repo: satellite-network checks stop a build only on real breakage. #387 and #388 are instances already fixed on the active leaf branch `homepage-chain-recording`; #389 is the inventory, and its undelivered remainder is this chart's work.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#387
- GitHub: Tamdoma/tamdoma-framework#388
- GitHub: Tamdoma/tamdoma-framework#389
- Operator: door pane wA:pMT, 2026-10-24T09:17Z, /chart-issues arguments

## Source: operator 2026-10-24 door pane

I've pulled another set of issues. We need to prioritize the recent failures that watch-framework agent (tab here in herdr) seeded just now. Use slot b and slot c consultants (they're already here in this herdr tab). Use autopilot mode.

## Source: Tamdoma/tamdoma-framework#387

# design-satellite-homepage may paint text carriers: check-rendered-contrast halts unresolvable on background-image/gradient

Source: Tamdoma/tamdoma-framework#387
URL: https://github.com/Tamdoma/tamdoma-framework/issues/387

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

A paid `design-satellite-homepage` session wrote a `home.css` carrying
`background-image`/`linear-gradient`/`radial-gradient` rules on the copy
sections it laid out. The audited build then halted
`NETWORK_BUILD_FAILED site=site-2` with `check-rendered-contrast`
findings of the form:

```
"selector": "html > body > main > div > section:nth-of-type(2) > div > p:nth-of-type(1)",
"unresolvedReason": "background image or gradient at html > body > main > div > section:nth-of-type(2): repeating-linear-gradient(90deg, ...)"
```

Every text element under a painted section is unresolvable — a paid design
that is contract-valid by `site-design.md` cannot pass the audit. This is
run bac3b420 (grant G6) of the homepage-chain-recording leaf; both sites
failed the same way (site-1's own CSS, which site-2's look-alike copies).

## Location

`.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`
(semantic-carrier rule, lines ~34; home.css output contract, lines ~67) vs
`.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts`
(`unresolvedReason: 'background image or gradient at ...'`, ~line 230).

## Reproduction

Seed a satellite network, let a `design-satellite-homepage` session write
`05-design-system/homepage-design/home.css` containing
`background-image: ...gradient(...)` on a section carrying text, then run
the audited `run-sites.ts` build. Deterministic: any gradient on a text
carrier produces these findings.

## Expected behavior

The design contract and the audit should agree: either `site-design.md`
states that text-carrying elements may not paint `background-image` or
gradients (so a session cannot emit them), or the measured-contrast path
evaluates text over painted backgrounds instead of reporting them
unresolvable.

## Urgency

Paid two-site runs of the homepage-chain recording lane are spending
multiple dollars per attempt and dying at the audited-build step on this
gap. Workaround: none inside the lane — the planted site-2 design copies
site-1's home.css verbatim, and site-1 itself fails identically.

## Suspected cause

`site-design.md` mandates carrier *classes* (bg-surface-*/text-role-*) but
is silent on painted backgrounds. `check-rendered-contrast` treats any
`background-image`/`gradient` on a text element's ancestry as
unresolvable rather than measuring the composite. A paid session's free
CSS hand can therefore emit contract-valid output that the audit must
halt. Whose view: agent.
Files read: `subroutines/units/site-design.md`, `scripts/contrast-core.ts`
(carrier-validation + unresolvedReason branch), run log
`implementation/check-paid-run-g6-1792831088769-1155775.log`.
Not inspected: whether the same halts fire for plain `background-color`
rules (the findings name only image/gradient).
Related reports: Tamdoma/tamdoma-framework#60 is also a
`check-rendered-contrast` failure but a different mechanism (DOM
anonymizer hashing the carrier classes); none covering painted
backgrounds.

## Source: Tamdoma/tamdoma-framework#388

# design-satellite-homepage writes contract-valid palettes that fail the audit's measured pair table

Source: Tamdoma/tamdoma-framework#388
URL: https://github.com/Tamdoma/tamdoma-framework/issues/388

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

A paid `design-satellite-homepage` session wrote a `manifest.json` palette
that passes `satellite-tokens.schema.json` but fails the audited build's
measured pair table on `light/surface.elevated`:

```
"foreground": "brand.accent",     "measuredRatio": 1.373, "requiredRatio": 3.5, "scheme": "light", "selector": "accent-indicator"
"foreground": "brand.accentHover","measuredRatio": 1,     "requiredRatio": 3.5, "scheme": "light", "selector": "button-fill"
"foreground": "border.default",   "measuredRatio": 2.241, "requiredRatio": 3.5, "scheme": "light", "selector": "divider"
"foreground": "brand.accentHover","measuredRatio": 1,     "requiredRatio": 5,   "scheme": "light", "selector": "link"  (hover)
"foreground": "brand.accent",     "measuredRatio": 1.373, "requiredRatio": 3.5, "scheme": "light", "selector": "focus-ring"
```

The run (homepage-chain G7, run 1dcd4a0a) halted
`NETWORK_BUILD_FAILED site=site-1` at the audited build. The G6 run of the
same leaf had died the wave before on the sibling gap in #387 (painted
backgrounds, fixed by rule in site-design.md) — this is the palette half of
the same contract silence.

## Location

`.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`
output contract for `manifest.json` `palette` ("the tokens-yaml object shape
from satellite-tokens.schema.json", ~line 65) vs
`.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts`
`SATELLITE_COLOUR_PAIRS` (4.5 text / 5 hover-link / 3.5 accent-indicator,
button-fill, divider, focus-ring on every surface role, both schemes).

## Reproduction

Give a `design-satellite-homepage` session a site whose brief produces a
light palette with a darkish `surface.elevated`; the session writes
contract-valid tokens the audit then halts on. Deterministic given such a
palette; the session itself is probabilistic.

## Expected behavior

`site-design.md` should tell the designer the hard bound, or the audit's
pair table should be published as a checker the session runs locally before
writing the manifest — e.g. "every SATELLITE_COLOUR_PAIRS row must clear
its margin in each scheme, including accent/border/hover pairs against
surface.elevated." Schema validity alone does not imply AA+margin.

## Urgency

Each paid two-site chain run dies one wave later on a contract the
instructions don't state; run G7 spent ~1 USD to reach this halt.
Workaround: none — the palette is session output, not fixture input.

## Suspected cause

`site-design.md` states the semantic-carrier rule and (after the #387 fix)
the no-painted-backgrounds rule, but nothing names the measured pair
margin the audit enforces on the palette itself. The session's free palette
hand can pick any schema-valid `surface.elevated` that breaks accent or
border pairs. Whose view: agent.
Files read: `subroutines/units/site-design.md`, `scripts/contrast-core.ts`
(SATELLITE_COLOUR_PAIRS, checkSatellitePairs), run log
`implementation/check-paid-run-g7-1792831829677-1197942.log`.
Not inspected: whether any skill-side spec validator could run the same
pair table before the build.
Related reports: Tamdoma/tamdoma-framework#387 (sibling gap: painted
backgrounds vs the same audit), #59 (surface.tint schema vs the same
audit), #367, #60 (same check, different mechanisms); none covering the
palette-pairs silence.

## Source: Tamdoma/tamdoma-framework#389

# Satellite-network checks halt LLM output that is slightly off, not broken

Source: Tamdoma/tamdoma-framework#389
URL: https://github.com/Tamdoma/tamdoma-framework/issues/389

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

The satellite-network blueprint halts or fails on LLM-written output that is a little different from what a check expects, where no visitor would see a defect. The homepage-chain-recording paid runs died this way repeatedly (G3 body h1, G6 unmeasurable gradient, G7 declared pair table), about USD 10.70 over 7 attempts.

Operator statement: only fail when something real breaks. Colours or values that are somewhat off are not realistic constraints for probabilistic LLM output. Do not constrain the LLM so tightly it cannot breathe.

Inventory of brittle checks (B = brittle kind: exact match, stricter-than-standard threshold, unmeasurable-as-fail, or a test/rule pinning exact form). Lines are on `main` unless marked.

Contrast
- C1 `test-audit-satellite-network/scripts/contrast-core.ts:396,477`: `required = pair.min + SATELLITE_CONTRAST_MARGIN` (0.5), so 5.0 text and 3.5 non-text, above WCAG 4.5/3. Removed on leaf branch `homepage-chain-recording` (90c106296).
- C2 `contrast-core.ts:422-433` `SATELLITE_COLOUR_PAIRS` checks every role on every surface and state of the palette, including pairs the page never renders; called from `audit-core.ts:1483-1496,1589`. G7 halted here. Removed from the audit on the leaf (a36b9b21e). Generator self-check `design-create-design-system/scripts/generate-satellite-tokens.ts:207-208,334,640` still uses margin and table (deterministic output, may be fine).
- C3 `audit-core.ts:1579-1580`: any rendered record with `unresolvedReason` (gradient, image, opacity != 1, blend) halts `CONTRAST_BACKGROUND_UNRESOLVED`. On the leaf (90c106296) it now passes and lists them under `unmeasured`.
- C4 `contrast-core.ts:349-390` via `audit-core.ts:1527-1536`: static class vocabulary. Every text element needs exactly one `bg-surface-*` and one `text-role-*` class, and text utilities from a closed regex, else halt. Rendered measurement already judges real contrast. Still present on the leaf.
- C5 `dev-render-satellite/scripts/tokens-css.ts:133-139` `SEMANTIC_CONTRAST`: renderer halts if any of 5 text roles on any of 3 surfaces is under 4.5, used or not. A third copy of the same rule (render 4.5, audit table 5.0, rendered audit 4.5/3).
- C6 `tokens-css.ts:44-47`: palette values must match `/^#[0-9a-fA-F]{6}$/`, rejecting `#fff`, `rgb()`, named colours.

Rendered profile
- C7 `test-audit-satellite-network/scripts/verify-rendered-review.ts:294-308`: font stacks compared as full strings, so the same font with other fallbacks halts `RENDERED_PROFILE_DEFECT`. On the leaf (90c106296) only the primary family is compared.

Render and content
- C8 `dev-render-satellite/scripts/site-dist.ts:912-920` `BODY_H1_PRESENT` halts the build. Content verify has no repair path for an existing body h1.
- C9 `write-satellite-content/scripts/home-display.ts:108-110`: more than 3 display lines throws.
- C10 `write-satellite-content/scripts/assemble-page.ts:399`: `meta_description.length > 180` is a finding.
- C11 `assemble-page.ts:421-426`: more than one disclaimer sentence, or a marked sentence not found by exact `includes` in the body, is a finding.
- C12 `_shared/libraries/chrome-copy.ts:39,101-103`: nav label over 22 chars throws `CHROME_COPY_INVALID`.
- C13 `write-satellite-content/scripts/content-weaver-contract.ts:166-170`: more than one body-link sentinel throws `MULTIPLE_BODY_LINK_HOSTS_EMITTED`.
- C14 `test-audit-satellite-network/scripts/audit-core.ts:1929,1934`: `design_system_uniqueness` threshold 0, any shared design slug fails the pair.
- C15 Skill instructions demanding verbatim or exact form: `write-satellite-content/subroutines/targeted/page-kind-*.md` ("exactly once"), `repair-paragraphs.md:28`, `repair-links.md:27` ("verbatim"), `repair-display.md:32`, `display-copy.md:39` ("exactly"). Enforcement in code not verified.

Tests pinning exact output
- `test-audit-satellite-network/test/run-fixtures.ts:1448,1520-1522` (exact `unresolvedReason` strings), `:5391-5395,5498-5502` (profile defect)
- `.claude/hooks/tests/satellite-review-spine.test.ts:499`
- `dev-render-satellite/test/page-structure-render.test.ts:245,302,366`, `record-expectations.ts:719-725` (body h1)

## Location

Satellite-network blueprint: `test-audit-satellite-network`, `dev-render-satellite`, `write-satellite-content`, `design-satellite-homepage`, `_shared/libraries/chrome-copy.ts`. Seen through `.claude/workflow/scripts/record-homepage-chain.ts` paid runs.

## Reproduction

Run a satellite build where a session picks a palette with an unused low-contrast pair, paints a gradient behind text, or emits a font stack with other fallbacks. The build halts although the rendered page is readable. Frequency: most paid homepage-chain runs hit one such halt.

## Expected behavior

Checks fail only on real breakage a visitor or the pipeline would hit: measured text below WCAG 4.5/3, missing or corrupt files, bad schema, broken bindings, security (script, `javascript:`), spend caps. Small deviations in LLM-chosen values pass.

## Urgency

High. Each brittle halt costs a paid run (about USD 1 to 2) and blocks the satellite-homepage-design epic's last leaf. Workaround: fix each halt by hand on the leaf branch, as done for C1, C2, C3, C7.

## Suspected cause

Checks were written to pin the deterministic generator's output, then reused unchanged on LLM-written palettes, HTML and copy. The same rule is enforced at several stages with different thresholds (C1, C2, C5), and "could not measure" defaulted to fail (C3).
View: both (reporter statement, agent inventory).
Files read: the cited lines above on main and on the `homepage-chain-recording` worktree (`/home/ivan/.akrogon/worktrees/framework/homepage-chain-recording`).
Not inspected: versioned renderers `dev-render-satellite/renderers/1.0.0`-`1.11.0`, `prepare-rendered-review.ts`, `check-lighthouse.ts`, `verify-network.ts` bodies (word limits at `:1279`), `arch-discover-providers`, `arch-differentiate-satellite-anatomy`, `write-network-link-plan`, `admin-satellite-*`, workflow replay scripts.
Related reports: Tamdoma/tamdoma-framework#387 (painted backgrounds halt, C3; asked for a new rule instead), Tamdoma/tamdoma-framework#388 (declared pair table, C1/C2; asked for a new rule instead). Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-10-22 (limit 30), and "contrast margin" (limit 10).

## Agent findings

- The watch-framework pane (wA:pF9) filed #387 (08:39Z), #388 (08:51Z) and #389 (09:15Z) during paid runs G6 and G7 of leaf `homepage-chain-recording`.
- Leaf branch commits `90c106296` and `a36b9b21e` already remove C1 (margin), C2 (audit pair table), C3 (unresolved halt, now an `unmeasured` list) and C7 (primary-family font compare). `91bd0edfe` added a no-painted-backgrounds rule that `90c106296` removed again. The leaf's `sources` hold only #366. Operator approval relayed for G8: "G7's halt (#388) is resolved on this branch by removing brittle checks, not by adding rules".
- Consultants found two checks #389 missed: C16 `contrast-core.ts` `validateSchemeContrast` (via `parseScheme`, every surface x role >= 4.5 at audit parse) and C17 `assemble-page.ts` `unknownProperNoun`. See slots/map-B.md and slots/map-C.md.
- #389's C8 claim "no repair path" is wrong: `assemble-page.ts` emits `body_h1`, `verify-network.ts` routes it to paragraph repair (B, C).
- C5 lives in frozen renderer bundles `dev-render-satellite/renderers/<v>/render.js`; a source edit changes no pinned site.
