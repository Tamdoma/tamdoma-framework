# Merged: component-build split (Q9-Q11)

Sources: cbsplit-A.md, cbsplit-B.md, cbsplit-C.md. 2026-10-04, HEAD 89714d0ae. Tags show which slots support each line. Phase names: prep = data-extraction-prep, build = component-build, efin = data-extraction-finalize, aprep = page-assembly-prep, afin = page-assembly-finalize.

## Findings

- M1 (A,B,C) No real run executed the whole default. Each used a hand-written plan: D&R c1/c2 (environment-check, font-setup, component-library-analysis, component-build), AACC (library-analysis, plugin-setup, component-build), RCE landing (library-analysis, component-build, plus two Svelte islands), flexadur (component-build only), Mark Epstein (library-analysis, component-build).
- M2 (A,C) Eight jobs have no owner in any blueprint route: Setup, Tailwind, Content Collections, Layouts, Islands, image-prop-wiring, the three gates, build. Workers improvised them: D&R scaffolded in prep and wrote BaseLayout in aprep, AACC installed Tailwind inside plugin-setup, D&R c1 warned "the tailwind phase is not in this handoff's subroutine array".
- M3 (C, A verified) The efin route lists only `finalize/content-extraction-finalize`. Its Step 2 says "Execute `phases/media-asset-integration`" (22K) and Step 3 points at `content-extraction.md` Step 6. Neither file is delivered. This corrects A's E5 ("already owned").
- M4 (B,C, A verified) Tailwind steps 6-7 mount scripts into `src/layouts/BaseLayout.astro` (whole default :762-763), but Layouts comes later. Tailwind step 5 and its "Load: `font-setup.md`" line repeat font-setup.
- M5 (B,C) A sixth unowned block: the `md()` and content-rendering helpers (whole default :858-998, under the plugin heading). Three of five real runs created `src/utils/markdown.ts` during component build.
- M6 (B) The section-content helper is installed by afin (`page-assembly-finalize.md:281-285`) after the page batches that use it.
- M7 (B,C) Literal Setup overwrites package, config and env with no existing-project guard. The moved Tailwind and Layouts text has no resume or offer branch. Font, component-build and media already have offer branches.
- M8 (C) Whole default Phase 7 component rules (:782-817) are not checked against `component-build.md`. Possible information loss.
- M9 (B) `dev-build-astro/SKILL.md:492` sends completion through the whole verification document and build-verify. It must follow phase ownership or narrow routes repeat gates.
- M10 (C) landing-pages `advertising-landing-page.md:104-109` and `_template.md:78-81` have the same routeless component-build phase.
- M11 (C) Setup needs `site_url`. None of 8 real component-build handoffs carried it. Prep handoffs unchecked.

## Q9 Owner table, agreement and disagreement

| Job | Owner | Tags |
|-----|-------|------|
| Setup (232-265) | prep, after environment-check | (A,B,C) position: B puts it after offer-reservation |
| Content Collections (772-781) | prep, before extraction (DAG 5.1a) | (A,C). B: aprep |
| Tailwind setup (749-771) | prep (A), build first (C), aprep (B) | split |
| font-setup | build (A,C), aprep (B) | split |
| component-library-analysis | build | (A,B,C) |
| content-rendering helpers (858-998, new) | build, before component-build | (B,C), A accepts |
| component-build | build | (A,B,C) |
| plugin-dependency-setup | build, end (B,C). aprep (A, now accepts build) | (A,B,C) |
| Islands (1043-1081) | build (A,C), aprep (B) | split |
| Layouts (999-1042) | aprep (A,B), build last (C) | split |
| media, image-prop-wiring, team | efin, in that order | (A,B,C). B: partition the wrapper so nothing runs twice |
| mockup-analysis | `default` only | (A,B,C) |
| build-verify | afin, last | (A,B). C: afin or a new phase |

## Q10

(A,B,C) No. The blueprint and the 4e→5a/5b context list carry `component_library_path`, not `mockup_path`. C: 2 of 8 older handoffs carried a mockups directory. No run chose mockup-analysis. Keep it in `default` for direct builds from a bare mockup.

## Q11

(A,B,C) Split verification-gates into three subroutines:
- fidelity gate `:119-179` (4,298) to build. (B,C) It has a library-parity branch that works with no mockup (`:136-141`). A's "needs mockup_path" was wrong. (C) Its page-level blocks (composition parity, CUSTOM file strategy, overflow) move to the post-build gate.
- pre-page gate `:180-211` (1,980) to aprep.
- post-build gate `:212-332` (9,142) to afin.

Shared rest (`:333-end`: output, hook gates, recovery, prohibitions): (A) kit or always-library, (B) a shared contract library, (C) with the post-build gate. Library lists per gate must be derived with the split (A,B,C), or the split saves nothing.

## Sizes (estimates, new files as text only)

| Route | A | B | C |
|-------|---|---|---|
| prep | 65,647 + ~5K | 74,895 | ~69,000 |
| build | 123,474 | 90,805 (no font, no Tailwind) / 144,027 with fidelity | ~137,000-140,000 |
| efin | 84,397 (wrapper + image) | 84,376 | ~114,000 (all four) |
| aprep | 34,722 | 96,157 (Tailwind, font, collections, layouts, islands) | ~25,500 + gate libs |
| afin | 115,527 | 151,442 | ~145,000-171,000 |

(A,B,C) All under 280K.

## Open after merge

- X1 Tailwind, font, Islands, Layouts, Collections owner (split above).
- X2 Fix for M4: (B) a seventh subroutine for motion and variant mounting after Layouts. Alternative (A): move lines 762-763 into the Layouts subroutine.
- X3 Resume and offer rules for Setup, Tailwind, Layouts (M7): new wording. Here or skill-model-rewrite? (B) must be settled before the split is called done.
- X4 Shared verification text home.
- X5 build-verify plus post-build gate in afin, or a new phase (C).

## After rebuttals

Sources: cbsplit-rebuttal-B.md, cbsplit-rebuttal-C.md. A checked the disputed lines.

Agreed now:
- (A,B,C) Tailwind CSS/token setup and Content Collections go to prep. B moved Collections from aprep (DAG 5.1a). C moved Tailwind from build.
- (A,B,C) Islands go to build, after component-build. (C) In aprep they would skip foundation-verify's component coverage.
- (A,B,C) Layouts go to aprep. C moved from build. D&R wrote BaseLayout there (`...page-assembly-prep.md:108`).
- (A,C) Setup directly after environment-check, so the "NO project only" guard (`environment-check.md:116-121`) holds. B's earlier "after offer-reservation" was not repeated.
- (A,B,C) build-verify then post-build gate, last in afin. C withdrew the new-phase option.
- (B, A agrees, C silent) Composition parity splits: `verification-gates.md:144-146` (maps exist, library refs) early, `:147-151` (page and render evidence) post-build.
- (B,C) `dev-build-astro/SKILL.md:490-492` tells every route to run verification-gates and build-verify. It changes in the same commit as the routes.
- Mount lines are 763-764 (B). C's 762-763 is wrong: 762 is font loading. A verified.

Still split:
- S1 font-setup: prep after Tailwind (C, A changes to this: `font-setup.md:42` "Invoke from Phase 5 (Tailwind Setup)", it writes `app.css` and packages) vs build (B: D&R ran it there).
- S2 plugin-dependency-setup: aprep first (A, C: DAG 5.2.5 is after the join and single-writer, D&R checked plugins in aprep step 1) vs build end (B).
- S3 Mount lines 763-764: into the Layouts file (A, C: both edit BaseLayout, D&R mounted the observer in the layout step) vs a seventh subroutine after Layouts (B: separate job, operator asked for individual subroutines).
- S4 Resume and offer wording: here only one skip sentence each for Tailwind and Layouts on offer runs, restating `font-setup.md:61,63`, the rest to skill-model-rewrite (A, C) vs settle all fresh, resume and offer behaviour here (B).
- S5 Shared verification text (`:333-end`, 17,730): with the post-build gate (C) vs a shared contract delivered to the writing routes too, because the raw-image and truncation prohibitions (`:463-482,595-613`) must be read before writing (B). A changes from "kit" to a mix: prohibitions `:455-end` (~7K) as a library mapped to component-build and the page-assembly worker, the rest with the post-build gate.

New:
- (C, A verified) The dev-build-astro `analytics` route (mounts `Analytics.astro` into BaseLayout) is used by no blueprint phase. The blueprint's analytics-apply phases run arch-create-analytics-config. D&R ran apply-config inside aprep by hand. Owner unknown.
