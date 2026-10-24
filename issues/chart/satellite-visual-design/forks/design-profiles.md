# Design profiles

## Question

Q1. Where does each satellite site's visual design come from?
- 1a A pool of complete design profiles held by the static renderer as data (font pair, type scale, spacing, radius, border and shadow style, surface rhythm, section, card and hero treatment), one recorded per site, spread across the network, frozen with the renderer.
- 1b A per-site model design step in the blueprint whose spec the renderer consumes.
- 1c Review-only: no new capability, the review fails plain sites.

Q2. Where do the fonts come from?
- 2a A small pool of OFL woff2 files bundled in the frozen renderer closure, with license and sha recorded, subset, `font-display: swap`, one preloaded face.
- 2b Per-profile system font stacks (serif, sans, mono), no files.

Q3. How are profiles spread across one network?
- 3a Every site in a network gets a different profile; the pool is sized above the largest network (variant pools cover 16 sites) and assignment halts loudly on exhaustion like `VARIANT_SPREAD_EXHAUSTED`.
- 3b Profiles may repeat, but never on a pair of sites that also share hero×columns or header_nav×footer.

### Carries

- simplify Q16 (`issues/chart/satellite-network-simplify/forks/process-shape.md`): sites rebuild with their recorded renderer version unless the operator upgrades. New design reaches fresh builds and explicit upgrades only (A,B,C).
- Variant spread (closed `issues/closed/variant-spread`): pre-pass spreads hero×columns and header_nav×footer pairs, 16-pair pools.
- Related forks: [review-teeth](review-teeth.md), [logo-favicon](logo-favicon.md), [phone-chrome](phone-chrome.md).
- Map: [slots/map-merged.md](../slots/map-merged.md).

## Findings

Notes: [merged](../slots/design-profiles-merged.md), [B](../slots/design-profiles-B.md), [C](../slots/design-profiles-C.md), rebuttals [B](../slots/design-profiles-rebuttal-B.md), [C](../slots/design-profiles-rebuttal-C.md); A's position in [map-A](../slots/map-A.md).

- better-than-training, `templates/styles.ts:64` system-ui for all sites; `scripts/tokens-css.ts` parses colours only; `design-create-design-system/scripts/generate-satellite-tokens.ts:303-305` empty font families; `site-dist.ts:699-715` regenerates tokens each build (A,B,C), read 2026-10-21. Changed: an upstream design step alone cannot reach pages.
- better-than-training, `freeze-renderer.ts` closure and refusal to overwrite; 25 frozen versions 17-18M, about 720K each; 1.9.1 closure holds no fonts; favicon font read from `.claude/shared/favicon-marks/fonts/` by current code, sha-checked (A,C). Changed: fonts go inside each closure (B,C rebuttal; A agrees), git stores identical blobs once.
- better-than-training, web.dev Optimize web fonts; OFL Webfonts and Reserved Font Names (B, read 2026-10-21): local subset woff2, deliberate preload, keep licence terms when subsetting.
- better-than-training, `satellite-network-config.schema.json` `package.size` 5/10/15; `test/package-pool-size.test.ts`; `variant-assignment.ts` `assignNetworkPairs` rotation and `VARIANT_SPREAD_EXHAUSTED`, holder occupancy (B,C). Changed: pool at least 16, reuse the spreader and pool-size guard.
- `VariantAssignment` names exactly five slots; profile repair needs writer, parser, reviewer and repair consumer updated together (B).
- Rebuttal B: 1b is not inherently nondeterministic if recorded; rejected for recurring cost and new contract. Weight budget is the faces actually used, two as a start, not a universal rule.
- Rebuttal C: palette as profile hue band; operator accepts each profile.

## Taken

A's pick (autopilot, 2026-10-21): `1a 2a 3a 4a 5a`.

- Q1 1a: complete design profiles as renderer data (font pair, type scale, spacing, radius, border and shadow style, surface rhythm, section, card and hero treatment), one recorded per site, frozen with the renderer. Reason: deterministic rebuild, freeze and Q16 hold with no per-site cost. Rejected 1b (recurring model runs and a new spec contract), 1c (fail with no repair).
- Q2 2a: OFL woff2 inside each frozen renderer closure, licence and sha recorded, subset checked against real names and content, `font-display: swap`, one preloaded above-the-fold face, regular and bold to start, only faces a profile uses. Rejected 2b (look varies by visitor OS, captures prove nothing).
- Q3 3a: a different profile per site in a network; pool of at least 16; rotation by network seed; recorded holders including offline sites reserve first; profiles append-only per renderer line; an unknown recorded profile on upgrade halts; exhaustion halts loudly; `package-pool-size.test.ts` covers the profile pool. Rejected 3b (vacuous under the pair pre-pass).
- Q4 4a: persona seed keeps picking colours with today's contrast solver; profiles use the existing semantic colour roles. Rejected 4b (new colour rules and contrast proofs per profile).
- Q5 5a: per-profile captures at 360 and 1440 and a network contact sheet in the leaf report, checked in code review; operator acceptance stays at the existing network human gate. Rejected 5b (a mid-leaf human step).
- Binding: each profile declares its supported theme modes; an unsupported pairing halts. A done-criterion renders every profile and checks computed font, spacing and radius equal the profile.
- Standing dissent: B (1b recordable; named visual reviewer for 5), C (4b hue band; operator per-profile acceptance).
