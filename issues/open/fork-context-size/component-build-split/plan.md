# Plan: component-build-split

Debate: off (`debate: no`). Synthesized directly from brief and design.

## Decisions

- D1. `default` keeps `phases/whole-skill-default` as its single route entry. Inside `whole-skill-default.md`, each moved section keeps its heading and gets one `**Load:**` pointer to the new subroutine file, matching the existing `**Load:** `font-setup.md`` convention. The 9a answer's "`default` lists the new subroutines in place of the moved text" is satisfied by these pointer lines; making `routes.default` a flat list of all jobs would orphan the non-moved DAG text (Steps 0/0.5, Phases 3C, 4C, 10-18) and drop `mockup-analysis`, which must appear only in `default` (Q10).
- D2. New subroutine files live under `subroutines/phases/` for pipeline jobs and gates, `subroutines/finalize/` for finalize steps, `subroutines/libraries/` is wrong — the prohibitions become a library file `libraries/prohibitions.md`.
- D3. Every new file carries the standard subroutine frontmatter (`name`, `parent_skill`, `version`, `description`, `inputs`, `outputs`) plus minimal `## Purpose` / `## When to Use` / `## Input` sections. C's merged note sanctions this new text. Body process text is moved verbatim.
- D4. Conditional jobs declare their trigger inputs `optional`, never `required`. `validate-handoff-schema` flat-maps route-entry manifests and errors on missing required keys, so `prep/offer-reservation` (offer-only keys) and `phases/font-setup` (`font_delivery_path`, `project_path`) must demote those keys to `optional` and self-end via the D5 guard when absent. This is the only mechanism that lets one fixed route serve both offer and non-offer handoffs.
- D5. `phases/setup` gains a written guard (existing project present → end entry + log) as its first process step; `prep/offer-reservation` gains a written guard (no bound offer → end entry + log). `tailwind-setup` and `layouts` each gain one offer-run skip sentence restating `font-setup.md:61,63` (offer fonts/styles live in `offer.css` scoped `[data-offer="<slug>"]`, files in `public/offers/<slug>/fonts/`). `common-boilerplate.md` gains one sentence in the Dispatch Contract required-behavior list permitting an entry to end itself via its own written guard with a logged result.
- D6. Gate split by design Q11/11a: fidelity = `verification-gates.md` Gate 1 (~119-179, but `:147-151` page/render-evidence parity lines go to post-build while `:144-146` maps/library parity stays early); pre-page = `:180-211`; post-build = Gate 3 + Output + Hook-Enforced Gates + Validation + Failure Recovery (`:212-454`, minus none). Prohibitions (`:455-end`) move verbatim to `libraries/prohibitions.md`.
- D7. `finalize/content-extraction-finalize.md` dissolves into five ordered route entries; its text distributes verbatim: Step 1 → `finalize/completion-check`, Step 2 pointer + skip-if + Step 2.1 → `phases/media-asset-integration`, Step 3 (offer text + skip-if) → `phases/team-data-integration`, Steps 4 + 4.1 + Step 5 Return → `finalize/coverage`. Offer-Scoped Writes bullets 1 and 4 are already covered by `media-asset-integration.md`'s own offer section; bullet 2 moves to `team-data-integration.md`; bullet 3 moves to `finalize/coverage`. The "See: `phases/content-extraction.md` Step 6" pointer inside the moved Step 3 text is retargeted to the step text in `team-data-integration.md` — a pointer fix the design's "find the same code by name" clause sanctions.
- D8. The `component-build` route's required inputs stay as declared on each subroutine frontmatter (`component_library_path`, `component_map`, `design_system_path`, `batch` from `phases/component-build`; `component_library_path` from analysis). The orchestrator resolves `component_map`/`batch` from the produced `_component-map.json` and must enumerate component IDs; no blueprint `inputs:` additions are made — criterion 4 names only the route line. Residual input-supply risk is recorded under open limitations, not fixed here.
- D9. Injector tests prove routes end-to-end: `dev-build-astro <handoff> <route>` prints exactly the 9a `## Subroutine:` sections in order for each of the five routes; `development-component-build` resolves through a real blueprint phase; `phases/mockup-analysis` appears on no 9a route; the `default`-route tests stay green because `default` still resolves `phases/whole-skill-default`.
- D10. `dev-assemble-batch` receives the prohibitions by adding `libraries/prohibitions.md` to its `batch.libraries` (parent-relative paths, same mechanism as `../_shared/libraries/html-artifact-fidelity.md`).
- D11. The ownership record lands at `.claude/skills/dev-build-astro/kit/ownership-record.md` (kit/, not subroutines/ — `subroutine-registry` scans every `.md` under `subroutines/` as a callable subroutine) and is referenced from SKILL.md. Rows cover all 22 advertised subroutine IDs with owner phase for fresh/resumed/offer-scoped runs and an evidence column (D&R log name or "skill text").
- D12. Test/doc touch-ups forced by deleted names: `test/offer-scoping/run-fixtures.ts` DOC_CONTRACTS key swap; `kit/contracts.md:336` consumer ref retargets to `subroutines/finalize/coverage.md`; `phases/content-extraction.md:66` ref to the removed wrapper retargets to the `data-extraction-finalize` route; `phases/font-setup.md:42` "Invoke from Phase 5 (Tailwind Setup)" retargets to the `data-extraction-prep` route; SKILL.md Universal Rules + Prohibited Operations tables replace `phases/verification-gates` owners with the new gate IDs and `libraries/prohibitions.md`; SKILL.md Final Verification (:490-492) defers to the routes' own gate entries; `.claude/hooks/tests/context-loading-coverage.md` regenerates via `bun run hooks:verify-libraries`.

## Read-first

- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — extraction source; move by heading, verify ranges before cutting.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` — gate split source.
- `.claude/skills/dev-build-astro/subroutines/finalize/content-extraction-finalize.md` — efin split source.
- `.claude/skills/dev-build-astro/SKILL.md` — routes map, `context_loading.targets`, catalog + rules tables, `:490-492`.
- `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md`, `phases/environment-check.md`, `phases/font-setup.md:42,61-63` — guard/sentence anchors.
- `.claude/skills/_shared/common-boilerplate.md` — Dispatch Contract required-behavior list (~:87).
- `.claude/skills/dev-assemble-batch/SKILL.md` — `batch.libraries`.
- `.claude/workspaces/{website,landing-pages,global}/blueprints/*` — `development-component-build` phase YAML.
- `.claude/hooks/tests/inject-context.test.ts` — test patterns (`writeBlueprintState`, `writeBlueprintHandoff`, `sectionTitles`, explicit route arg).
- `.claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts` — DOC_CONTRACTS.
- D&R evidence: `/home/ivan/Work/personal/Net Reach Consulting/D & R Maintenance & Office Cleaning/.spec/workspaces/website/logs/development/dev-build-astro/2026-09-*-{data-extraction-prep,component-library-analysis,component-build-c1,component-build-c2,data-extraction-finalize}.md`, `2026-09-10-dr-maintenance-{page-assembly-prep,page-assembly-finalize}.md`, `.spec/workspaces/website/orchestrator/state.md` — ownership evidence column only.

## Interfaces

- `dev-build-astro` `routes:` map — the five 9a routes plus `default` and all existing auxiliary routes.
- `context_loading.targets.subroutines[id].libraries` — per-entry library lists; injector unions them across route entries; `always` + `targets.full` unchanged.
- Subroutine frontmatter `inputs.required|optional` — flat-mapped by `resolveEffectiveInputManifest` into the phase handoff contract.
- `dev-assemble-batch` frontmatter `batch.libraries` — parent-relative library paths.
- `kit/ownership-record.md` — record file; must NOT live under `subroutines/`.
- `**Load:** <relative path>` — whole-default pointer convention for delegating a phase to a sibling doc.

## Route contents (locked)

```text
data-extraction-prep:
  phases/environment-check, phases/setup, phases/tailwind-setup, phases/font-setup,
  phases/content-collections, prep/offer-reservation, prep/shared-data-prepass,
  prep/compute-content-batch-assignments
component-build:
  phases/component-library-analysis, phases/content-rendering-helpers,
  phases/component-build, phases/islands, phases/fidelity-gate
data-extraction-finalize:
  finalize/completion-check, phases/media-asset-integration, phases/image-prop-wiring,
  phases/team-data-integration, finalize/coverage
page-assembly-prep:
  phases/plugin-dependency-setup, phases/layouts, phases/pre-page-gate,
  prep/compute-batch-assignments
page-assembly-finalize:
  finalize/page-assembly-finalize, phases/build-verify, phases/post-build-gate
default:
  phases/whole-skill-default
```

## Extraction map (whole-skill-default.md @ HEAD; move by heading, verify ranges)

| New file | Moved text | Notes |
|---|---|---|
| phases/setup.md | :232-265 (Phase 2 Setup) | + D5 existing-project guard; site_url optional |
| phases/tailwind-setup.md | :749-771 minus :762 (font step), :763-764 (mount), :766 (font pointer) | + offer skip sentence; `**Reference:** tailwind-integration.md` line moves |
| phases/content-collections.md | :772-781 (Phase 6) | verbatim |
| phases/content-rendering-helpers.md | :858-998 (Content Rendering Pattern block under Phase 7C) | verbatim |
| phases/layouts.md | :999-1042 (Phase 8) + :763-764 mount lines | + offer skip sentence |
| phases/islands.md | :1043-1081 (Phase 9) | verbatim |
| phases/fidelity-gate.md | verification-gates.md :119-179 minus :147-151 | library refs/composition-maps parity stays |
| phases/pre-page-gate.md | verification-gates.md :180-211 | verbatim |
| phases/post-build-gate.md | verification-gates.md :212-454 + :147-151 | Output, hook gates, validation, recovery ride along |
| libraries/prohibitions.md | verification-gates.md :455-end | verbatim, library frontmatter not needed |
| finalize/completion-check.md | finalize wrapper Step 1 | + purpose/input shell |
| finalize/coverage.md | finalize wrapper Steps 4, 4.1, 5 + offer bullet 3 + checklist rows | owns hero gate consumer ref |

## Waves

### Wave 1 — two units, disjoint paths

**W1-A (skill tree).** Owns: `.claude/skills/dev-build-astro/subroutines/` (six new phase files, three gate files, two finalize files; edits to `media-asset-integration.md`, `team-data-integration.md`, `content-extraction.md:66`, `font-setup.md:42`, `whole-skill-default.md` pointers; deletes `verification-gates.md`, `content-extraction-finalize.md`), `.claude/skills/dev-build-astro/libraries/prohibitions.md`, `.claude/skills/dev-build-astro/SKILL.md` (routes map, context_loading targets, catalog table rows, rules/prohibitions tables, :490-492). No shared test resource. Lands first requirement: none.

**W1-B (callers + record).** Owns: five blueprint files (`route: component-build` added to `development-component-build` in `website/local-business-website.md`, `website/national-brand-website.md`, `website/ecommerce-website.md`, `landing-pages/advertising-landing-page.md`, `global/_template.md`), `.claude/skills/_shared/common-boilerplate.md` (one sentence in Dispatch Contract), `.claude/skills/dev-assemble-batch/SKILL.md` (`+ libraries/prohibitions.md` in `batch.libraries`), `.claude/skills/dev-build-astro/kit/ownership-record.md` (new, D11 table), `.claude/skills/dev-build-astro/kit/contracts.md:336` (consumer ref → `subroutines/finalize/coverage.md`). No shared test resource. Independent of W1-A.

### Wave 2 — one unit

**W2-C (tests + regen).** Owns: `.claude/hooks/tests/inject-context.test.ts` (five route-content assertions + blueprint-phase resolution + mockup-analysis absence), `.claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts` (DOC_CONTRACTS), `.claude/hooks/tests/context-loading-coverage.md` (regenerate). Prerequisite: W1-A (new files/routes must exist for the injector to emit) and W1-B. Runs the proof commands below.

## Ownership record shape (kit/ownership-record.md)

One row per advertised subroutine id: `id | fresh owner | resumed owner | offer-scoped owner | evidence`. Fresh-owner evidence cites D&R log filenames where a log proves it (`environment-check`, `font-setup`, `component-library-analysis`, `component-build` → c1/c2 logs; `media-asset-integration`, `team-data-integration`, coverage → efin log; `plugin-dependency-setup`, `layouts` → aprep log; `finalize/page-assembly-finalize`, `build-verify`, `finalize/completion-check` → afinalize log; `prep/compute-content-batch-assignments`, `prep/compute-batch-assignments` → prep/aprep logs). Everything else (`setup`, `tailwind-setup`, `content-collections`, `content-rendering-helpers`, `islands`, `pre-page-gate`, `fidelity-gate`, `post-build-gate`, `prep/offer-reservation`, `prep/shared-data-prepass`, `finalize/coverage` hero gate, `mockup-analysis`, `phases/content-extraction`, `phases/page-assembly`, `phases/build-mockup`, `phases/version-migration`, `finalize/forms-declaration`, targeted/*, analytics/*) says "skill text". Resumed/offer columns rest on `font-setup.md:61,63` and skill text per design (C).

## Doc checklist (every affected doc, one line)

- `.claude/skills/dev-build-astro/SKILL.md` — routes, library maps, catalog rows, tables, final-verification wording.
- `.claude/skills/dev-build-astro/subroutines/phases/{setup,tailwind-setup,content-collections,layouts,islands,content-rendering-helpers,fidelity-gate,pre-page-gate,post-build-gate}.md` — new.
- `.claude/skills/dev-build-astro/subroutines/finalize/{completion-check,coverage}.md` — new.
- `.claude/skills/dev-build-astro/subroutines/phases/{verification-gates}.md`, `finalize/content-extraction-finalize.md` — deleted.
- `.claude/skills/dev-build-astro/libraries/prohibitions.md` — new.
- `.claude/skills/dev-build-astro/subroutines/phases/{media-asset-integration,team-data-integration,content-extraction,font-setup,whole-skill-default}.md` — moved text / pointer fixes.
- `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md` — guard + inputs demoted to optional.
- `.claude/skills/dev-build-astro/kit/{ownership-record.md,contracts.md}` — new record, ref fix.
- `.claude/skills/dev-assemble-batch/SKILL.md` — library mapping.
- `.claude/skills/_shared/common-boilerplate.md` — guard sentence.
- `.claude/workspaces/{website/…,landing-pages/…,global/_template.md}` blueprints — `route: component-build` ×5.
- `.claude/hooks/tests/inject-context.test.ts` — new route assertions.
- `.claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts` — DOC_CONTRACTS.
- `.claude/hooks/tests/context-loading-coverage.md` — regenerated.

No agent doc affected.

## Done-criteria → proof

| # | Criterion | Proof command | Catches | Size | Rerun when |
|---|---|---|---|---|---|
| 1 | Six new subroutines hold moved text; layouts has mount lines; tailwind drops font step/pointer; `default` lists new subs | `git diff main -- .claude/skills/dev-build-astro/subroutines/` reviewed; `grep -n "Load:" .claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` shows a pointer per moved section; `grep -n "font-setup\|motion-observer" .claude/skills/dev-build-astro/subroutines/phases/tailwind-setup.md` empty for pointer, mount present in `layouts.md` | text drift, missed sections, double font run | minutes | any edit under `subroutines/` |
| 2 | Five routes list exactly 9a order; finalize once-each; mockup-analysis only in `default` | `bun test ./.claude/hooks/tests/inject-context.test.ts` (new assertions compare `## Subroutine:` order exactly, incl. absence of mockup-analysis outside `default`) | route drift, wrong order, leaked jobs | seconds | routes or subroutine files change |
| 3 | Three gate subroutines + prohibitions library replace verification-gates | same injector test (component-build route contains `phases/fidelity-gate`; aprep `phases/pre-page-gate`; afin `phases/post-build-gate`); `test -f libraries/prohibitions.md && ! -f subroutines/phases/verification-gates.md`; `bun run contracts:verify` (frontmatter conformance, no dangling refs) | split miss, dangling names | seconds | gate files or catalog change |
| 4 | `route: component-build` in five blueprints | injector test: `development-component-build` blueprint handoff emits the component-build list; `grep -n "route: component-build" .claude/workspaces/{website/{local-business,national-brand,ecommerce}-website,landing-pages/advertising-landing-page}.md .claude/workspaces/global/blueprints/_template.md` → 5 hits | missed blueprint, wrong route name | seconds | blueprint or routes map change |
| 5 | boilerplate guard sentence; setup/offer-reservation use it; skip sentences present; SKILL.md matches | `grep -n "end.*own written guard\|log" .claude/skills/_shared/common-boilerplate.md`; `grep -n "offer" .claude/skills/dev-build-astro/subroutines/{prep/offer-reservation,phases/setup,phases/tailwind-setup,phases/layouts}.md`; `bun .claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts` (offer-scoping chain incl. DOC_CONTRACTS on moved offer text); `bun test ./.claude/skills/dev-build-astro/test/offer-reservation/` | guard missing, offer-scoped writes regressed | minutes | guard text or offer docs change |
| 6 | ownership record rows for all subroutines with evidence column | `comm` check: `grep -oE '^\| `[a-z/-]+`' kit/ownership-record.md` covers every `## Subroutines` catalog id and every row carries fresh/resumed/offer + evidence; manual read of D&R citations | row dropped, evidence column empty | seconds | catalog or record change |

Leaf checks (run at completion): `bun run hooks:parity && bun run contracts:verify`. Because `.claude/hooks/tests/*` and fixture code change, also `bun run hooks:selftest` (minutes–hours) before review; rerun on any test edit. `bun run hooks:verify-libraries` regenerates the coverage doc and must run after SKILL.md library maps change.

## Open limitations (recorded, not fixed here)

- `site_url` is optional everywhere and no blueprint phase supplies it today; `phases/setup` writes `.env` `SITE=<site_url>` and `site-url.cjs` halts `SITE_URL_MISSING` when unset. The prep route makes this visible earlier; supplying `site_url` per project is an orchestrator/input-contract question outside this leaf.
- `phases/component-build` requires `batch` (array of comp IDs), `component_map`, `design_system_path`; `development-component-build` declares only schema/meta inputs. The orchestrator must supply them for the handoff to validate — the route-required leaf's phase coverage check and a live run are the proving ground (context-acceptance).
- `phases/font-setup` requires `font_delivery_path`/`project_path`; demoted to optional per D4, so a missing `_font-delivery.json` becomes a logged end-of-entry rather than a handoff error.
- Moved Tailwind step text still reads "Invoke from Phase 5" lineage inside `font-setup.md` and `phases/content-extraction.md` Steps 5-6 remain written into the whole-build narrative; only the named pointers are retargeted (D12). Resume/offer wording beyond the three sanctioned sentences stays with skill-model-rewrite.
- Held disagreement (B) — fonts and plugins inside component-build, mount lines as a seventh subroutine, all resume/offer wording here — was decided by the operator (9a, 16a) and is not reopened.

## Implementation notes (2026-10-05)

Constraints found only while wiring, and the decision each refines.

- N1 (refines D1). The merged C view literally says "the `default` route must list the new files", but listing new files beside `phases/whole-skill-default` breaks order — route entries deliver serially and moved text would arrive out of phase position. Reading "`default` lists the new subroutines in place of the moved text" as one `**Load:**` pointer line per moved section inside `whole-skill-default.md` (the file's own existing convention) preserves order, keeps criterion 2's mockup-analysis-only-in-default, and loses no delivered text. Recorded for review as a reading choice, not a design change.
- N2 (refines D4). `resolveEffectiveInputManifest` flat-maps every route entry's `inputs.required` into the phase handoff contract, so any required key a blueprint cannot supply fails every handoff. Applied: `prep/offer-reservation` demotes all five required keys to `optional` behind its self-end guard; `phases/font-setup` demotes `font_delivery_path`/`project_path` (the component-library note is not always produced — absent in the D&R components dir) and its absent-note path becomes a logged end of entry. `phases/component-build` keeps its required set unchanged per D8.
- N3 (refines D7). The efin five-step split names `finalize/completion-check` and `finalize/coverage`; the wrapper file is deleted after distribution. `test/offer-scoping/run-fixtures.ts` keeps its behavioral chain but swaps its DOC_CONTRACTS key to `subroutines/finalize/coverage.md` for the offer bullets that land there.
- N5 (refines extraction map, check.fix 2026-10-05). Gate 1's `**CUSTOM page file strategy**` block and `**Overflow strategy alignment**` block are page-dependent checks that cannot pass at the component-build stage — pages do not exist yet (`src/pages/` is empty until page-assembly-prep). Moved verbatim into `phases/post-build-gate` under "Page Composition Compliance" (after the Check-16 lines already moved there in the initial split). The fidelity gate now checks only component/library/map artifacts available at its stage. B's review F1.
- N4 (clarifies W2-C evidence). `verification-gates.test.ts`'s pair-check only requires `verification-gates.json` when a `subroutines/phases/verification-gates.md` exists, so no edit is needed there; `dev-build-astro/verification-gates.json` stays (hook gate scripts consume it).
