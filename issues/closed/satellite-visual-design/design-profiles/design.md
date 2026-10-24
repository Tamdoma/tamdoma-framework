# Design: design-profiles

## Binding decisions, verbatim

### Design profiles ([fork](../../../chart/satellite-visual-design/forks/design-profiles.md))

A's pick (autopilot, 2026-10-21): `1a 2a 3a 4a 5a`.

- Q1 1a: complete design profiles as renderer data (font pair, type scale, spacing, radius, border and shadow style, surface rhythm, section, card and hero treatment), one recorded per site, frozen with the renderer. Reason: deterministic rebuild, freeze and Q16 hold with no per-site cost. Rejected 1b (recurring model runs and a new spec contract), 1c (fail with no repair).
- Q2 2a: OFL woff2 inside each frozen renderer closure, licence and sha recorded, subset checked against real names and content, `font-display: swap`, one preloaded above-the-fold face, regular and bold to start, only faces a profile uses. Rejected 2b (look varies by visitor OS, captures prove nothing).
- Q3 3a: a different profile per site in a network; pool of at least 16; rotation by network seed; recorded holders including offline sites reserve first; profiles append-only per renderer line; an unknown recorded profile on upgrade halts; exhaustion halts loudly; `package-pool-size.test.ts` covers the profile pool. Rejected 3b (vacuous under the pair pre-pass).
- Q4 4a: persona seed keeps picking colours with today's contrast solver; profiles use the existing semantic colour roles. Rejected 4b (new colour rules and contrast proofs per profile).
- Q5 5a: per-profile captures at 360 and 1440 and a network contact sheet in the leaf report, checked in code review; operator acceptance stays at the existing network human gate. Rejected 5b (a mid-leaf human step).
- Binding: each profile declares its supported theme modes; an unsupported pairing halts. A done-criterion renders every profile and checks computed font, spacing and radius equal the profile.
- Standing dissent: B (1b recordable; named visual reviewer for 5), C (4b hue band; operator per-profile acceptance).

### Review teeth ([fork](../../../chart/satellite-visual-design/forks/review-teeth.md))

A's pick (autopilot, 2026-10-21): `1b` in C's shape. A changed from its map pick 1a after C's rebuttal.

- Layer 1, pool time (design-profiles leaf): pairwise checks over the profile pool and the contact sheet. No unique-heading-family invariant.
- Layer 2, network review, measured: new computed-style fields (heading and body family, spacing and radius) compared by exact value with the site's recorded profile. A mismatch is a renderer defect and halts like `module_defect`.
- Layer 3, network review, judged: the reviewer may fail a pair of sites it names, with page, region and both capture paths. The finding is an `assignment` finding carrying `profile`. The occupancy-aware spreader picks the replacement profile. The reviewer only fails. `apply-review-repair.ts` and the review records gain `profile`.
- Bound: one judgment repair round per site per review cycle, then the operator decides at the human gate.
- No standalone per-site plainness verdict. Single-site finish fails only on concrete named defects through existing routes. Plainness is handled at pool acceptance.
- Rejected 1a: pool checks cannot see per-site rendering. Rejected 1c: simplify Q11 unmet, no labelled pairs, `network-near-similarity.ts` scores DOM structure, not look.
- Standing dissent: B wants a per-site quality verdict for an unfinished site with no similar peer.

This leaf owns review-teeth layer 1: pool checks and the contact sheet, with no unique-heading-family invariant. The pool check is mechanical: it refuses a profile equal to another on every visual axis.

Exclusions: review-teeth layers 2 and 3, the bound, the profile repair route and the chart spine (including its profile assignment and render stage, which calls this leaf's exported functions real) belong to `review-profile-teeth`, which consumes this leaf's recorded profile, profile values and spreader (A). Phone chrome belongs to `phone-chrome-fit` (prerequisite); this leaf keeps its header fit and re-measures pinned offsets for each profile (B). The header mark belongs to `header-mark`.

### Off route (chart)

- Restyling sites on older pinned renderers: simplify Q16 keeps recorded versions; the held sbb-scarsdale network gets the change only through an operator renderer upgrade.
- Calibrating or blocking on near-similarity: simplify Q11 needs operator-labelled pairs first.
- Wiring design-create-mockup or design-create-components into the blueprint.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf: criteria 1 and 7 are browser behaviour (computed styles, loaded fonts, header fit), proven with the existing `@playwright/test` runner on the renderer fixture site, headless Chromium, trace on; `page-measure.mjs` is blepsis-driven and is not the Playwright trace mechanism (B,C). Assignment, exhaustion, unknown-profile and theme-mode halts are proven at the assignment function boundary with the real pool (must pass at the largest package size) and a too-small pool (must halt), per the group-size line; `package-pool-size.test.ts` reads the pool instead of a hand-copied list. Font licence, sha and subset are checked from the frozen files. No model call and no grant.

## Leaf architecture

Owned surfaces:

- Profile pool data inside `dev-render-satellite` (next to `modules.json`, frozen into `renderers/<v>/`), each profile with its theme modes. Shape chosen by the plan.
- Font files and licence records inside the frozen closure, from `@fontsource/*` devDependencies pinned in `package.json` (read-only proof: `npm view @fontsource/source-serif-4` returned 5.3.1, OFL-1.1, 2026-10-21). Families chosen by the plan.
- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts`: the site record (`07-build/variant-assignment.json`, `VariantAssignment`) gains the profile; `ensureNetworkAssignments` and `assignNetworkPairs` gain the profile spread with holders first; a halt code for profile exhaustion beside `VARIANT_SPREAD_EXHAUSTED`. The schema version change follows `test:schema-version-bumps`.
- An exported occupancy-aware spreader that picks a free profile for one site given the network's holders; `review-profile-teeth` calls it for repair.
- `.claude/skills/dev-render-satellite/scripts/tokens-css.ts` and `templates/styles.ts`: font faces, preload, type scale, spacing, radius, border and shadow, surface rhythm, section, card and hero treatment from the profile.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts`: copies only the profile's font files into dist.
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` head assembly and `templates/context.ts`: the assets record gains the profile's font files and the one preloaded face (C).
- `.claude/skills/dev-render-satellite/test/package-pool-size.test.ts`: covers the profile pool.
- Renderer freeze; parallel renderer leaves refreeze at rebase (commit f4c0e6ac5).

Changed state and its consumers:

- `VariantAssignment` gains a field: consumers `parseVariantAssignment`, `resolveVariantAssignment`, `apply-review-repair.ts` `mergeRepairSlots` and `satellite-review-records.ts`. Open for the plan: whether the profile sits inside `slots` or beside it, and how parsers treat records written before this leaf (old pinned renderers keep their own frozen parser).
- Token generation `generateSatelliteTokens` (`design-create-design-system/scripts/generate-satellite-tokens.ts`) emits empty font families today; open for the plan: whether profile fonts flow through tokens or straight from the profile into CSS.
- Theme modes: open for the plan: assignment picks only profiles that support the site's theme mode, and a recorded unsupported pairing halts.
- `tokensToStylesheet` callers outside the pipeline: `scripts/check-colour-allowlist.ts` and the geometry and viewport tests. Open for the plan, with the tokens-versus-profile flow (C).
- Network audit `design-system slug` (tokens hash) and `network-near-similarity.ts` stay unchanged.

Exclusions: no review, rubric or verify change; no repair route.
