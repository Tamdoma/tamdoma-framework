# Design: project-block-rows

## Binding decisions, verbatim
Source chart: issues/chart/emdash-convert-fit (CHART.md, INTAKE.md sources #186 and #233). Line numbers are from main 35ac65ec9 unless the verbatim text says otherwise.

Exclusions for this leaf: the fit collector, its two call sites, its inputs (composition maps, workspace), its refusal shape and the kit-map role and renderer checks belong to leaf convert-fit-check, which this leaf is blocked by. This leaf adds the project rows to the map that check reads and adds the same-role finding; it changes no call site or input. Route families belong to convert-route-families. Headers belong to emdash-header-parity.

### Fork: project block map (issues/chart/emdash-convert-fit/forks/project-block-map.md)

#### Taken
Operator 2026-10-16: "1a | 2 - just build the different component according to the framework standards. But tell the operator first to decide |"

Q1, 1a: the site keeps its own extra block list. Reason: no framework file edit, so no clash on framework updates (#233). Binding:
- A project-owned rows file `<composition_maps>/block-map.project.json`, found through `--composition-maps`, in the `BlockMapRow` shape, additions only, merged with the kit rows by one loader that build-seed and add-offer both use (`add-offer.ts:250` reloads the kit map today). (A,B,C)
- Refused before any write, naming both sources: a kit role reused, a block type colliding after `toSchemaSlug`, duplicate project roles, invalid rows, a null `blockType`. (A,B,C)
- Foreclosed: deriving rows from section data; editing kit files; kit-row overrides.

Q2, operator's free-text answer as A reads it, corrected by the focused check: two different components under one role are a fit finding before any write, naming the role and both components. The convert route stops and shows it to the operator, who decides between building the second design as its own site block and using one design for both. Binding:
- On "build it", the agent running the convert route adds a project role and a project row for the second design, switches the sections that use it to the new role in the project's own composition files while keeping their data binding through an explicit `content_source` set to the original key, reuses the existing component when it already accepts the props the adapter makes from that row, and otherwise adjusts it under the component-build contract. Then the whole conversion check runs again from the start, including seed content and crawl-compare. (operator, B, C)
- The new role is site-only. The static pipeline does not know it, which holds because conversion freezes the static build (C).
- No kit file or `SECTION_SHAPE_VOCABULARY` edit, no new script, no same-role variant support.

Follow-up, operator 2026-10-16: "1a" (after asking "what does top banner mean? Is it a hero section or navigation"; answered: the hero section).
Hero, 1a: two different hero components on one site stay a fit finding; the convert route stops and the operator picks one hero design for both. The generic split does not apply to hero (B). Reason: hero is stored as page fields with one global hero component (`build-seed.ts:545`), so making a second hero a normal block moves its content and render path. Foreclosed: converting a second hero into a normal block in v1.

### Fork: fit scope (issues/chart/emdash-convert-fit/forks/fit-scope.md), the line that names this leaf's check
From Q1, 1a binding v1 checks: "every section role mapped with exactly one renderer". convert-fit-check checks the mapping and renderer files against the kit map; this leaf adds the project rows to that map and the "exactly one" part (two components under one role).

### Fork: systemic structure (issues/chart/shared-contracts/forks/systemic-structure.md), item 4 only
4. 4a: check everything that exists outside the route before any real change, then each step's output before the next step consumes it. Binding: values created inside the route are checked only once they exist; diagnostic and note writes are not real changes. Foreclosed: 4b check all at step 1.

Here the project rows file and the compositions exist before conversion, so row refusals and the same-role finding run in the fit check before any write. build-seed and add-offer run the same loader refusals again as their own input check.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- No live call, account or credential. Proofs are real CLI runs on fixture copies: build-seed (`build-seed.test.ts` `seedArgs`, fixture `test/fixture/inputs/composition-maps`), add-offer schema and routes modes (`add-offer.test.ts`, fixtures `test/fixtures/add-offer`), write-profile for the fit finding (`write-profile.test.ts` `runWriteProfile`, `applyNegative`). The loader's refusals may be proven at the loader's unit boundary in `test/unit/block-mapping.test.ts` where a CLI run adds nothing.
- #233 and #186 are proven gaps: criteria 1, 2 and 4 are shown failing on the base revision first. Criterion 3 is new behaviour, each refusal shown by one deliberate break. Criterion 5 is the unchanged current fixture.
- The "build it" steps are agent instructions in the route doc, not a script (binding: no new script). Criterion 6 proves the data binding those steps rely on.

## Leaf architecture
Owned surfaces, under `.claude/skills/dev-build-emdash/` unless named:
- One loader in `scripts/lib/block-mapping.ts` (beside `BlockMapRow`, `:36-41`): reads the kit `block-map.json` and, when present, `<composition_maps>/block-map.project.json`, validates the project rows (shape, non-null `blockType`, no kit role, no duplicate role, no `toSchemaSlug` collision with any kit or project block type) and returns the merged rows. Refusals use one named code (name for the plan) naming the project file and the colliding source. `mapSectionsToSchema` keeps its last-row-wins map build (`:135-137`) because the merged rows have unique roles.
- Callers: `scripts/build-seed.ts:263` and `scripts/add-offer.ts:250` (`loadBlockMap`, used at `:255` and `:261`) use the loader with their existing `--composition-maps` value; no new input.
- Fit collector (convert-fit-check's module): its kit-map role and renderer check reads the merged rows from the same loader, so a project role counts as mapped; it runs the loader's refusals as findings; and it adds the same-role finding (C): sections are grouped by the registry key build-seed writes for them (`recordSections`, `build-seed.ts:540-554`): the block slug for pages and templates, the offer-prefixed slug for a grouped offer collection, and `hero` for every hero. A group whose sections name more than one distinct `component` is one finding naming the role and every component. The offer composition is included when the offer slug is not null. Reading (C, A): the binding's "under one role" is read per registry key, because that is where the second design is lost today (first wins at `:553`); a role drawn by one component on pages and another inside a grouped offer collection gets two registry keys, renders both on the base revision, and is not refused.
- Seed path: `scripts/lib/offer-content.ts` already reads `content_source ?? content_mapping ?? role` (`:248`, hero `:232`); the "build it" steps rely on it unchanged. Open for the plan: the silent skip at `:250-251` when the source key is absent hides a wrong `content_source`; whether this leaf turns it into a finding is for the plan to decide from the criterion 6 proof (A).
- Kit Astro side: `dev-build-astro/kit/emdash/pattern-emdash-sections.astro` `rendererFor` (`:27-33`) and the generated registry already map any block type to a component, so a project block type renders without a kit edit. Criterion 1 proves the registry entry, not a render (C); a kit change found necessary outside the registry is a mismatch for review, since the binding forbids kit file edits.
- Docs: `subroutines/convert.md` (project rows file, refusals, the stop-and-ask rule on the same-role finding with the two operator choices, hero with one, and the "build it" steps citing `dev-build-astro/subroutines/phases/component-build.md` as the component contract) and the add-offer route doc (project rows are read).

Consumers of the changed state:
- Every reader of the block map: build-seed, add-offer and the fit collector. The kit generator `dev-build-astro/scripts/generate-emdash-block-map.ts` and `SECTION_SHAPE_VOCABULARY` are unchanged.
- Grouped offer collections prefix block slugs (`build-seed.ts:552`), so a project block type appears once per collection that uses it; the doc notes this (C).
