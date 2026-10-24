# Fork notes C: design-profiles

Blind, main 042d4644d, 2026-10-21. Evidence tiers: T1 code or schema read directly at main; T2 chart records (merged map, carries, sibling forks); T3 outside practice not fetched by me this session.

## Q1. Design source

Pick: 1a, profiles as renderer data, recorded per site, frozen with the renderer.
- Reason: it is the only option compatible with the renderer's existing contracts at once: deterministic rebuild from recorded inputs, frozen byte-stable versions, Q16 rebuild-with-recorded-version. A profile is one more recorded assignment beside variant-assignment and chrome-plan, and the assignment machinery already exists.
- Cost: someone authors a pool of finished profiles as data and proves each one. Tokens schema grows (type, spacing, radius, shadow, rhythm), and every consumer of tokens.yaml (renderer, contrast audit, satellite-tokens schema) must move together. QA is combinatorial: profiles × slot combos × theme modes cannot all be fixture-rendered, so each profile needs invariants (existing contrast stamps cover colour only) plus one representative fixture.

Rejected:
- 1b per-site model design step: output is non-deterministic, so a pinned rebuild cannot reproduce a site from its records unless the spec is recorded forever and versioned like a profile, at which point it is 1a with a model as unreviewed author. Adds a model launch per site per build and per upgrade, forever. Also needs a new producer and consumer contract: the existing design skills emit Tailwind prototypes and Astro maps the static renderer does not read (T2, merged map).
- 1c review-only: fails sites the renderer has no way to make different today (one hardcoded font, colours-only tokens, T1 below). A fail with no repair route strands the network at the gate. Capability before enforcement.

Evidence:
- T1 `templates/styles.ts:64` fixes `system-ui` for all sites; `scripts/tokens-css.ts` parses colours only; `generate-satellite-tokens.ts:303-305` emits empty font families. Read 2026-10-21.
- T1 Profiles fit the freeze mechanism: `scripts/freeze-renderer.ts` bundles source plus an asset list into `renderers/<version>/` with a closure manifest and refuses to overwrite a complete freeze. Profile data and fonts ride that list. Read 2026-10-21.
- T1 Recorded-assignment precedent: `scripts/variant-assignment.ts` resolves, records, and protects per-site assignments across rebuilds and upgrades, including occupancy of offline sites. Read 2026-10-21.
- T2 simplify Q16 (carries): recorded-version rebuilds; new design reaches only fresh builds and explicit upgrades. Any design source that cannot be frozen breaks this.

Pitfalls:
- Profile recorded but missing or renamed in a later renderer version: upgrade has no legal render. Removed by an explicit rule before the leaf: unknown recorded profile on upgrade halts for operator mapping, never silently maps to a default.
- Profile data written but never reaching CSS (the empty-font-family failure mode, present today). Removed by a producer-to-computed-style fixture per profile: rendered page computed font, spacing, and radius equal the profile values.
- Fifteen profiles where the last five are filler. Removed by per-profile acceptance fixtures at final rendering (desktop and phone captures), reviewed once when the profile enters the pool, not per network.
- `theme_mode: both` doubles per-profile QA. Removed by deciding per profile which modes it supports and halting on an unsupported pairing, instead of implying all profiles work in both.

Unasked:
- Palette source: today colour derives from the persona seed. Does a profile replace persona-derived colour, or does the profile fix type, spacing, and treatment while the seed still picks the palette inside the profile's colour rules? The fork lists profile contents without saying where colour comes from, and the two readings give very different authoring and distinctness results.
- Who authors and reviews the pool, and what retires a profile that reviews badly in production without restyling sites that recorded it?

## Q2. Fonts

Pick: 2a, small OFL woff2 pool in the frozen closure, subset, swap, one preloaded face.
- Reason: typeface is the largest visible difference per byte, and only bundled files render identically for visitors and for the review's captures. The repo already runs this exact pattern for the favicon font: committed file, license, recorded sha (`.claude/shared/favicon-marks/draw.ts`, T1). Capture already measures `fonts_rendered`, today vacuously true with no webfonts.
- Cost: font bytes enter every frozen renderer version from now on (25 versions already stored) and every site dist. Loading shift and first-paint cost must be budgeted per profile: subset files, preload the heading face only, `font-display: swap` accepted as a visible swap on first paint.

Rejected:
- 2b system stacks: renders differently per visitor OS while review captures run on one OS, so the review would pass a look many visitors never see. Serif versus sans stack difference is also much weaker than real families, and some stacks fall back to the same default sans on common platforms, quietly collapsing two profiles into one look.

Evidence:
- T1 `favicon-marks/draw.ts:12,67-69`: bundled OFL font with license file and recipe-recorded sha, explicitly so output cannot depend on host fonts. Read 2026-10-21.
- T1 `templates/styles.ts:1-3`: stylesheet is already an external hashed asset; fonts follow the same hashed-asset path as the logo (`site-dist.ts` copyHashedAsset). Read 2026-10-21.
- T2 rendered review P1 already fails on `fonts_rendered` stuck non-loaded (merged map; rubric Step 2), so a broken font file cannot pass silently.

Pitfalls:
- Font bytes slow first paint on pages whose job is ranking. Removed by subsetting to the characters satellites use, one preloaded face per page, and an LCP or first-paint fixture check in the same leaf that adds fonts.
- A profile referencing a font file missing from an older frozen closure on pinned rebuild. Removed by fonts living inside the closure, never beside it, so a pinned version carries its own files.
- Licence or subset provenance lost when a font is replaced. Removed by recording license and sha per font file in the closure manifest, as the favicon font already does.

Unasked:
- Which weights ship? A heading bold plus body regular is two files per family; italics and semibold multiply bytes. The fork does not set a per-profile file budget.

## Q3. Spread

Pick: 3a, every site in a network gets a different profile, pool sized above the largest network, loud halt on exhaustion.
- Reason: 3b as written is vacuous. The variant pre-pass already guarantees no pair shares hero×columns or header_nav×footer, so "profile may repeat except on such a pair" permits the same profile on every site in the network. A distinctness rule that cannot trigger is worse than none, because the review-teeth fork builds on it. 3a makes profile a real spread dimension with the same exhaustion discipline as the existing pools.
- Cost: pool size is set by the config schema, not taste: `package.size` enum is 5, 10, 15 (T1), so 3a needs at least 15 finished profiles before the largest package can build. That is the real authoring bill for this fork, and it lands before any network benefits. The existing guard pattern (`package-pool-size.test.ts`, T1) must be extended to the profile pool so schema and pool cannot drift.

Rejected:
- 3b as written, for the vacuity above. A repaired 3b (profile paired against one named slot as a pair dimension) would be a different question; I would still prefer 3a because profile is the strongest look signal and pairing it halves its spread value.

Evidence:
- T1 `satellite-network-config.schema.json`: `package.size` enum [5, 10, 15]. Read 2026-10-21.
- T1 `test/package-pool-size.test.ts` guards that the largest package fits the contact, identity, and variant pair pools; the profile pool belongs in the same test. Read 2026-10-21.
- T1 `scripts/variant-assignment.ts` `assignNetworkPairs` halts loudly when a pool cannot cover the sites, and the occupancy pass protects recorded holders including offline sites. Profile assignment should reuse this, not invent a second spreader. Read 2026-10-21.
- T2 carries: closed variant-spread ships 16-pair pools against the same package sizes.

Pitfalls:
- Recorded profiles on offline or archived sites: do they hold their profile against newcomers? Removed by following the variant occupancy rule exactly (recorded holders reserve first), stated in the leaf, not re-decided.
- Pool grows by adding profiles, old networks never see them, fine under Q16; but a pool shrink or rename breaks upgrades (see Q1 pitfall). Profiles are append-only per renderer line.
- 15 profiles spread across a 5-site network still repeat across networks of the same client over time. Out of scope here: distinctness is judged per network in the review. Named so nobody expects global uniqueness from 3a.

Unasked:
- Deterministic pick order: variant pairs rotate by network seed. Does profile assignment rotate too, or does every network's site-1 get profile-1? Unrotated assignment makes first sites across networks look alike even under 3a.
