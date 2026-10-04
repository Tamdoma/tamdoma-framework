# Component-build split — B

Keep component creation parallel with per-page extraction, but give shared setup, data integration and page infrastructure one owner each. The fifteen-job inventory is a useful starting point, not yet a lossless executable plan. Five literal extractions preserve existing ordering and offer-scope defects. Those defects need explicit decisions before replacing the whole default.

Research tiers: operator for the taken forks and verbatim additions. Better-than-training for inspected HEAD `89714d0ae`, actual consumer logs/handoffs and source-based size measurements. No external API behavior or model-knowledge fallback is used. Source was read only and no cbsplit peer answer was read.

## 1. Q9 — Ownership and order

Research: the current blueprint sequence is prep → extraction parallel with component build → extraction finalize → foundation verification → page prep → assembly → assembly finalize → render verification (`.claude/workspaces/website/blueprints/local-business-website.md:126-173`). Keep that barrier. Media and image wiring must not run in the parallel component worker: image wiring explicitly requires completed media data (`.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md:43-45,74-79`).

Real evidence:

- Flexadur's chosen plan is only `phases/component-build`, with utility/directory setup, component creation and verification (`/home/ivan/Work/mutual/flexadur/.spec/workspaces/website/logs/development/dev-build-astro/2026-06-16-flexadur-component-build.md:18-32`). It proves what happened on that run, not who owns every fresh/resumed job. Its “layout sections” are design components, not evidence that BaseLayout was created.
- Mark Epstein's run created components and a markdown helper (`/home/ivan/Work/personal/MDConsultingNY/Mark Epstein/.spec/development/logs/dev-build-astro/2026-03-20-component-build.md:14-23`). It performed library analysis (`:42-57`) and chose CSS-only interaction instead of islands (`:25-30`). It does not prove Svelte islands are never needed.
- No Flexadur component-build JSON handoff was found in its `.spec/` JSON files. The Mark handoff exists and is discussed under Q10. These old logs cannot prove HEAD behavior or offer/resume safety.

**1a — Recommended:** Use the ownership table below, then resolve the named gaps before constructing final routes. “Position” names ordering within the owner's route or its existing wrapper, not fifteen entries in component-build. Preserve single-writer finalizers.

**1b:** Put all fifteen jobs into component-build. This preserves accidental bulk but still races shared data writes with extraction and repeats work in finalizers. Reject it.

Phase shorthand: P = development-data-extraction-prep, C = development-component-build, F = development-data-extraction-finalize, A = development-page-assembly-prep, Z = development-page-assembly-finalize. These are proposals. The mode column distinguishes required behavior from behavior supported by today's text.

| Job | Owner and position | Required inputs / later dependency | Fresh, resumed, offer-scoped behavior |
|---|---|---|---|
| J1 Setup, new | P, after environment admission and offer reservation, before shared-data prep | output/project/site URL; config, helpers, package and folders required by both parallel workers | Fresh initializes project. Resume must preserve/migrate existing project. Offer must not replace host config/package. Extracted text does not provide those two safe branches. |
| J2 Tailwind setup, new | A, CSS/token configuration before font setup; motion mounting after layouts | design tokens, component library/variant manifest, project config; fonts, layouts, rendered components depend on it | Fresh configures CSS. Resume must preserve author changes and enforce pinned tooling. Offer needs scoped CSS rather than shared app.css. Current section is unscoped and contains two different ordering positions. |
| J3 Content Collections, new | A, before page batches | content_collections flag, collection schemas/folders; dynamic collection pages depend on it | Runs only when enabled. Resume verifies existing schemas/types rather than assuming absent. Offer-specific collection ownership is not specified by the moved text. |
| J4 Layouts, new | A, after font data and component availability, before mounting and page dispatch | Header/Footer, canonical URL helper, CSS, font-delivery note, navigation; every page and finalizer's 404 depend on it | Fresh creates layout. Resume must preserve compatible existing layout. Offer must use offer head/style ownership, not rewrite shared BaseLayout. Current section gives no safe offer branch. |
| J5 Islands, new | A, after components/layout contract, before page batches | interactive component definitions/data, Svelte integration, asset-base helper; interactive page/form wiring depends on it | Conditional on JS need, as Mark's CSS-only run demonstrates. Resume preserves existing functional islands. Offer writes must stay inside offer roots; moved text is unscoped. |
| J6 font-setup | A, after Tailwind tokens, before final layout head consumption | font_delivery_path and project_path; fonts/preload links depend on it | Preserve its source-specific branches; reuse recorded font note on resume. Existing offer scoping is explicit (`phases/font-setup.md:48-65`). Avoid executing both Tailwind's font instruction and this job separately. |
| J7 plugin-dependency-setup | C, after component map is available, before leaving component barrier | component map/class catalogue, project package/CSS; page assembly requires registration | Fresh/resume install missing catalogue dependencies and register them. Offer may require shared host dependency changes, which need explicit ownership. Current subroutine has no offer_slug branch. |
| J8 mockup-analysis | P only for a mockup-only flow, before extraction; omit from the four library-based component routes | mockup_path, project inputs; inferred component map/section inventory | No unconditional execution without its required mockup. Resume may reuse an authoritative map. Offer scoping and authority must come from a declared handoff, not an inferred mockup. |
| J9 component-library-analysis | C first | component library/map, existing components, optional composition maps; C uses gap/drift inventory | Fresh reviews canonical definitions, even if there are no existing components. Resume checks matches/drift. Existing hard-coded project component paths need an offer-aware resolution contract. |
| J10 component-build | C after J9 | library/map, design system, batch, navigation data; layouts/pages depend on Astro components | Fresh creates, resume repairs declared components. Preserve explicit offer paths (`phases/component-build.md:61-63,166`). Keep CSS-source and exact-token fidelity rules. |
| J11 media-asset-integration | F, existing wrapper Step 2, before image wiring | media manifest/mode/path and project roots; image props depend on assets | Conditional media rules preserved. Existing offer forwarding and scoped writes preserved (`phases/media-asset-integration.md:71-78`). Do not also execute from C or batch extraction. |
| J12 image-prop-wiring | F, after media integration, before final image-dependent checks and page assembly | data_files_path, component_map, composition maps, media/slot manifests | Fresh and resume inspect structured data and wire required image slots. Existing inventory walks src/data (`phases/image-prop-wiring.md:53-56`), so offer support is missing. Do not run against shared data for an offer. |
| J13 team-data-integration | F, existing wrapper Step 3 | team_data_path plus location data; pages consume provider/team data | Conditional on team input. Keep single-writer validation and explicit scoped wrapper behavior (`finalize/content-extraction-finalize.md:65-73,106-116`). Standalone job's paths must match that wrapper before replacing its inline logic. |
| J14 verification-gates | Split: C final fidelity; A final pre-page gate; Z post-build gate | declared authoritative artifacts, project/data, optional mockup; barriers prevent wrong downstream work | Fresh/resume run applicable gates, not all lifecycle gates every time. Offer needs scoped evidence checks. See Q11 for boundaries and shared prohibitions. |
| J15 build-verify | Z, after finalized pages/config, before post-build gates and render verification | project, report path, optional composition/mockup/schema data; dist-based gates depend on build | Fresh/resume build completed state. Preserve runtime scripts precheck. Offer builds the shared project after offer writes, without running whole-project setup. Redirect rebuild remains its independent build-verify route. |

### Repeated or missing work

**F1. Media/team jobs already have an owner.** `finalize/content-extraction-finalize.md:84-116` calls media integration and performs team integration. Selecting those standalone jobs after an unchanged finalizer executes them twice. Select a finalizer wrapper once until its procedure is partitioned, then give completion, media, wiring, team and coverage their individual ordered entries. Preserve the original wrapper instructions by movement, not by a silent rewrite. `phases/content-extraction.md:66,240-244` also includes sequential finalize work. Batch extraction must execute only its per-unit portion or it repeats shared integration before F.

**F2. Page finalize repeats one setup artifact.** Setup copies page-map-writer/config hooks (`whole-skill-default.md:255`) and page finalize installs them again (`finalize/page-assembly-finalize.md:267-277`). Keep setup's bootstrap copy because config imports it before later phases. The finalizer's conditional hook check is an intentional post-assembly repair, but the identical writer copy is repeated. Record that overlap explicitly instead of claiming all fifteen jobs run exactly once.

Page finalize also creates 404/robots/archetype pages, form-entry collections, indexability intent, page bindings and the section-content helper. Those are distinct jobs, not J1-J5 repeated (`finalize/page-assembly-finalize.md:95-285`). Keep them out of the parallel worker.

**F3. Image wiring is otherwise missed.** The content finalizer has media and team steps but no image-prop-wiring step (`finalize/content-extraction-finalize.md:84-141`). Give it an explicit place in F. Appending it after today's whole finalizer is a measurable intermediate candidate, but the final order should put image-dependent verification after wiring.

**F4. Section-content helper arrives too late.** Page batches consume it, but page finalize copies it only after those batches (`finalize/page-assembly-finalize.md:281-285`). Move that installation into A or earlier setup, preserving its text. This is another job outside the fifteen-row list that needs a home.

**F5. Tailwind/font/layout ordering cannot be fixed by five intact moves.** Tailwind Step 6/7 mount scripts into BaseLayout (`whole-skill-default.md:763-764`), but Layouts creates BaseLayout later (`:999-1042`). Font setup requires Tailwind tokens first (`phases/font-setup.md:42`) and Layouts consumes font preload data. Split the motion/variant mounting instructions into an additional subroutine after layouts. Move the font action to its existing owner so it does not run twice. Keep wording intact. Do not invoke the whole Tailwind job twice to repair ordering.

## 2. Q10 — Is mockup_path guaranteed?

Research: better-than-training, parsed phase frontmatter for national-brand, local-business, ecommerce and advertising-landing-page. None of their component-build phase inputs declares mockup_path. Website phases explicitly declare only schema/meta paths at that location, for example `local-business-website.md:138-145`. Page assembly explicitly gets chosen_variant_path later (`:162-170`). Those are different fields.

The real Mark component-build handoff has component library, compositions, design system, writer content, IA, analytics and media, but no mockup_path (`/home/ivan/Work/personal/MDConsultingNY/Mark Epstein/.spec/orchestrator/handoffs/2026-03-20T01-00-00Z__development-component-build.json:9-28`). Flexadur's logged plan also avoided mockup analysis.

**2a — Recommended:** Omit mockup-analysis from the library-authoritative component route. Carry library/map/composition/navigation inputs explicitly. Preserve the optional mockup fidelity branch when an actual handoff supplies mockup_path. A separate mockup-only route must require that field.

**2b:** Require mockup_path everywhere and use mockup-analysis as the first C job. This changes the upstream input contract without evidence that it is needed. Reject it. Finding a mockup file elsewhere on disk is not proof that the phase received it or that it owns component-internal authority.

## 3. Q11 — Verification partition

Research: better-than-training, `phases/verification-gates.md:119-332`. The document has three temporal gates and common prohibitions, not one phase-sized procedure.

**3a — Recommended:** Extract separate fidelity, pre-page and post-build subroutines. C owns fidelity after components/plugin barrier. A owns pre-page checks after both parallel branches and F. Z owns post-build evidence after build-verify. Keep `development-foundation-verify` as its declared test-verify gate, not a substitute for every Astro pre-page contract.

**3b:** Inject the entire verification-gates document and tell each phase to select gate_type. That can retain behavior with less extraction, but still injects irrelevant post-build work into component creation and conflicts with the operator's individual-subroutine requirement. Reject it for the final shape.

Preserve these exact process boundaries:

| New part | Existing lines | Body chars |
|---|---:|---:|
| fidelity-gate | 119-179 | 4,298 |
| pre-page-gate | 180-211 | 1,980 |
| post-build-gate | 212-332 | 9,142 |

Keep the input/output definitions, common prohibitions and halt/repair rules with the applicable parts. Lines 333-394 contain shared output material, and 395-633 contain hook contracts, validation/recovery and prohibitions. Do not drop them just because they sit outside the three process ranges. A common contract library can retain unchanged text where every phase needs it. Some gate assumptions about scopes and phase names must be corrected explicitly before acceptance.

The fidelity branch already supports no mockup with composition/library authority (`verification-gates.md:136-170`). The pre-page architecture command also supports that flow (`:203-209`). Do not turn missing mockup_path into permission to skip all fidelity evidence.

## Extraction boundaries and route sizes

These five source ranges are the literal sections requested, including heading and ending before the next phase heading. Names below are proposed identifiers.

| New subroutine | whole-skill-default.md range | Existing body chars | Needed library mapping |
|---|---:|---:|---|
| phases/setup | 232-265 | 2,517 | csp-security-guide; kit templates remain explicit referenced artifacts |
| phases/tailwind-setup | 749-771 | 2,078 | tailwind-integration, motion-mount-guide |
| phases/content-collections | 772-781 | 266 | content-collections-guide |
| phases/layouts | 999-1042 | 1,884 | typed-nav-rendering; font and motion contracts must remain available |
| phases/islands | 1043-1081 | 1,056 | islands-patterns |

F5 requires partitioning Tailwind's range further, rather than moving it as one indivisible job. Its unchanged lines 763-764 belong in a motion/variant mount subroutine after layouts. Lines 762,766 identify the existing font job. Do not rewrite the wording to hide that dependency.

Measured candidates use today's section builder with `{}` handoff, dev principles, quickref, always astro-syntax-quickref, mapped libraries and ordered selected documents. CRLF preserved, JS string length. New sections are injected as literal moved bodies under the proposed headings, without invented frontmatter. Therefore figures involving new files are lower bounds, not final route sizes. No source file was changed.

| Owner | Ordered candidate entries | Measured chars |
|---|---|---:|
| P | environment-check, offer-reservation, setup, shared-data-prepass, compute-content-batch-assignments | 74,895 |
| C | component-library-analysis, component-build, plugin-dependency-setup | 90,805 |
| C plus fidelity body | previous set, fidelity-gate | 144,027 |
| F, intermediate | content-extraction-finalize, image-prop-wiring | 84,376 |
| A, unresolved Tailwind order | tailwind-setup, font-setup, content-collections, layouts, islands, compute-batch-assignments | 96,157 |
| A pre-page-only part | pre-page-gate, compute-batch-assignments | 125,219 |
| Z current wrapper | page-assembly-finalize | 84,619 |
| Z plus build/gate | page-assembly-finalize, build-verify, post-build-gate | 151,442 |
| redirect rebuild | build-verify | 47,793 |

Existing entries retain their actual partition prefixes: prep/*, finalize/* or phases/*. New gate candidates conservatively inherit all nine verification-gates library mappings. This preserves loading rather than silently trimming it. Their sizes exclude copied shared gate contracts/frontmatter. The A rows are component measurements, not two separate A dispatches or additive totals: their library sets overlap. Final combined A size must be measured after the dependency fixes. All final routes must also include sufficient referenced helper/contract material, the real handoff and exact paging overhead.

A's final intended ordering is CSS/token preparation → font data → collections → layouts → motion/variant mounting → islands → pre-page gate → batch assignment. Z's is page finalization → build verification → post-build gate. F's is completion admission → media → image wiring → conditional team integration → final coverage checks. These are ownership proposals, not a claim that today's unchanged wrappers already implement that ordering.

## Pitfalls, missing decisions and locks

- **R1:** Literal Setup overwrites root package/config/env without an existing-project guard. Environment-check already directs existing projects through version-migration (`phases/environment-check.md:67-69`). Settle fresh/resume selection and site_url provenance before routing Setup.
- **R2:** Offer support is not implied by moving a document. Setup, Tailwind, Collections, Layouts, Islands, image wiring and some analysis/plugin paths lack safe offer ownership. Existing scoped font/media/component/finalizer contracts must govern. Decide whether offers reuse host infrastructure or create scoped equivalents. The move-only restriction prevents inventing those branches unnoticed.
- **R3:** Five extracted jobs do not exhaust missing shared work. Motion mounting and section-content installation need separate homes. Markdown helpers observed in both real component logs also need a declared owner, not an undocumented local-plan side effect.
- **R4:** Full default still contains much more than these fifteen jobs, including composition resolution, middleware, SEO and optimization. Keep them accounted for in direct full-build flow. Removing sections from default must replace them with ordered composition, not lose direct-mode behavior.
- **R5:** A source move is not evidence of idempotence. Repeated invocation, restored artifacts and offer isolation need acceptance evidence. The historical logs do not establish these properties.
- **R6:** `dev-build-astro/SKILL.md:492` directs completion through the whole verification document and build verification. Align that completion contract with phase-specific ownership, or narrow routes still run gates/build repeatedly.

Taken locks stand: ordinary phases must have explicit routes, all required context is skill-owned and delivered in ordered live pages, actual pager fit is checked at admission and every page, create prep regroups by size and repair composition splits by size. No snapshot or automatic content trimming is added. General rewording/optimization and contradictions are recorded for `skill-model-rewrite`. Dependency and scope contradictions that prevent this move from being executable must be resolved before calling the split complete.

## Challenge check

A fresh library-based C run must create components without reading or writing concurrent extraction outputs. F must perform shared media/team work once and wire image props before page use. A must provide valid fonts, layouts, motion and section-content helpers before batches start. Z must create final shared pages, build once and run dist checks afterwards. Resume must preserve valid project artifacts. Offer runs must prove shared host files remain unchanged except explicitly owned dependency/config changes. No phase may claim success just because all moved text fits under ten pages.
