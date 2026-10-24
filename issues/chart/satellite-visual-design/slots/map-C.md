# Territory map C: satellite-visual-design

Main 042d4644d, renderer 1.9.1 (modules.json). #344 was filed against 1.8.7. Written blind.

## 1. Causes at main: which #344 claims hold

C1. No design step. HOLDS. Blueprint phases run arch/write/render/audit/review/manual only, no design-* skill (`.claude/workspaces/seo/blueprints/satellite-network-v2.md:13-71`). The only design-system contact is a library call inside the renderer: `generateSatelliteTokens(persona)` writes each site's `05-design-system/tokens.yaml` during build (`.claude/skills/dev-render-satellite/scripts/site-dist.ts:700-704`). Design = deterministic function of persona seed.

C2. Only color varies. HOLDS. Token generator emits `typography.font_family` as empty strings (`design-create-design-system/scripts/generate-satellite-tokens.ts:303-305`). The renderer parses only `semantic.colors` (`scripts/tokens-css.ts:61-75`) and hardcodes `font-family: system-ui, sans-serif` for every site (`templates/styles.ts:64`). One fixed 168-line stylesheet generator serves all sites. No radius, spacing, density, or type token exists.

C3. Thin module spread. PARTLY STALE. Pool grew since #344: 4/4/2/4/4 per slot (modules.json), and a network pre-pass guarantees no two sites share a hero×columns pair or a header_nav×footer pair (`scripts/variant-assignment.ts:236-247,314-319`); chrome-plan also quotas header behaviour and menu kind (`arch-plan-satellite-network/scripts/chrome-plan.ts:1-12`). But pairs are the only guarantee: two sites may share 3 of 5 slots plus identical CSS and pass. Spread spreads module ids, not look.

C4. Raw phone menu, no close. HOLDS in finish, improved in mechanics. `siteMenu()` is still a bare `<details>` whose summary is the chrome `menu_label` text, with one Escape-key script and no close element (`scripts/render-page.ts:198-218`). CSS now positions the open panel (drawer/overlay/sheet under 70rem, `templates/styles.ts:124-130`), but the summary gets only `list-style:none; cursor:pointer` and marker removal (styles.ts:106-107): no padding, border, background, or tap-target size. The fixed panel can cover the summary, so on touch the only close path may be hidden under the panel.

C5. Phone header breakage. WEAKENED, not closed. styles.ts:75-95 carries many wrap/shrink/ellipsis fixes added after 1.8.7, and default captures at 360/390 fail on `overflow_x_px > 0`. But the `header` state capture (`header_fit`: rows, overflow) still runs only at 1024/1440 (`test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` Step 2). A squeezed, wrapped, overlapping-but-not-overflowing phone header still passes.

C6. Primitive logos. HOLDS. Logo = seed pick from 8 families × 4 compositions × 2 temperaments delegating to shared primitives (`design-bootstrap-image-slots/scripts/generate-logo.mjs:8-15`, `.claude/shared/logo-templates/*.mjs` are 9 lines each), run inside the renderer pipeline (site-dist.ts bootstrap, svg_only). Rendered at fixed 2rem height (styles.ts:94). Nothing anywhere judges logo legibility or finish.

C7. Favicon unrelated to logo. TRUE BY LOCK, not a bug. Favicon is an independent letter-mark catalog assignment, recorded per site forever (`scripts/favicon-assign.ts:1-13`), per satellite-favicon CHART destination "separate from its logo" and catalog fork Q5 "5a untied". It does share the site's initial letter and token-derived recipe. Changing this means reopening that chart's lock (see F4).

C8. Review cannot fail plain or alike. HOLDS. Rendered review P1 impeccable rules fail only on unwaived `hard-fail`; `density-capped` and `advisory` are notes (rendered-satellite-review.md Step 2). P2 `main`/`chrome` fail only when a pair shares both slots of a pair, and the rubric states styling overlap on its own never fails (Step 3). Since variant-assignment already guarantees pair spread, P2 mostly re-checks that the spread ran. Network audit pairwise metrics are content shingles, DOM digest Jaccard, slug Jaccard, and design-system slug = tokens hash equality, so any palette difference passes (`test-audit-satellite-network/scripts/audit-core.ts:1949-1956,632`). Near-similarity is advisory only and never changes pass/fail (`scripts/network-near-similarity.ts:3-8`).

C9. Text-image-text pages. HOLDS. Body render is markdown blocks in authored order with inline/hero/section-background photo placements; the only body-shape levers are the columns module and cards wrapping (`scripts/render-page.ts:342-426`). No section rhythm, alternating surfaces (beyond photo sections), or per-site composition of body content exists in the renderer.

C10. Design chain cannot be "just wired in". `design-create-design-system` already serves satellites as the token library above. `design-create-mockup` emits Tailwind HTML prototypes for client choice and `design-create-components` emits Astro-mapped comp-* libraries; neither output shape is consumable by the deterministic static renderer without a new contract. `design-pick-from-pool` (closed #38/#34) does not exist at main.

## 2. Material forks

F1. Where does per-site visual difference come from?
- O1 Richer deterministic renderer: more token axes and deeper module CSS, seeded per site, shipped as a new frozen version.
- O2 Authored theme archetypes: a small pool of finished designs (human or model made once, reviewed once), assigned deterministically like today's slots.
- O3 Per-site model design step in the blueprint producing a design spec the renderer consumes.
- Pick: O1+O2 combined (axes in code, archetype values as data). O3 breaks determinism, freeze byte-stability, and Q16 rebuilds, and adds per-network model cost forever. O1 alone tends to parametric sameness (same CSS, different numbers). Review-only (no capability change) fails sites the renderer cannot make different; capability before enforcement.

F2. Typography: how do sites stop sharing system-ui?
- O1 Self-hosted font pool: 3-4 OFL families as woff2 in the frozen closure, heading/body pairs assigned per site. Breaks/invites: closure and dist weight, font loading shift, licensing records. Precedent exists: favicon draw bundles LiberationSans with license and recorded sha (`.claude/shared/favicon-marks/draw.ts:12,67-69`). Capture already measures `fonts_rendered`, currently vacuous.
- O2 Varied system stacks (serif/sans/mono per site). Zero weight, but rendering differs per visitor OS while review compares screenshots from one OS; weak difference.
- Pick: O1, small pool, `font-display: swap` with size-adjusted fallbacks or optional to protect LCP/CLS. Type is the single biggest look difference per byte.

F3. Phone header and menu: separate functional leaf before any visual work?
- O1 Own leaf, first: close control inside the panel, summary styled as a real button-sized target, `header_fit` capture at 360/390, menu-open measurement gains close-visible/close-works.
- O2 Fold into the visual renderer leaf.
- Pick: O1. It needs no aesthetic decision, is checkable by measurement, and is what makes the held network shippable. Cost: one extra renderer freeze (see F7).

F4. Reopen the satellite-favicon lock ("separate from its logo", catalog Q5 5a untied)?
- O1 Keep lock; reduce perceived mismatch only: favicon already uses site letter + token recipe; optionally align its shape family with the logo composition family while keeping a distinct recorded mark and the 24-per-letter catalog.
- O2 Reopen: derive favicon from the logo monogram. Breaks: recorded-mark permanence (live sites keep marks, favicon fork Q2 2a), uniqueness catalog math, satellite-favicon-pin record rules; every live site migrates or fails on next update (migration fork Q3 pattern).
- Pick: O1. A favicon must read at 16px and a logo at 2rem; one mark rarely does both, which is what the lock encodes. Operator must explicitly choose O2 with migration cost named.

F5. What may the review fail for "plain" or "alike" once capability exists?
- O1 Measured gates only: extended state captures (F3), spread over the new look axes (font pair, archetype) checked like today's slot pairs.
- O2 Reviewer judgment fail: side-by-side captures, fail only with named peer + capture evidence, repair = existing `assignment` finding (reassign archetype/slots). Risk: verdict variance between sessions; needs the repair path named or the gate deadlocks.
- O3 Calibrated similarity metric blocking (see F6).
- Pick: O1 plus narrow O2. DOM-tag similarity measures structure, not look, so a metric alone cannot catch "look alike". O2 evidence rule (no named capture pair, no fail) matches the existing P2 discipline.

F6. Reopen satellite-network-simplify Q11 ("11a": near-similarity advisory until operator-labelled pairs calibrate it, quality-proof.md:27)?
- O1 Not yet: calibrate on the richer renderer's fixture output, not on today's plain output that this chart replaces. No labelled-pairs file exists in the audit skill today; `calibrate-similarity.ts` waits for one.
- O2 Block now on an uncalibrated threshold.
- Pick: O1. O2 would fail or pass networks on a number nobody has validated, and re-labelling after the renderer change doubles the operator's 20-30 pair labelling work.

F7. Renderer version sequencing against satellite-page-structure (open, forks taken, also freezes a renderer version) and Q16 pinning (process-shape.md:46: rebuild with recorded version unless operator upgrades)?
- O1 Sequential minors in order: page-structure, then F3 functional, then visual. Each freeze re-records fixture expectations (`scripts/freeze-renderer.ts:9-12`).
- O2 One combined minor carrying everything.
- Pick: O1. Fixture diffs stay readable per change and one bad axis does not block the rest. Consumer cost is low because Q16 sites upgrade only when the operator chooses anyway. Parallel edits to render-page.ts/styles.ts across leaves will collide; this is a file-ordering dependency, not a logic one.

F8. How deep does "finished" go in this chart?
- O1 Token axes only (type, spacing scale, radius, border weight, surface rhythm) over existing modules.
- O2 Axes plus new/deeper modules (hero compositions, section treatments, footer depth) and richer logo compositions.
- Pick: O1 first, O2 only where a token change cannot create a visible difference (hero, section rhythm). Logo depth is its own leaf (L4): expand shared primitives/compositions deterministically; model-drawn SVG breaks freeze byte-stability.

## 3. Practitioner questions

Q1. What is the smallest set of axes a viewer actually uses to tell two local-service sites apart at a glance: typeface, color temperature, hero composition, density? Spread should cover exactly those, not slot count.
Q2. Tap targets and menu behaviour on touch: summary target at least 44px, visible close inside the panel, focus return on close, panel not covering its own toggle. Current Escape-only close assumes a keyboard.
Q3. Font loading on static SEO pages: subset woff2, preload only the heading face, CLS budget; who re-checks LCP after fonts land (astro-hero-lcp is a sibling concern)?
Q4. Logo at 2rem and favicon at 16px are different design problems; what minimum legibility test (rendered at final size in fixtures) replaces taste?
Q5. Review ergonomics: per-site review units judging peers one PNG at a time is a weak way to spot sameness. Does the reviewer get a side-by-side contact sheet per page kind?
Q6. Dark scheme (`theme_mode: both`) doubles every new axis's QA surface; is `both` common enough in satellites to pay that, or should new axes launch light-only?

Outside sources: none fetched; this session has no web search tool. The one external body of practice already adopted in-repo is the impeccable contract (pbakaus/impeccable, pinned commit in `.claude/skills/_shared/libraries/impeccable-design-contract/bibliography.md`, read 2026-10-21); its hard-fail rules are the review's only current aesthetic teeth (C8). Any stronger outside standard for template-network distinctness was not searched and should not be assumed.

## 4. Pitfalls over the work's lifetime

P1. Freeze churn masking regressions: every leaf re-records fixture expectations. Removed by per-leaf readable fixture diffs (F7 O1) and never re-recording two axes in one freeze.
P2. Spread gaming itself: assignment guarantees ids differ while screenshots converge. Removed by spreading look axes (font pair, archetype) and F5 O2 evidence-based fails, not more slot ids.
P3. Aesthetic fails with no repair: reviewer fails "plain", nothing deterministic to change, gate loops. Removed by capability-first ordering and mapping every aesthetic fail to the existing `assignment` repair (change archetype/slots/fonts, rebuild, recapture).
P4. Pinned old sites stay plain (Q16) while new sites improve; a mixed network looks more distinct but old sites never get the fix silently. Removed only by operator-chosen upgrades; state this in the upgrade path, do not auto-restyle.
P5. Archetype/font pool exhaustion as networks grow, same failure class as the favicon catalog. Removed by sizing pools above max network size and halting loudly (existing variant-pool exhaustion pattern, variant-assignment.ts:255-263).
P6. Token schema growth ripples: tokens.yaml is consumed by renderer, contrast audit, and the satellite-tokens schema. New axes must ride one schema change with the audit taught to ignore or check them deliberately, not drift per consumer.
P7. Font assets bloat dist and slow first paint on pages whose whole job is ranking. Removed by subsetting, one preloaded face max, and an LCP check in the font leaf's fixtures.

## 5. External operations and supplies

- O1/O2 renderer work (F1): no paid calls, no keys. One-time downloads of OFL font files with license + sha recorded like the favicon font. Archetype authoring is one-time model or human time, reviewed once.
- O3 per-site design step (F1, not picked): one model launch per site per network build and per renderer upgrade, at the design skills' opus pin, non-deterministic output. Recurring cost, no keys.
- F5 O2 review judgment: existing rendered-review model sessions; contact-sheet captures add tokens per network. No new keys.
- F6 calibration: operator time to label ~20-30 site pairs (already recorded as the human prerequisite in quality-proof Q11). No paid call.
- No option needs domain purchases, deploys, or external APIs. Nothing here should touch the held network until the operator upgrades its renderer.

## 6. Proposed leaves (independently checkable outcomes)

L1. Phone chrome functional (F3): close control in panel, button-sized styled summary, `header_fit` at 360/390, menu-open measurement covers close. Check: state captures fail today's output and pass the new frozen renderer. Dep: freeze order after satellite-page-structure only.
L2. Token axes + type pool (F2, F8 O1): tokens schema gains typography/spacing/radius, generator assigns per site, styles consume them, fonts ship in closure. Check: two fixture sites differ in computed font-family/spacing with zero contrast regressions. Dep: freeze order after L1.
L3. Archetypes + look-axis spread (F1, F8 O2): archetype data pool, assignment spread covers font pair + archetype, hero/section-rhythm depth. Check: fixture network contact sheet shows no two sites sharing the full look tuple; pool exhaustion halts. Dep: L2.
L4. Logo depth: richer deterministic compositions/primitives, legibility fixtures at 2rem. Check: fixture logos render legibly at final size across families. Dep: none except freeze order (logo-templates version is bundled).
L5. Favicon-logo alignment (only if F4 O1 alignment or O2 reopen is chosen): shape family follows logo composition, catalog and record rules unchanged under O1. Check: favicon audit and pin rules still pass; live recorded marks untouched. Dep: F4 decision; L4 if tied to new compositions.
L6. Review capability (F5): contact-sheet captures, named-evidence aesthetic fail in the rubric, repair mapping to `assignment`. Check: a deliberately duplicated-look fixture pair fails P2 with named captures; a spread fixture passes. Dep: L3 (capability before enforcement).
L7. Similarity calibration (F6): operator labels pairs from L3 fixture output, `calibrate-similarity.ts` report with error rates, then a separate blocking decision. Check: calibration report exists with false positive/negative rates. Dep: L3 output, operator labelling time.

Most important: L1 ships the functional fix first, and no enforcement leaf (L6, L7) lands before the renderer can actually produce different-looking sites (L2, L3).
