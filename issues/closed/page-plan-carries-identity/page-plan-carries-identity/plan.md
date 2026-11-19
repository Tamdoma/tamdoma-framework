---
slug: page-plan-carries-identity
phase: plan.synthesis
slot: A
base: 1b553644eced5c73d531de504bdae29977604141
tests: .claude/hooks/tests/page-identity.test.ts
---

# Plan: page-plan-carries-identity

Every page-plan entry gets five identity keys that a script copies from the IA tree: `name`, `type`, `page_type`, `keyword` and `tree_parent`. check-page-plan recomputes them with the same function. Later phases read the plan entry and stop parsing tree rows.

## Read first

1. `docs/reference-index.md` (grounding index), then `.claude/skills/AREA.md`.
2. `learnings/LESSONS.md:122`: share one function between writer and checker, and build fixtures from real upstream output. The stamp and the check share `pageIdentities` (D1) for this reason.
3. `.claude/skills/arch-create-ia/kit/contracts.md:214` (Site Tree Format Specification) and `:264-293` (Page Plan).
4. `.claude/skills/arch-create-ia/scripts/ia-plan.ts`: PLAN_ENTRY_SHAPE `:96-107`, `checkPagePlan`, `runIaCli` `:531`, `routeKey`.
5. `.claude/skills/write-content/scripts/map-unit-types.ts`: the whole file (218 lines). `parseIaRows` `:100` is the parser that moves.
6. `.claude/skills/arch-create-wireframe/scripts/plan-units.ts:26-80`, and `.claude/skills/_shared/libraries/wireframe/wireframe.ts:393` (`resolveStem`).
7. `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`: the shape helpers `object`, `openObject`, `text`, `optional` and `list`, plus `toYaml`, `writeAtomic` and `runCli`.
8. `.claude/hooks/tests/fixtures/ia-spine/README.md` (stage 4-7 triggers), `fixtures/ia-spine/scripts/cut-scope.ts`, and `ia-spine.test.ts` `replaySet` `:3847`, `planUnits` `:3671`, `checkPlan` `:2252`, and the hand-plan writers `:2370-2399`, `:2469-2492`, `:2638-2647`.
9. `.claude/hooks/tests/page-identity.test.ts`, the criterion tests committed by this pass.

## Decisions

- **D1. The tree parser moves to `arch-create-ia/scripts/ia-tree.ts`.**
  - It exports `IaRow {name, route, type, pageType, keyword, prefix}`, `parseIaRows(text)`, `pageIdentities(rows)` and `IaTreeError` (code `IA_TREE_INVALID`).
  - Rows are read only inside the `## Page Hierarchy` section. The no-heading fallback and the `## Page Inventory` read are deleted.
  - It refuses five cases:
    - a `## Page Inventory` heading is present
    - there is no `## Page Hierarchy` heading
    - a row has a non-empty prefix with no `├`/`└` branch mark
    - a nested row has no shallower row above it
    - a row has fewer than five cells
  - Every refusal message names the row, and names `## Page Hierarchy` with `kit/contracts.md` "Site Tree Format Specification".
  - `name` strips the leading pictograph, an optional U+FE0F and whitespace. Today's regex leaves U+FE0F, so `⚙️ Cart` gives `"️ Cart"`.
  - `keyword` is the cell with one surrounding pair of `"` removed. A `-` cell stays `-`.
  - `tree_parent` is the route of the nearest earlier row with a shorter prefix. It is absent when no such row exists (a root).
  - `pageIdentities` maps `routeKey(route)` to `{name, type, page_type, keyword, tree_parent?}`.
  - The `/url/` legend skip and the route+type dedupe stay.
- **D2. A new CLI, `arch-create-ia/scripts/stamp-page-plan.ts --ia <ia.md> --plan <page-plan.yaml>`.**
  - It reads the plan entries through `openObject({route: text})` and rewrites each entry in this key order: `route`, `name`, `type`, `page_type`, `keyword`, `tree_parent` (only on non-root entries), then every other key in its original order.
  - Any identity key the model wrote is dropped first, so the model never sets these values.
  - An entry whose route has no tree row is refused with `STAMP_ROUTE_UNKNOWN <route>`.
  - It writes with `writeAtomic` and `toYaml` and prints `STAMPED <n> entries <plan>`.
  - Exit codes: 1 prints `stamp-page-plan: <CODE>: <detail>`, and 2 is a usage error. It runs through `runIaCli`, so `IaTreeError` is caught there.
  - The pure `stampPlan(iaText, plan)` is exported for the trace script (D12).
- **D3. ia-plan.ts changes.**
  - PLAN_ENTRY_SHAPE gains `name`, `type`, `page_type`, `keyword` and `tree_parent`, all `optional(text)`.
  - A new `readStampedPlan(file)` returns `StampedEntry[]`, where `StampedEntry = PlanEntry & {name; type; page_type; keyword: string; tree_parent?: string}`. It refuses with `PAGE_PLAN_UNSTAMPED <file>: <route> has no <key>; run arch-create-ia/scripts/stamp-page-plan.ts`. Only identity readers use it (D4, D5).
  - `checkPagePlan` adds `identityProblems`. For every plan entry with a tree row, and each of the five keys, it reports `IDENTITY_MISMATCH <route>: <key> is <plan value|absent>, the tree says <tree value|absent>; rerun arch-create-ia/scripts/stamp-page-plan.ts`. Entries with no tree row are left to PLAN_ROUTE_UNKNOWN.
  - `rows` comes from `ia-tree.ts`, and `runIaCli` also catches `IaTreeError`.
  - Why the keys are optional in the shared shape: `readPagePlan` also feeds check-seo-plan, build-parse-list and carry-wireframe-briefs, which read no identity key. Requiring the keys there would refuse the committed `schema-spine/family/plan/*/page-plan.yaml` (`schema-spine.test.ts:362`). Those files are model-facing inputs of the stage 1-3 producer recordings and have no tree beside them. Note for review: the design says "every reader of page-plan.yaml is checked". With this plan every reader still parses the keys strictly, unknown keys are still refused, and every reader that uses an identity key requires it.
- **D4. map-unit-types.ts reads the plan.**
  - `parseIaRows` and `IaRow` are deleted. The CLI becomes `map-unit-types.ts <page_plan_path> <LOCAL|NATIONAL|ECOMMERCE> [--has-ecommerce]` and reads through `readStampedPlan`.
  - `classify(entry: {route: string; type: string}, scope, hasEcommerce)`.
  - `mapEntries` replaces `mapRows`:
    - `page_title` is `entry.name`.
    - `has_child_pages` is true when some entry's `tree_parent` has the same `routeKey` as this route.
    - The unit-id rule is unchanged.
  - The output keys and their order are unchanged.
  - The `PLAN_MISSING` code replaces `IA_MISSING`, and `IaPlanError` is caught. `PAGE_TYPES` stays, because `business-facts.ts:6` imports it.
- **D5. plan-units.ts drops `--ia` and `parseIaRows`.**
  - Entries come from `readStampedPlan`. `template_type` is `entry.type`, and `resolveStem` gets the entry.
  - `route-facts.yaml` and the `units/` files stay byte-equal to the recordings.
  - Callers to update: `subroutines/prep/plan-units.md:83`, `fixtures/ia-spine/scripts/capture-wireframes.ts:338` and ia-spine `planUnits` `:3671`.
- **D6. wireframe.ts `resolveStem`.** Its entry parameter field `template_type` is renamed `type`, so a stamped plan entry passes unchanged. plan-units is its only caller.
- **D7. check-keyword-duplicates.ts** imports `parseIaRows` from `./ia-tree`. Its CLI catches `IaTreeError` and exits 1 with `check-keyword-duplicates: <message>`. Its keyword split (`keywordParts`) is unchanged.
- **D8. Compositions prose (criterion 5).**
  - `page-planner.md`:
    - The frontmatter website variant and the Input table gain `page_plan_path`.
    - Step 1 reads `name`, `route`, `type`, `page_type` and `keyword` from the plan entries.
    - Step 2 buckets on `page_type`.
    - `ia_path` stays for navigation.
  - `design-create-compositions/SKILL.md` declares `page_plan_path` as required for the website variant.
  - In each of the three website blueprints, the `composition-maps-prep` step gains `inputs: page_plan_path: /.spec/workspaces/[workspace]/deliverables/architecture/ia/page-plan.yaml`. This is the `skill-dependencies.yaml:264` pattern.
- **D9. extract-unit-specs.md Step 4** runs `map-unit-types.ts <page_plan_path> <SCOPE> [--has-ecommerce]` and says "one entry per page-plan entry". `page_plan_path` is already a required input at `:25`.
- **D10. arch-create-ia docs (criterion 6).**
  - SKILL.md gets a step "Page Identity Stamp (BLOCKING, every route)" right after the model writes ia.md and page-plan.yaml, before the Page Plan Check. The check's code list gains `IDENTITY_MISMATCH` and `IA_TREE_INVALID`.
  - contracts.md "## Page Plan" lists the five keys as stamped by `scripts/stamp-page-plan.ts`, never model-written.
  - contracts.md Site Tree Format says the `## Page Hierarchy` tree is the only form and a flat `## Page Inventory` is refused.
  - `subroutines/output/site-tree-diagram.md` step 4 tells the model not to write the five keys.
- **D11. Fixtures.**
  - Regenerate `ia/{buffalo,national,ecommerce}/run/page-plan.yaml` by running the stamp on each recorded ia.md. Then run `cut-scope.ts --case <case>` for all three.
  - Rebuild `wireframes/buffalo/inputs/scope.yaml` and `scope-first.yaml` from the new `evidence/buffalo/scope.yaml`:
    - In `scope.yaml`, the `/locations/buffalo-ny` `locks` becomes `[Wasp removal service, Termite control service]`.
    - `scope-first.yaml` is `scope.yaml` without `/cockroaches` and `/cockroaches/buffalo-ny`.
    - Both are dumped with `{lineWidth: -1, noRefs: true}`.
  - The README stage 4 gets one line: `run/page-plan.yaml` is the session plan stamped by `stamp-page-plan.ts`, and a stamp-only change reruns the stamp with no re-record.
- **D12. Migrate the tests and the trace script off flat IAs.**
  - `url-rule.test.ts`: the contracts.md URL Rule trees and the `url-rule-national` tree are stamped into a temp plan, then mapped. Its tree nesting reads `tree_parent`.
  - `map-unit-types.test.ts`: every case writes a `## Page Hierarchy` tree, stamps it and runs the CLI on the plan. The flat-inventory hub case becomes a tree with the same rows.
    - Today's `/services/injectables/` has_child_pages comes from URL descent. In the tree it comes from nesting.
    - The no-heading and `## Site Tree Diagram` cases become refusal cases.
    - The client-voice-spine case stamps a tree copy of the same rows, and the fixture stays unchanged.
  - `keyword-duplicates.test.ts`:
    - The tree+inventory case `:78` expects the refusal.
    - `:104` runs the CLI on a stamped plan of the ecommerce template instead of the schema-spine flat IA.
  - `keyword-intent.test.ts`: the `:164` read of the schema-spine `## Page Inventory` table is removed, because the flat inventory is no longer an IA form. In its place, the case stamps a temp copy of `keyword-intent/output/page-plan.yaml` from `output/ia.md` and requires each stamped `keyword` to equal the test's own tree keyword. The recording stays unchanged.
  - `ia-spine.test.ts`:
    - The hand-plan writers (`handNational` `:2396`, thin-band `:2491`, single-city `:2646`) run the stamp after `dump`.
    - `planUnits` drops `--ia`.
    - The recorded replays run the check without restamping.
  - `run-batch-lane-trace.ts` `generateTraceSeeds`:
    - The ia.md seed becomes a `## Page Hierarchy` tree with rows `/services`, `/locations`, `/contact`, and `/services/<unit_id>` SERVICE under `/services`.
    - It seeds `.../local-business-ia/page-plan.yaml` = `stampPlan(tree, {routes})`.
    - The prep handoff gains `page_plan_path` in `inputs` and `verified_inputs`.
    - It is not run (paid launcher). The proof is the pure `generateTraceSeeds` case in pci-c3 plus typecheck.

## Answers to the design's "Open for the plan"

- **Q1. Importers of `parseIaRows` and readers of the pageType column** (grep at base).
  - Script importers:
    - `arch-create-ia/scripts/ia-plan.ts:39` stays in arch-create-ia and switches to `ia-tree.ts`.
    - `arch-create-ia/scripts/check-keyword-duplicates.ts` stays and switches to `ia-tree.ts`.
    - `arch-create-wireframe/scripts/plan-units.ts:28` is switched (D5).
    - `.claude/hooks/tests/url-rule.test.ts:15` is switched (D12).
    - `map-unit-types.ts` defines it today and the definition is deleted (D4).
  - Script reader of tree types: `wireframe.ts:393` gets `type` from the plan entry (D6).
  - `admin-add-business-records/scripts/business-facts.ts:6` imports only `PAGE_TYPES`, which is a value list, not a row read. It stays.
  - `dev-build-astro/scripts/check-extracted-entries.js:190` reads only routes from the IA. That is not an identity field, so it is unchanged.
  - Prose reader switched: `page-planner.md` (D8).
  - Prose readers that stay on `ia_path` (note for review, open limitation):
    - `composition-validator.md:102` builds `_secondary-units.txt` from ia_path rows with pageType SECONDARY.
    - `design-create-components/kit/contracts.md:80,112` read e-commerce and local pageType tokens from "IA page metadata".
    - `page-composition.md`, `template-composition.md` and `missing-slots.md` have only an input description that names pageType.
    - These still get correct values: the tree keeps its pageType column, and check-page-plan now proves that the plan's `page_type` equals that column. Switching them is outside the brief's owned paths (criterion 5 names page-planner, the compositions SKILL and the three blueprints).
- **Q2. Where map-unit-types gets the plan path.** From its first CLI argument (D4). It is passed by write-content `subroutines/prep/extract-unit-specs.md` Step 4, which already takes the required `page_plan_path` input (`:25`) (D9).

## Notes for review

- N1 (D3): identity keys are optional in the shared PLAN_ENTRY_SHAPE and required by `readStampedPlan`. The reason is above.
- N2 (D5): the design says "stage 6 sees no new model input". The `plan-units.md:83` command line loses `--ia`, and that line is model-facing prose. Stage 6 replays rerun the scripts directly, and the outputs stay byte-equal (pci-c3, ia-spine `replayFrom`). The `01-prep` sessions are formally stale only in that printed command. No re-record, because no paid call is allowed.
- N3: `extract-unit-specs.md` Step 4 (D9) and `page-planner.md` (D8) are model-facing prose for the recorded write-content and composition sessions (`client-voice-spine/website/happy/01-prep`, `composition-spine/recordings/write-content`). They become formally stale the same way. They are not re-recorded. Their replay tests run scripts, not the sessions.
- N4: the keyword value drops the cell's surrounding quotes, so `"pest control"` becomes `pest control`. `-` stays. The cell form is kept only in ia.md.
- N5 (D12): `keyword-intent.test.ts` loses its table-versus-tree keyword comparison for the schema-spine fixture. The design names the file for migration, and a flat inventory is no longer an IA form. The design wins over keeping that half of another leaf's case. The replacement compares the stamped plan to the tree.

## Interfaces

```ts
// arch-create-ia/scripts/ia-tree.ts
export type IaRow = { name: string; route: string; type: string; pageType: string; keyword: string; prefix: string };
export type PageIdentity = { name: string; type: string; page_type: string; keyword: string; tree_parent?: string };
export class IaTreeError extends Error {}               // message `IA_TREE_INVALID: <detail>`
export function parseIaRows(text: string): IaRow[];
export function pageIdentities(rows: readonly IaRow[]): Map<string, PageIdentity>;   // key: routeKey(route)

// arch-create-ia/scripts/stamp-page-plan.ts
export function stampPlan(iaText: string, plan: { routes: ({ route: string } & Record<string, Yaml>)[] }): { routes: Record<string, Yaml>[] };
// CLI: --ia <ia.md> --plan <page-plan.yaml>; stdout `STAMPED <n> entries <plan>`; exit 1 `stamp-page-plan: <CODE>: <detail>`; exit 2 usage

// arch-create-ia/scripts/ia-plan.ts
export type StampedEntry = PlanEntry & { name: string; type: string; page_type: string; keyword: string; tree_parent?: string };
export function readStampedPlan(file: string): StampedEntry[];   // IaPlanError PAGE_PLAN_UNSTAMPED
// checkPagePlan adds IDENTITY_MISMATCH problems

// write-content/scripts/map-unit-types.ts
export function classify(entry: { route: string; type: string }, scope: Scope, hasEcommerce: boolean): UnitType | null;
export function mapEntries(entries: readonly StampedEntry[], scope: Scope, hasEcommerce: boolean): MappedPage[];
// CLI: <page_plan_path> <LOCAL|NATIONAL|ECOMMERCE> [--has-ecommerce]

// _shared/libraries/wireframe/wireframe.ts
export function resolveStem(entry: { route: string; page_role?: string; type: string; parent?: { route: string } }, stemOfRoute: (route: string) => string): string;
```

## Units and waves

Wave 1 runs U1 and U3 in parallel. U4 needs U1, and U2 needs U1 and U4. U4 and U2 share the ia-spine suite, so they run serially. The run is not serial-solo.

| Wave | Unit | Owned paths | Shared test resource | Needs |
|---|---|---|---|---|
| 1 | U1 arch-create-ia core (D1, D2, D3, D7, D10) | `.claude/skills/arch-create-ia/scripts/{ia-tree.ts (new), stamp-page-plan.ts (new), ia-plan.ts, check-page-plan.ts, check-keyword-duplicates.ts}`, `.claude/skills/arch-create-ia/SKILL.md`, `.claude/skills/arch-create-ia/kit/contracts.md`, `.claude/skills/arch-create-ia/subroutines/output/site-tree-diagram.md` | none | none |
| 1 | U3 compositions prose (D8) | `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md`, `.claude/skills/design-create-compositions/SKILL.md`, `.claude/workspaces/website/blueprints/{local-business-website,ecommerce-website,national-brand-website}.md` | none | none |
| 2 | U4 fixture regeneration (D11) | `.claude/hooks/tests/fixtures/ia-spine/ia/{buffalo,national,ecommerce}/run/page-plan.yaml`, `fixtures/ia-spine/evidence/{buffalo,national,ecommerce}/scope.yaml`, `fixtures/ia-spine/wireframes/buffalo/inputs/{scope.yaml,scope-first.yaml}`, `fixtures/ia-spine/README.md` | ia-spine fixtures | U1 |
| 3 | U2 consumers and migration (D4, D5, D6, D9, D12) | `.claude/skills/write-content/scripts/map-unit-types.ts`, `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, `.claude/skills/arch-create-wireframe/scripts/plan-units.ts`, `.claude/skills/arch-create-wireframe/subroutines/prep/plan-units.md`, `.claude/skills/_shared/libraries/wireframe/wireframe.ts`, `fixtures/ia-spine/scripts/capture-wireframes.ts`, `.claude/hooks/tests/{ia-spine,url-rule,map-unit-types,keyword-duplicates,keyword-intent}.test.ts`, `.claude/workflow/scripts/run-batch-lane-trace.ts` | ia-spine suite | U1, U4 |

Unit verification:
- U1: `bun test ./.claude/hooks/tests/page-identity.test.ts -t "pci-c2|pci-c4"` and `bun run hooks:typecheck`.
- U3: reviewed by reading. `bun run framework:verify:cheap` runs skills:scan.
- U4: `-t pci-c1`.
- U2: the whole `page-identity.test.ts`, `ia-spine.test.ts` and the four migrated test files. Then `custom-page-registration.test.ts`, because it asserts Step 4 names map-unit-types.ts and UNMAPPED_IA_PAGE.

## Doc checklist

- `arch-create-ia/SKILL.md`: the stamp step, plus the two new check codes (D10).
- `arch-create-ia/kit/contracts.md`: the Page Plan table gets the five stamped keys, and the Site Tree Format allows the tree form only (D10).
- `arch-create-ia/subroutines/output/site-tree-diagram.md`: step 4 says the model never writes the five keys (D10).
- `arch-create-ia/scripts/check-page-plan.ts` header: the code list gains IDENTITY_MISMATCH and IA_TREE_INVALID (D3).
- `write-content/scripts/map-unit-types.ts` header: the usage and stdout description switch to the plan (D4).
- `write-content/subroutines/prep/extract-unit-specs.md` Step 4: the command and wording (D9).
- `arch-create-wireframe/subroutines/prep/plan-units.md:83`: the command without `--ia` (D5).
- `design-create-compositions/subroutines/prep/page-planner.md`: the input, Step 1 and Step 2 (D8).
- `design-create-compositions/SKILL.md`: the website variant gets `page_plan_path` (D8).
- The three website blueprints: `composition-maps-prep` inputs (D8).
- `fixtures/ia-spine/README.md` stage 4: the stamped plan note (D11).
- `docs/reference-index.md` and `.claude/skills/AREA.md`: not affected. No new area or index entry.

## Criteria, observations and conditions

Every new case lives in `.claude/hooks/tests/page-identity.test.ts`. Each criterion's command is `akrogon run-check --name pci-cN -- bun test ./.claude/hooks/tests/page-identity.test.ts -t "pci-cN"`. All four take seconds. The planning red run took under 1 s each, because the product scripts do not exist yet.

At planning, no decision code exists, so a temporary edit that breaks a decision has nothing to break. Each condition case below is red at planning because the behavior is missing. The deliberate break each criterion asks for is built into the cases: one edited field per case on a copy. The reviewing seat can confirm a case catches its violation by breaking the decision. Examples: take `tree_parent` from the URL, leave U+FE0F, skip `identityProblems`, or keep the no-heading fallback.

### Criterion 1: the stamp writes each recorded plan, the five copies are re-cut, and the full ia-spine suite passes

- **Boundary:** the `stamp-page-plan.ts` CLI on a copy of each recorded `ia/<case>/run/ia.md`, with the plan's identity keys removed.
- **Before:** the committed plans have no identity keys, and the stamp does not exist. **After:** the stamp output is byte-equal to the committed plan, and every entry equals the test's own tree reader.
- **Product failure caught:**
  - a plan whose identity disagrees with its tree row
  - pageType and TYPE swapped
  - a URL parent where the tree parent belongs (`/bed-bugs` sits under `/services`, `/products/sencha-100g` under `/shop/sencha`)
  - an emoji or U+FE0F left in `name` (`⚙️ Cart`)
  - quotes left in `keyword`
  - stale copies under evidence and wireframes
- **Commands:**
  - `akrogon run-check --name pci-c1 -- bun test ./.claude/hooks/tests/page-identity.test.ts -t "pci-c1"`
  - `akrogon run-check --name ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts`, the full suite the brief names (131 pass at base, about 25 s).
- **Size:** seconds.
- **Rerun trigger:**
  - a change to `ia-tree.ts`, `stamp-page-plan.ts`, `cut-scope.ts` or any recorded `ia/<case>/run/ia.md`
  - a re-record of stage 4 (seo-targets-ia-keyword). Its model-facing inputs are the arch-create-ia SKILL, kit and handoff. The recording is `fixtures/ia-spine/ia/<case>/`. Its consumers are the ia-spine stage 4-9 replays.
- **Conditions:**
  - K1, `tree_parent` absent only on roots and taken from the nearest shallower row (D1). Cases: the per-case oracle loop, which asserts absence matches root for every entry, and "known rows". The known rows cover:
    - `/locations/sanborn-ny` back at `/locations` after a deeper run
    - `/services` back at `/` after two deeper levels
    - `/bed-bugs` and the ecommerce Sencha row, which follow the tree, not the URL
  - K2, a model-written identity value never survives the stamp (D2). Case: "identity keys a model wrote into the plan are replaced by the tree values".
  - K3, the copies are re-cut from the stamped plans with the hand edits (D11). Case: "the five plan copies are re-cut".
- **Red at planning** (run 2b6f0dea, `implementation/check-pci-c1-1795056520100-3978359.log`):

```text
(fail) ... buffalo: the committed page-plan.yaml is the stamp's output, and every entry's identity is its tree row
(fail) ... national: ...
(fail) ... ecommerce: ...
(fail) ... identity keys a model wrote into the plan are replaced by the tree values
(fail) ... known rows: the pageType column is not the TYPE column, nesting comes from the tree, not the URL, ...
(fail) ... the five plan copies are re-cut from the stamped plans, with the wireframe inputs carrying the README hand edits
error: Module not found ".../.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts"   (x4)
Expected: true / Received: false   (evidence scope entries carry no name or page_type)
 0 pass
 6 fail
```

### Criterion 2: check-page-plan refuses a differing or missing stamped field, naming the stamp, and passes the recorded plans

- **Boundary:** the `check-page-plan.ts` CLI on a copy of the buffalo run with one field of `/bed-bugs` edited. Also on the three recorded runs.
- **Before:** edited identity keys are refused as `PAGE_PLAN_INVALID ... unknown key` with no stamp name, and missing keys pass. **After:** exit 1, and stderr names `stamp-page-plan.ts` and the route. The recorded runs exit 0.
- **Product failure caught:** a hand-edited or stale plan identity, or a tree edited after the stamp, reaching later phases.
- **Command:** `akrogon run-check --name pci-c2 -- bun test ./.claude/hooks/tests/page-identity.test.ts -t "pci-c2"`.
- **Size:** seconds.
- **Rerun trigger:** a change to `ia-plan.ts` `checkPagePlan`, `ia-tree.ts` or the recorded runs.
- **Conditions:**
  - K4, refused until the stamp reruns (D3, kept state is the plan file between the stamp and the check). Case: "a tree edited after the stamp is refused until the stamp reruns". It edits the `/bed-bugs` keyword in ia.md, expects a refusal, restamps, and expects a pass.
  - K5, each of the five fields refused when it differs and when it is missing, plus `tree_parent` on a root (D3). These are 11 cases.
  - K6, the recorded plans pass. This is a guard, green at base and green after U4.
- **Red at planning** (run 50007fec, `implementation/check-pci-c2-1795056520922-3978492.log`):

```text
(pass) ... buffalo: the recorded plan passes      (guard, green before and after)
(pass) ... national: the recorded plan passes
(pass) ... ecommerce: the recorded plan passes
(fail) ... a differing name|type|page_type|keyword|tree_parent is refused, naming the stamp script
  Expected to contain: "stamp-page-plan.ts"
  Received: "check-page-plan: PAGE_PLAN_INVALID: .../page-plan.yaml: routes[31].page_type: unknown key; allowed route, page_role, ...; rerun information architecture (arch-create-ia)\n"
(fail) ... a missing name|type|page_type|keyword|tree_parent is refused, naming the stamp script
  Expected: 1 / Received: 0
(fail) ... a tree_parent on a root row is refused
(fail) ... a tree edited after the stamp is refused until the stamp reruns
 3 pass
 12 fail
```

### Criterion 3: later phases ignore the tree rows, no outside importer remains, and the flat-IA feeders are migrated

- **Boundary:**
  - the `map-unit-types.ts` CLI on a stamped plan for each case
  - the `plan-units.ts` CLI on a national replay set (the evidence copy, business, the reads run, and the stamped `evidence/national/scope.yaml`)
  - a source scan of `.claude/skills/**/*.ts`
  - the exported `generateTraceSeeds`
- **Before:** map-unit-types and plan-units read ia.md, and plan-units and map-unit-types hold the parser. **After:** both outputs are equal after the tree's names, types, keywords and prefixes are scrambled. plan-units' `route-facts.yaml` deep-equals the stage 6 recording. The scan finds nothing.
- **Product failure caught:** a consumer still reading the tree, which would silently drift from the checked plan, and a copied parser outside arch-create-ia.
- **Command:** `akrogon run-check --name pci-c3 -- bun test ./.claude/hooks/tests/page-identity.test.ts -t "pci-c3"`.
- **Size:** seconds.
- **Rerun trigger:** a change to `map-unit-types.ts`, `plan-units.ts`, `wireframe.ts` `resolveStem`, `run-batch-lane-trace.ts` or the migrated tests. Also a stage 6 re-record: its model-facing inputs are the arch-create-wireframe SKILL and subroutines, and its recording is `fixtures/ia-spine/wireframes/<case>/`.
- **Conditions:**
  - K7, outputs equal after the scramble, run in the same process as the first run on the same files (D4, D5). There are 4 cases.
  - K8, no importer and no copy (D1). Case: the source scan, which also bans the literal `Page Hierarchy` outside arch-create-ia.
  - K9, the five migrated files hold no `Page Inventory` (D12).
  - K10, the trace seeds carry a tree and a stamped plan that maps every trace unit (D12).
- **Red at planning** (run e0cf58be, `implementation/check-pci-c3-1795056521205-3979064.log`). K9 was then tightened from `## Page Inventory` to `Page Inventory`, which brings `keyword-intent.test.ts:164` into the check. The commit-time rerun, run 557c17b2 (`implementation/check-pci-c3-1795056719801-4072067.log`), still gives 0 pass and 7 fail. Its first K9 hit is `.claude/hooks/tests/map-unit-types.test.ts`.

```text
(fail) ... buffalo|national|ecommerce: map-unit-types maps the stamped plan, and scrambling the tree changes nothing
  error: Module not found ".../arch-create-ia/scripts/stamp-page-plan.ts"
(fail) ... national: plan-units writes the recorded route facts from the stamped scope, and scrambling the tree changes nothing
(fail) ... no skill module outside arch-create-ia imports or re-implements the tree-row parser
  Received: [".claude/skills/arch-create-wireframe/scripts/plan-units.ts", ".claude/skills/write-content/scripts/map-unit-types.ts"]
(fail) ... the tests and the trace script that fed flat IAs hold no flat Page Inventory IA
(fail) ... the batch-lane trace seeds carry a tree and a stamped plan ...
  Received: undefined   (no page-plan.yaml seed)
 0 pass
 7 fail
```

### Criterion 4: the stamp refuses the flat form, and an empty prefix is a root only inside `## Page Hierarchy`

- **Boundary:** the `stamp-page-plan.ts` CLI on hand IAs in a temp dir.
- **Before:** the stamp does not exist, and `parseIaRows` accepts an inventory, the no-heading fallback and any prefix. **After:** each malformed IA exits 1 with stderr naming `## Page Hierarchy`. A row outside the section is no tree row, so a plan entry for it is refused.
- **Product failure caught:** a flat or headless IA, or an indent with no branch mark, read as root rows and stamped with no `tree_parent`.
- **Command:** `akrogon run-check --name pci-c4 -- bun test ./.claude/hooks/tests/page-identity.test.ts -t "pci-c4"`.
- **Size:** seconds.
- **Rerun trigger:** a change to `ia-tree.ts` or `stamp-page-plan.ts`.
- **Condition:**
  - K11, a refusal for each of five cases (D1), plus the outside-row case:
    - flat
    - both forms present
    - no heading
    - an indent with no branch mark
    - a nested row with no row above it
    - the outside-row case, an empty prefix in `## Solution Map`
  - The hand-tree case proves the parent chain on a valid tree.
- **Red at planning** (run d28c66aa, `implementation/check-pci-c4-1795056521403-3979288.log`):

```text
(fail) ... the hand tree stamps: roots carry no tree_parent and nested rows carry their tree parent
(fail) ... the flat ## Page Inventory form is refused, naming the tree form
  Expected to contain: "## Page Hierarchy"
  Received: "error: Module not found \".../arch-create-ia/scripts/stamp-page-plan.ts\"\n"
(fail) ... a flat ## Page Inventory beside a tree is refused too
(fail) ... rows with no ## Page Hierarchy heading are refused, never read as root rows
(fail) ... an empty prefix outside ## Page Hierarchy is no root row
(fail) ... a row whose prefix carries no tree branch is refused, naming the row
(fail) ... a nested row with no row above it is refused
 0 pass
 7 fail
```

### Criterion 5: page-planner reads the plan through `page_plan_path`

Read by the reviewing seat in these files: `design-create-compositions/subroutines/prep/page-planner.md` (frontmatter, Input table, Step 1 and Step 2), `design-create-compositions/SKILL.md` (website variant) and the three blueprints' `composition-maps-prep` step. `bun run framework:verify:cheap` (skills:scan) proves that the frontmatter parses. Nothing about how a model uses the input is proven.

### Criterion 6: the IA SKILL runs the stamp, and contracts lists the keys as stamped

Read by the reviewing seat: `arch-create-ia/SKILL.md` (the stamp step before the Page Plan Check) and `arch-create-ia/kit/contracts.md` "## Page Plan". The stamp's behavior is proven by criteria 1, 2 and 4. Whether a live session runs the step is not proven, because stage 4 is not re-recorded here.

## Credentials and checks

- The design names no credential. `akrogon status` shows no `Missing:` lines.
- The configured `cheap` check (typecheck, skills:scan, ...) stays the merge check. There is no `merge_checks` addition.
- There are no paid or live runs. The trace launcher and the capture drivers are not run.

## Test commit

Committed as `c8a49b4df` on `page-plan-carries-identity`.

The commit adds the new file `.claude/hooks/tests/page-identity.test.ts`. It edits no existing test file, so it needs no `Test-Change` trailer. U2's edits to the five existing test files carry the trailer when U2 commits them.

## Implementation notes (2026-11-19)

- IN1 (refines D12, U2): workers write and edit no test (implement-issue). So U2 is split. The worker (`implementation/brief-2.md`) owns U2's product paths and the trace script. A migrates the existing test files of D12 itself, after the worker lands: `ia-spine.test.ts`, `url-rule.test.ts`, `map-unit-types.test.ts`, `keyword-duplicates.test.ts` and `keyword-intent.test.ts`. A commits them separately, each with a `Test-Change:` trailer citing the brief line the old expectation contradicts. That line is criterion 3 (tests that fed flat IAs move to tree plus stamped plan) or criterion 4 (the flat form is refused). The owned paths and waves are unchanged.
- IN2 (refresh): main moved from `1b553644e` to `a8cf0aa87` (status-pages-get-a-writer). SECONDARY now maps to custom-page, and `map-unit-types.test.ts` gained flat `## Page Inventory` cases. Those cases are part of IN1's migration. No locked decision changes.
- IN3 (refines D4, U2): D4 as planned closes an import cycle. The chain is keyword-research.ts → business-facts.ts:6 → map-unit-types.ts → ia-plan.ts → competition-reads.ts → keyword-research.ts. It throws `ReferenceError: Cannot access 'object' before initialization` in every entry point that loads keyword-research first, including the stamp CLI. This was reported by the U2 worker with an import matrix. Fix: the unit-type rule tables move into `.claude/skills/write-content/scripts/unit-type-rules.ts`, which imports nothing. That covers `UnitType`, `ScopeLabel`, `UrlRule`, `TypeRule`, `URL_RULES`, `TYPE_RULES` and `PAGE_TYPES`. `business-facts.ts` imports `PAGE_TYPES` from there. `map-unit-types.ts` imports the tables and re-exports `PAGE_TYPES`. The `PAGE_TYPES` values and order are unchanged. U2 also owns `business-facts.ts` and the new module. A dynamic import in the CLI was rejected, because it hides the cycle instead of removing it.
- IN4 (2026-11-19, check.repair): Criterion 6's write-then-stamp step also applies inside the targeted route before its own plan check, including keyword repairs. The design's page identity points 3 and 5 and criteria 3 and 5 require the composition-spine recorder's writer and planner handoffs to use stamped seed plans, including the stage-2 recapture path. These are local seed and handoff changes for existing captures.
