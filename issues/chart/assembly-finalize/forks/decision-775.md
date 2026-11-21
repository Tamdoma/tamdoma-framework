# Seed decision #775: generate-status-pages.mjs ships a generic light StatusPanel with undefined surface classes, so status pages hide the transparent over-hero header

## Question

Tamdoma/tamdoma-framework#775, `## Operator decision (Ivan Juras, 2026-11-20)`

## Findings

Account check 2026-11-20T21:28:05Z, pull start 2026-11-20T18:17:13Z (recorded in issues/chart/verify-red-tests/CHART.md `## Autopilot`):
- author ivanjuras: `permission` admin; `lastEditedAt` null; `userContentEdits.totalCount` 0, so no body editor and no edit at or after the pull start.
- Commands: `gh api graphql -f query='query{repository(owner:"Tamdoma",name:"tamdoma-framework"){issue(number:775){author{login} lastEditedAt userContentEdits(first:50){totalCount nodes{editor{login} editedAt}}}}}'`, then `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`. Mirror `issues/seeds/775-generate-status-pages-mjs-ships-a.md` matches its INTAKE.md copy.

Non-blocking finding, A, 2026-11-20 (slots/map-A.md F3, map-B.md F3, map-D.md F7, contracts-rebuttal-B.md F6, contracts-rebuttal-D.md G2): finalize Step 8 always runs the generator ("always emits the default 404"), so on a formless site with a project-authored 404 and no panel (Korvat, #762) Step 8 authors a StatusPanel.astro that no page imports. Reproduced by B and D on a synthetic project: Buffalo's generator exits 1 `STATUS_PANEL_MISSING` and writes nothing when the panel is absent. Consequence if built as written: one unused design component per such site; no check fails and preserved pages are still inspected because the panel exists before the generator runs. The decision is built as written (D1 plain words "At its start"); recorded in the leaf's Held disagreements.

## Taken

## Operator decision (Ivan Juras, 2026-11-20)

The consulted fix below is the solution (AGY Neon and Claude Fable 5.2 high consulted; D1 from Fable, D2 placement from AGY).

- D1. `generate-status-pages.mjs` no longer ships a panel design. `STATUS_PANEL_SOURCE` and its write are removed, and so is `components_written` in the report. At its start the generator halts `STATUS_PANEL_MISSING: <path> does not exist; author it from the design's opening hero component before generating status pages` when `src/components/StatusPanel.astro` is absent.
- D2. StatusPanel is a project component. finalize/page-assembly-finalize Step 8 authors it before running the generator when the project ships none, built on the opening hero component of the site's plainest pages (privacy or terms), never a generic light panel. It takes one `data` prop rendering `hero` (eyebrow, title, lead), `block` (heading, body) and `data.home`, and uses defined tokens and existing components only.
- D3. Tests follow the new contract. The generator self-test fixtures carry a panel by default, and the new fixture P (no panel) halts and writes nothing. The `verify-astro-architecture.js` not-found self-test writes a minimal panel first. The lead-trigger fixture projects `owned-none` and `shared-gtm` gain a minimal `src/components/StatusPanel.astro`.

Verification: generator self-test PASS (53 ok), `test:sb-arch-source-checks` 404-emitted-passes PASS, `test:lead-trigger` ok, `hooks:verify` exit 0 (5499 pass, 0 fail). On Buffalo Exterminators the panel was rebuilt on `SectionHeroMinimal` through dev-build-astro apply-change (handoff 7baaf036), the rebuild (handoff 475d7179) passed all 19 gates, and the render-verify finished-site review (handoff 2bb22879) confirmed from new 360 and 1440 screenshots that the status page header defect is fixed.

Not in scope: an `elementsFromPoint` upgrade of the contrast check (the finished-site review already caught this defect), status page copy, and oklch/oklab color parsing in the contrast script.

Done when: no status page can ship on a panel the design did not provide, and a project with no panel stops in finalize with `STATUS_PANEL_MISSING` instead of getting a generic one.

seed decision from Tamdoma/tamdoma-framework#775, taken at import on 2026-11-20, not asked, decided by ivanjuras
