# Opening map: A

Written before reading map-B.md or map-C.md.

## Current state (inspected)

- Model-designed today: the homepage `<main>` body only. `design-satellite-homepage/subroutines/units/site-design.md` "Functional rules": the renderer owns `<head>`, header, nav chrome and favicon, and `home.html` is the body fragment. `render-page.ts` page assembly: `headerModule(ctx)` always, `heroModule` skipped only when `designed`, design body replaces `contentModule`.
- The design palette becomes the site-wide `tokens.yaml` (`site-dist.ts` design branch), but profile faces, `tokensToStylesheet` and variant assignment run for every site, and the profile stylesheet still loads on the homepage beside the design stylesheet. Design fonts apply only on `/` (`_shared/libraries/homepage-design.ts` `homepageDesignFamilies`).
- Profile and slot machinery: `dev-render-satellite` `profiles.ts`, `profiles.json`, `modules.json`, `variant-assignment.ts`, `apply-review-repair.ts`, `write-fonts.ts`, `check-colour-allowlist.ts`, `measure-header-offsets.ts`, `header-measurements.json`, about 24 tests, fixture `variant-assignment.json` files under `workspaces/seo/satellite-network/test/fixture-network`, and parts of `test-audit-satellite-network` and `_shared`. 33 frozen renderers (1.0.0 to 1.11.2, 29 MB) carry profiles in their bundles.
- Page kinds: home, article, topic_hub, about, contact, thank_you, plus not_found (`arch-differentiate-satellite-anatomy/data/sitemap.schema.json`). The renderer has no per-kind module (`render-page.ts` branches only for not_found), so every inner kind is one shared layout.
- Logo: `design-bootstrap-image-slots/scripts/generate-logo.mjs` with 8 template families, never rendered (#406). Favicon: `favicon-assign.ts` first free catalog mark (#405).
- Design steering: only industry plus a per-site direction from the network plan (`units/network-plan.md`); no craft guidance. `_shared/libraries/impeccable-design-contract/` (credited to Anthropic's frontend-design skill in its NOTICE) is used only by the audit `test-audit-design-impeccable`, not by the design session. `check-design-instructions.ts` is not wired anywhere but its own test.
- History: no chart decided to remove profiles. `satellite-visual-design` (2026-10-21) created them, `satellite-homepage-design` (2026-10-23, forks `design-form` D1-D6, `variety-gate` D14-D17, `cost-budget` D23-D25) left chrome and inner pages to the renderer.

## Forks

K1 What one site design covers.
- O1 (pick) One design session per site writes a whole-site kit: palette, fonts, logo, chrome (header, footer, phone menu) and one template per page kind (home, article, topic_hub, about, contact, thank_you, not_found), HTML with bindings plus CSS. The renderer fills bindings per page. One session per site keeps the site consistent with itself and lets the session make each kind distinct. Breaks later: one long session per site; a failed kind repairs the whole kit unless repair can target one kind.
- O2 One session for system plus chrome, then one per page kind. More sessions, each smaller; consistency across a site's kinds depends on the system file. Invites drift between kinds of one site.
- O3 Every page designed. Hundreds of sessions per network; rejected on cost and consistency.

K2 Who owns chrome markup.
- O1 (pick) The design writes header, footer and phone-menu markup and CSS with bindings (brand, nav entries, contact, client link). The renderer keeps head, schema, skip link, canonical and the no-script menu mechanism (`<details>`/`<summary>`) and checks toggle size, focus and that every nav entry is bound once. Removes P1 at its source: variety lives in written markup, not named slots.
- O2 Renderer keeps chrome markup, design only styles it. Same markup on every site, so header structure still matches (#403 class).

K3 Logo and favicon.
- O1 (pick) The design session writes the logo SVG and a small mark SVG; the renderer rasterises the mark to the favicon and binds the logo in the header. Retire `generate-logo.mjs`, `logo-templates`, the favicon catalog and `favicon-assign.ts`. Pitfalls: SVG safety (no script, no external refs) and text in SVG needing the design fonts (convert or reference the bundled face) — renderer validation removes both.
- O2 Keep the generators with network-wide spread. Keeps a catalog, which the operator's "completely randomly generated" excludes.

K4 What "your own specific front end design skill" names (operator question). Readings: (a) the frontend-design guidance carried by `impeccable-design-contract`, fed to each design session as craft rules; (b) the framework's `design-create-mockup` skill; (c) Claude's general design ability with no added text. (a) conflicts with the 2026-10-23 line "Give the design nothing else ... no house style". Craft rules are not a house style, but the operator must say.

K5 How variety is produced without a catalog.
- O1 (pick) Keep the network plan, widened: it gives each site a whole-site direction (type genre, layout idea, colour temperature, density, imagery treatment) and a per-kind layout idea, distinct across the network and fitting the industry. LLMs converge on similar output when asked the same thing; the plan, seeing all sites at once, is what spreads them. No fixed vocabulary.
- O2 Code draws random axes from fixed lists. A catalog again (P1, P7).
- O3 No plan, independent sessions. Mode collapse makes look-alikes; repairs pay for avoidable sameness.

K6 One rulebook (P2; #410, #411, #413, #414, #415).
- O1 (pick) The design session's check runs the real renderer over every page kind with the site's content, plus the build's own contrast, token schema, font and binding checks, so a passing saved design cannot fail at build for a design reason. Token schema follows `theme_mode`; palette keys come from one shared definition; `@font-face` carries weight and style; directory unit outputs hash; `closeDesignPhase` fallback deleted (P5).
- O2 Fix each seam separately and keep separate checkers. Leaves the next seam to appear at build.

K7 Removing profiles.
- O1 (pick) A new renderer version with no profile, slot, assignment, profile repair or catalog code; the source tree deletes them and their tests. Frozen bundles stay untouched because built sites must keep reproducing (lesson 2026-09-29 frozen mirror sync).
- O2 Delete frozen bundles too. Breaks every built network's re-render.

K8 Already-built networks.
- O1 (pick) Stay on their pinned renderer until the operator names a network for redesign; redesign runs the new phase on it.
- O2 Force upgrade every network on the next framework update. Paid sessions for every site without being asked.

K9 Variety acceptance.
- O1 (pick) Extend the network comparison unit (`variety-gate` D15) to screenshots of every page kind, desktop and phone, chrome open and closed, plus logo and favicon side by side; named pairs get one repair per revision (D24). Re-review includes unchanged sites and leaves every site's review fresh (P9, #404 class).
- O2 Add structural similarity metrics. A metric can be passed while pages still look alike (P1).

K10 Content shape the designs depend on.
- topic_hub needs child entries with title, summary, image and date as bindings, or a design cannot make more than a link list (#408).
- Contact needs a working method (#409, P3). A form needs a provider and keys (a need), mailto needs a mailbox per site. Operator question.
- Fixed writer outlines (#398, #408, #409 headings) still give every site the same section sequence; the design can vary layout but not the outline. That is the copy chart's work, but the template binding grammar should not assume a fixed outline.

K11 Fonts and speed (#396, #410). Preload every face the design marks as above the fold, or all faces up to a small cap; `font-display` and metric-matched fallbacks per design. The Lighthouse floor stays.

## Practitioner questions

- How do you stop a generator converging when every site gets the same prompt? (Model knowledge: "Artificial Hivemind", Jiang et al., NeurIPS 2025, on homogeneity of open-ended LM outputs. No search run yet; to verify.)
- What does a design system per site need to stay consistent across kinds: tokens, a type scale and a component vocabulary per site.
- How do you prove "looks good" at 10 sites without paying for every check: one judged screenshot review plus mechanical floors (contrast, Lighthouse, impeccable hard fails).

## Pitfalls over the lifetime

- P1 variety in name only — removed by K2 O1, K3 O1, K5 O1, K9 O1 judging pixels.
- P2 two rulebooks — removed by K6 O1, same functions at save and build.
- P3 removal leaving a dead end — contact method question (K10); profile removal must leave every page kind renderable.
- P4 keeping a bad rule — K11 replaces the one-preload rule.
- P5 hidden failures — delete `closeDesignPhase` fallback and `fileBytes` catch-all.
- P6 fixed outlines — design gets per-kind layout ideas; copy outlines go to the copy chart.
- P7 first-free picks — gone with the catalogs.
- P8 generated but unused — logo bound in the header; every generated asset rendered or not made.
- P9 partial recheck — re-review keeps every site fresh.
- Lesson 2026-09-29 last-leaf integration: run one thin real pipeline early, share one function between writer and checker, build fixtures from real output.
- Lesson 2026-09-29 frozen mirrors: a new renderer version must not change shared data the frozen bundles read.
- Long design sessions may time out or truncate; per-kind repair keeps a failure cheap.

## Already-built networks

Covered by K8 O1.

## Cost and speed

One design session per site plus one network plan, at most one repair per revision. The 2026-10-23 estimate for a homepage-only design was about $3-10 for two sites; a whole-site kit is larger, so a measured run is needed before giving a figure. Sessions run in parallel up to the existing cap of 5.

## Suggested split

1. design-seams: fix #410, #411, #413, #414, #396 and P5 on the current path — independent, can land first.
2. whole-site-renderer: new renderer version rendering model-written chrome, per-kind templates, logo, favicon and hub child bindings; profiles, slots, catalogs removed from source. Blocked by 1 only where it touches the same checker functions.
3. whole-site-design-skill: network plan and site unit write the whole kit; save check runs the renderer (K6). Blocked by 2.
4. variety-review: comparison unit over every kind. Blocked by 2.
5. live run: one paid two-site or small network run end to end. Blocked by 3 and 4.

## Operator questions

- What "your own specific front end design skill" names (K4).
- Contact method for contact pages (K10).
- Built networks: stay pinned until named (K8)?
- Paid run size for the proof.
