# Component-build split: slot C

2026-10-04, HEAD 89714d0ae. Independent view. Sizes are characters. Route sizes for routes that do not exist yet are estimates: file sizes plus 9,700 for the fixed part (calibrated on five existing routes, error under 1%).

Phase names used below (local-business-website.md:126-180):
- P1 development-data-extraction-prep
- P2 development-data-extraction (batch)
- P3 development-component-build
- P4 development-data-extraction-finalize
- P6 development-page-assembly-prep
- P7 development-page-assembly (batch)
- P8 development-page-assembly-finalize

## Evidence from real runs

Eight component-build handoffs and five run logs under `~/Work`.

- F1 No real run used the whole default as written. Every log records a narrow plan:
  - D&R Maintenance c1 and c2 (2026-09-09): `environment-check`, `font-setup`, `component-library-analysis`, `component-build`, named in the handoff.
  - All American Carpet Cleaning (2026-07-17): `component-library-analysis`, `plugin-dependency-setup`, `component-build`.
  - Reliable Clinical Experts landing pages (2026-06-15): `component-library-analysis`, `component-build`. It also built two Svelte islands.
  - flexadur (2026-06-16): `component-build` only.
- F2 Tailwind setup had no owner in practice. D&R c1 warning W1: "The tailwind phase is not in this handoff's subroutine array ... Whoever runs the tailwind phase needs the tokens gap resolved first." The AACC run installed Tailwind and wrote `app.css` and `tsconfig.json` inside the plugin step, labelled "(+ foundation)".
- F3 Layouts had no owner. D&R c1: "for the BaseLayout phase, not written this round — layouts are not in this handoff's scope". No blueprint route names a layouts job, yet `page-assembly.md:211` and `page-assembly-finalize.md:107` import `BaseLayout.astro`.
- F4 Gates and build had no owner. AACC: "Full verification-gates + build-verify are owned by the later verification phase per handoff scope." No blueprint phase has them in a route.
- F5 Fonts were deferred in one run. AACC: "DEFERRED TO phases/font-setup". No later phase runs font-setup.
- F6 Three of five runs created `src/utils/markdown.ts` and `inner-content-styles.ts` during component build. That instruction exists only in the whole default, lines 858-998, under the plugin heading. It is in no subroutine.
- F7 The project already existed when P3 started in D&R and AACC (`package.json` and `astro.config.mjs` present). Setup ran earlier, outside P3.

## Evidence from the finalize subroutines

- F8 `content-extraction-finalize.md:84-94` says "Execute `phases/media-asset-integration`" and "See: `phases/media-asset-integration.md` for full process". The route `data-extraction-finalize` holds only the finalize file (SKILL.md routes). The 22,182-character subroutine is not delivered to the fork.
- F9 `content-extraction-finalize.md:106-116` runs team data from "`phases/content-extraction.md` Step 6". That file is not in the route either. `phases/team-data-integration.md` describes the same job.
- F10 Image prop wiring is in no route. Its own text places it "after `phases/media-asset-integration` and before `phases/page-assembly`" (`image-prop-wiring.md:45`). The blueprint already checks its result at P8 (gate `local-business-image-prop-wiring`, local-business-website.md:1525).
- F11 `page-assembly-finalize.md` (13 steps) writes 404, robots, archetype pages, the page-map writer and the section reader. It runs no build and no gate. Nothing in the development group runs `astro build`. The first build instruction after it is in dev-cf-workers-deploy `validation/preflight.md`.
- F12 `environment-check.md:112-121` sends a missing project to `setup` and says "Phase 2 owns new-project materialization" (`:94`). Environment-check is in the P1 route. The Setup text is not.

## Q9 Ownership table

| # | Job | Owner | Position | Needs | Later phases that depend on it | Today |
|---|-----|-------|----------|-------|-------------------------------|-------|
| J1 | Setup (extract) | P1 | after environment-check | output_path, project_name, site_url, kit patterns | everything | never by instruction (F12) |
| J2 | Content Collections (extract) | P1 | after Setup | `content_collections` flag | P2 template-type data, P7 slug routes | never |
| J3 | Tailwind setup (extract) | P3 | 1 | design_system_path, component library `_variant-code`, kit motion files | font-setup, plugin setup, layouts, every page | never (F2) |
| J4 | font-setup | P3 | 2 | `_font-delivery.json`, tokens | layouts (preload data) | sometimes (F1, F5) |
| J5 | component-library-analysis | P3 | 3 | component_library_path | component-build, P4 image wiring (component map) | usually |
| J6 | component-build | P3 | 4 | library, map, composition maps | P7 | always |
| J7 | Fidelity gate (part of verification-gates) | P3 | 5 | library, mockup_path if present | P6 gate | never (F4) |
| J8 | plugin-dependency-setup | P3 | 6 | component map prose classes, catalogue | P7 (blocking, whole default :846) | sometimes |
| J9 | Layouts (extract) | P3 | 7 | Header and Footer components, `navigation.json` from P1, font preload data | P7, P8 | never (F3) |
| J10 | Islands (extract) | P3 | 8 | component map | P7 | ad hoc (RCE) |
| J11 | media-asset-integration | P4 | after finalize Step 1 | media_manifest_path, media_manifest_mode, media_path | image wiring, P7 | told to run, text not delivered (F8) |
| J12 | image-prop-wiring | P4 | after media | data files, component map, composition_maps_path | P7, P8 gate | never (F10) |
| J13 | team-data-integration | P4 | after image wiring | team_data_path | P7 location pages | told to run from an undelivered file (F9) |
| J14 | Pre-page gate (part of verification-gates) | P6 | first | data files and components both present | P7 | never |
| J15 | build-verify, then post-build gate | P8 | last | finished pages, page-map writer installed | render verify, deploy | never (F4, F11) |
| J16 | mockup-analysis | none in website blueprints | | mockup_path | | never chosen (Q10) |

Run behaviour:
- Fresh: all jobs run in the order above.
- Resumed: J1 is skipped by the environment-check table (`environment-check.md:116-121`, config exists means start at `tailwind`). J4 and J5 are safe to repeat: D&R c2 re-verified fonts with no changes and reused the analysis file. J3 and J9 need the same "exists and matches, skip" behaviour. The moved text does not state it.
- Offer-scoped: J1, J2, J3 and J9 are skipped because shared `app.css` and `BaseLayout.astro` are read-only for an offer (`font-setup.md:56-63`). J4 and J6 already have offer branches (`font-setup.md:56`, `component-build.md:61`). J11 has one (`media-asset-integration.md:67`). The moved Tailwind and Layouts text has no offer branch.

Done twice under this table:
- D1 The production build. J15 builds to verify, and deploy preflight builds again to ship. That is intended.
- D2 The fidelity checklist text exists twice today (whole default 818-845 and `verification-gates.md:119-179`), and the pre-page table exists twice with different rows (whole default 1082-1120 has 6 checks, `verification-gates.md:180-211` has 8). Only the verification-gates copies are routed. The duplicates stay in the whole default for skill-model-rewrite.

Never done under this table:
- N1 The markdown helper text (whole default 858-998, F6). It is not one of the five extractions. It needs a sixth, placed in P3 before J6.
- N2 The Phase 7 component rules (whole default 782-817) are not in `component-build.md` as a block. Whether `component-build.md` already covers each rule is unchecked. It is an information-loss risk for P3.
- N3 Whole-default phases 11 to 14 and 17 (middleware, SEO, optimize, testing, document) get no owner. They are optional or covered by page assembly. I did not verify each.

## Q10 mockup_path

No. The component-build phase does not carry it by contract, and mockup-analysis does not belong in the route.

- The blueprint phase declares only `schema_recommendations_path` and `meta_mapping_path` (local-business-website.md:137-143).
- The skill requires `component_library_path` for the three website blueprints and requires `mockup_path` only when `phases/mockup-analysis` is selected (SKILL.md `variants`).
- Real handoffs: 2 of 8 carry `mockup_path` (Above N Beyond 2026-05-20, Reliable Clinical Experts 2026-06-15, both a mockups directory). 7 of 8 carry `component_library_path`. The newest carries `chosen_variant_path` instead.
- No run chose mockup-analysis (F1). Component-library-analysis does its job when a library exists (whole default :299, "Phase 3B ... when `component_library_path` provided").
- mockup-analysis stays reachable through `default` for Direct mode builds from a bare mockup.

## Q11 verification-gates

Split it by gate. Routing "only the applicable part" is not possible: a route lists whole files.

The file takes `gate_type` with three values (`verification-gates.md:109-115`) and says it runs at three different points (`:102-107`). That is three jobs in one file. Parts:

- G1 Component fidelity, `:119-179` (4,298). Goes to P3. The blocks "Composition map parity", "CUSTOM page file strategy" and "Overflow strategy alignment" inside this range check pages, which do not exist at P3. They move to G3 as whole blocks.
- G2 Pre-page gate, `:180-211` (1,980). Goes to P6.
- G3 Post-build verification, `:212-332` (9,142), with Output `:333-394`, Hook-Enforced Gates `:395-423`, Validation and Failure Recovery `:424-454`, and Prohibitions `:455-end` (6,991). Goes to P8.

The nine libraries are declared for the whole file (SKILL.md `context_loading`). Each new file needs its own list. I did not derive them. If G1 and G2 keep all nine, the split saves nothing, so this must be done with the split.

## Routes

| Phase | Route (ordered) | Today | After |
|-------|-----------------|-------|-------|
| P1 | environment-check, **setup**, **content-collections**, offer-reservation, shared-data-prepass, compute-content-batch-assignments | 65,768 | about 69,000 |
| P3 | **tailwind-setup**, font-setup, component-library-analysis, **content-rendering-helpers** (N1), component-build, **gates/component-fidelity**, plugin-dependency-setup, **layouts**, **islands** | 207,300 | about 137,000 to 140,000 |
| P4 | content-extraction-finalize, media-asset-integration, image-prop-wiring, team-data-integration | 53,717 | about 114,000 |
| P6 | **gates/pre-page**, compute-batch-assignments | 23,242 | about 25,500 plus G2 libraries |
| P8 | page-assembly-finalize, build-verify, **gates/post-build** | 84,763 | about 145,000 to 171,000, depending on G3 libraries |

Bold is new. Most of P3 is libraries: content-separation-patterns 28,384 and performance-checklist 22,789 (pulled by font-setup). P4 doubles because the text it is already told to follow is finally delivered. All routes stay under 280,000.

## Extraction boundaries in whole-skill-default.md

| New subroutine | Lines | Size |
|----------------|-------|------|
| phases/setup | 232-265 | 2,517 |
| phases/tailwind-setup | 749-771 | 2,078 |
| phases/content-collections | 772-781 | 266 |
| phases/layouts | 999-1042 | 1,884 |
| phases/islands | 1043-1081 | 1,056 |
| phases/content-rendering-helpers (N1, not in the fork's list) | 858-998 | about 5,600 |

Each new file needs frontmatter (name, parent, inputs), which is new text. The `default` route must list the new files so Direct mode loses nothing. The whole default then needs one pointer line per moved section, or its phase order breaks.

## Pitfalls

- R1 P3 runs in parallel with P2. J3, J4 and J8 write `package.json`, `astro.config.mjs` and `app.css`. P2 workers write only data files, so this is safe today. It stops being safe if any P2 step installs a package.
- R2 Tailwind setup steps 6 and 7 mount scripts "from `src/layouts/BaseLayout.astro`" (whole default 762-763), but Layouts runs after it. The text is order-dependent across two new files. Moving it unchanged keeps that.
- R3 Tailwind step 5 says "Load: `font-setup.md`". As separate route entries, that pointer becomes a second instruction to run the same job.
- R4 `content-extraction-finalize.md` Step 3 points at content-extraction Step 6, not at team-data-integration. Adding J13 to the route delivers the right text but leaves a pointer to an undelivered file.
- R5 P1 needs `site_url` for Setup (whole default frontmatter marks it required for whole-build routes). None of the 8 component-build handoffs carried it. Whether P1 handoffs do is unchecked.
- R6 P8 becomes the largest route. Hook gate scripts already run at P8 (local-business-website.md:1490-1531), so G3 partly repeats them.
- R7 landing-pages `advertising-landing-page.md:104-109` and `_template.md:78-81` have the same routeless component-build phase. The table must hold for them. I checked only local-business in detail.

## Missing forks

- M1 Whether the build and post-build gate (J15) belong in P8 or in a new blueprint phase. P8 is the smaller change. A new phase is cleaner, since finalize is a single-writer step and the build is a verification step. This is the row I am least sure of.
- M2 Library lists for the three gate files (Q11).
- M3 Resume and offer-scoped rules for the moved Tailwind and Layouts text. Adding them is new wording, so it may belong to skill-model-rewrite.
- M4 The sixth extraction (N1) and the Phase 7 rules (N2).

## Locks

- Routeless 7a: followed. Every job is its own subroutine, and `default` stays for Direct mode.
- "Moving text only": holds for the five sections. It does not hold for frontmatter, the pointer lines, the gate split's library lists, or M3.
- Delivery limit: every proposed route fits.
- hooks-reports-import library-load-residual: unchanged. All loading stays in skill routes.

## Main point

The open defect is larger than "component-build is told to run everything". Eight jobs have no owner in any blueprint route today (Setup, Tailwind, Layouts, the three gates, image wiring, the build), and three more are ordered from files that are never delivered (media, team data, the markdown helpers). Real runs filled these gaps by orchestrator-written plans, differently each time. The table fixes that by adding to four other routes, not only by shrinking P3.
