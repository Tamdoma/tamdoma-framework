# Plan: canonical-list-binding

## Goal

A `binding.props.<prop>` value `{ "projection": "<name>" }` is a third kind of the shared parser `propBinding`, beside `ref` and `literal`. One projection exists: `office-towns`, built by script from the stamped `page-plan.yaml` — the `geo_area` routes of the page's office in plan order, without the page's own town, each as `{ title: <name>, href: <route> }`. The plan reaches the derivation through one optional `--page-plan` flag on `extract-template-family.ts`, `derive-page-data.ts` and `build-entry.ts`; the derivation writes the built list into the page data at the bound prop. Scripts only: the contract text, `propsSource` removal and the model-facing passing of the plan belong to composition-contract-by-prop.

## Committed context (verified on this worktree, leaf base bc8ea67550)

- `.claude/skills/_shared/libraries/binding-resolution/index.js`: `propBinding` returns `{ kind: 'ref', refs }` or `{ kind: 'literal', value }`; a `{ projection }` object today falls to literal. `resolvePropValue` iterates `bound.refs` for any non-literal — a projection kind would crash there without a guard. Consumers `candidate-binding.js` (design-create-compositions), `section-contract.js` (`propTargetedProps`, `shownFieldErrors`) and `check-extracted-entries.js` all branch on `kind === 'ref'` before touching `refs`, so an early no-value return for the projection kind keeps them working (design correction 4).
- `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts`: `deriveBoundEntry` phase 0 classifies bound props with `propBinding(raw)`; literals write verbatim at the end; `shownErrors` reports `SECTION_FIELD_EMPTY` for a shown field whose value is blank — `valueBlank` of a one-key object is false today, which is why check-mode projection sections pass vacuously at base. `DeriveContext` carries `page, pageKind, file, role, cid, sectionById, misfits, reported`.
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`: `normalizeRoute` (local, line ~232) lowercases, strips hash, leading slash, trailing slashes. `derivePage` receives `check` and `pageKind`; the extractor's required-flag block lives in `parseArgs`; write mode requires `--out --site-media-map --component-map`; `--check` passes no fold inputs. `check-review-edit.ts deriveWebsiteFindings` spawns the extractor with `--check` and no extra flags, which stays valid (design correction 4).
- `.claude/skills/dev-build-astro/scripts/derive-page-data.ts` forwards shared flags into each `extract-template-family.ts` spawn through `runExtract`; `build-entry.ts` chains media publish → derivation → CSP compile → `npm run build` on the website lane (both `--writer-content` and `--compositions` bound).
- The stamped Buffalo plan `.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/page-plan.yaml` holds 25 `geo_area` routes over offices `buffalo-ny`, `niagara-falls-ny`, `sanborn-ny` and no `geo_service` entries (readiness proof). Each geo entry carries `route`, `name`, `office`, `area`. `arch-create-ia/scripts/ia-plan.ts` `GEO_SERVICE_AREA` guarantees a `geo_service` entry has a `geo_area` entry of the same `office` and `area`.
- `kit/section-content.ts` `normalizeItem` rewrites only string items and records carrying `content`/`blocks`; a `{ title, href }` record is stable, so built items pass the `ITEM_NOT_NORMALIZED` gate without grammar involvement.
- Test paths: `.claude/hooks/tests/*.test.ts` run inside `hooks:selftest` (merge verify). The extractor spawns cost ~140ms each (fixture-runner scale). `page-data-build-entry.test.ts` runs real `astro build`s over symlinked-node_modules scratch projects and passed 17/17 at base (readiness proof).

## Open-for-the-plan answers

- **Projection name: `office-towns`.** Kebab-case, matching the dataSource projection naming convention (`county-grouped-cities`); names the list the brief calls the office town list.
- **Page plan flag: `--page-plan <path>`** on `extract-template-family.ts`, `derive-page-data.ts` and `build-entry.ts`, optional everywhere. The model-facing input key `page_plan_path` is composition-contract-by-prop's scope; this leaf owns only the script flags.

## Decisions

### D1 — the projection kind in the shared parser

`propBinding` returns `{ kind: 'projection', projection: value.projection }` when the value is a non-array object carrying `projection` as a string, checked after the `ref` branches (a `ref` present at all means the ref branch matches first — the dual-key combination is refused in the derivation, D4) and before the `literal` fallback. A non-string `projection` is not the kind and falls to literal. `resolvePropValue` returns `{ value: undefined, units: [], dangling: [] }` for the projection kind and never throws: the consumers that call it in a loop keep working unchanged (design correction 4). The TypeScript cast unions in `derive.ts` and `extract-template-family.ts` gain the projection variant.

### D2 — the builder module

New `.claude/skills/dev-build-astro/scripts/lib/page-data/projections.ts`:

- `normalizeRoute(route)` — moved here verbatim from `extract-template-family.ts`, which imports it back (dedupe, no behavior change).
- `buildOfficeTownList(routes, pageRoute): { title: string; href: string }[] | null`:
  1. Normalize `pageRoute` and each entry's `route`; find the plan entry whose normalized route equals the page's. No match → `null`.
  2. Matched entry's `page_role` is neither `geo_area` nor `geo_service` → `null`.
  3. Members: plan entries with `page_role === 'geo_area'` and `office` equal to the page entry's `office`, in plan order, minus every member sharing the page entry's `office` **and** `area` (the own-town exclusion: for a `geo_area` page that is itself; for a `geo_service` page the `GEO_SERVICE_AREA`-guaranteed `geo_area` entry of the same office and area — design correction 3).
  4. Items are `{ title: entry.name, href: entry.route }` with the plan's verbatim strings, exactly those two keys.
- `PROJECTION_BUILDERS: Record<string, builder>` holding `'office-towns'`, the registry the unknown-name refusal reads.
- `PlanRouteEntry` type: `route`, `name`, `page_role`, optional `office`, `area` (the keys the builder reads).

### D3 — the `--page-plan` flag chain

- `extract-template-family.ts`: optional `--page-plan <path>`; when bound the file must exist and parse as YAML with a `routes` array, else `INVALID_INPUT` halt (input validation, not a criterion refusal). Parsed once; the routes array flows into `derivePage`, which passes `check`, the page plan and the page's normalized route into `DeriveContext` per member. Forwarded invocations from `derive-page-data.ts` (all template/custom sets) carry it identically; `--kind secondary`/`--kind status` runs ignore it (no binding.props).
- `derive-page-data.ts`: optional `--page-plan`, forwarded into every extract spawn when bound.
- `build-entry.ts`: optional `--page-plan`, forwarded to the derivation as `--page-plan` when bound. No forwarding defaults anywhere: a projection-bound page without the input is the per-page write-mode refusal (D4), not a silent skip and not a family-level halt, because the refusal must name the page, section and prop.

### D4 — derivation wiring in derive.ts

`DeriveContext` gains `check: boolean`, `pagePlan: PlanRouteEntry[] | undefined`, `pageRoute: string | undefined` (normalized). In `deriveBoundEntry` phase 0, for every bound prop whose **raw** value (before `propBinding`) is an object carrying `projection` as a string:

1. **PROJECTION_DUAL_KEY** — the raw value also carries `ref` or `literal` (design correction 5: reads the raw value before `propBinding`, in both modes).
2. **PROJECTION_UNKNOWN** — the name is not in `PROJECTION_BUILDERS` (both modes).
3. Write mode only: **PROJECTION_PLAN_MISSING** — `ctx.pagePlan` undefined; **PROJECTION_ROUTE_UNMATCHED** — `buildOfficeTownList` returns `null` for `ctx.pageRoute`.

Each reports through `report(ctx, code, unit, detail)` with the detail carrying the prop name (plus the unknown name for PROJECTION_UNKNOWN), so the emitted `PAGE_DATA_MISFIT <code> <page> <file>:<line> <section> <detail>` line names page, section and prop as the criterion requires. Any misfit already makes `derivePage` discard the member's data, so a refused page writes no file. Refused props never build.

Phase order: classification happens in phase 0 beside the existing ref/literal classification; the prop takes part in no claiming phase (no `refs`). The built items write into `values` at the end where literals write verbatim, in write mode only, so `orderedValues` emits them in binding.props declaration order. In check mode nothing writes and nothing builds (design correction 5).

### D5 — shownErrors coverage

`shownErrors` skips a field whose binding is the projection kind when `ctx.check` is true: the shown projection-bound prop counts as covered in check mode (the criterion's exact wording). In write mode the existing rules stand: `valueBlank` of the built array decides, and a legitimately empty list reports `SECTION_FIELD_EMPTY` — the standing rule continuation, not a new refusal. The skip sits before the ref-kind branch using the raw prop value, since `values[field]` in check mode is undefined for projections.

### D6 — out of scope, pinned

`checkBinding`'s own handling of the projection kind and its half of the dual-key read, `validateGeoSurface`/`GEO_PROJECTIONS` (Rule 18), Rule 13/Rule 16 removal, `propsSource` removal, the subroutine and blueprint text passing `page_plan_path` — all composition-contract-by-prop (design corrections 4–5). `normalizeContentAuthority` needs no change: it already accepts a writer section whose `binding.props` holds a projection (kind `writer` from `content_mapping`/`content_source`, sources and consumer ID unchanged — design correction 4).

### D7 — usage headers

The three scripts' header usage blocks gain the `--page-plan` line as part of their edits (lesson 2026-09-18: CLI usage strings track flag semantics). No other doc changes — see the docs checklist.

## Interfaces

- `binding.props.<prop>` value `{ "projection": "office-towns" }` → derived `sections.<consumer>.<prop>` is an array of `{ title, href }`.
- `DeriveContext` extension: `check: boolean; pagePlan: PlanRouteEntry[] | undefined; pageRoute: string | undefined`.
- `projections.ts` exports: `normalizeRoute`, `buildOfficeTownList`, `PROJECTION_BUILDERS`, `PlanRouteEntry`.
- Misfit codes: `PROJECTION_DUAL_KEY`, `PROJECTION_UNKNOWN`, `PROJECTION_PLAN_MISSING`, `PROJECTION_ROUTE_UNMATCHED`, all emitted in the existing `PAGE_DATA_MISFIT` shape.
- `propBinding` return union gains `{ kind: 'projection', projection: string }`; `resolvePropValue` resolves it to `{ value: undefined, units: [], dangling: [] }`.

## Criterion-to-proof map

| Criterion | Observation | Command | Size / rerun trigger |
|---|---|---|---|
| 1 — buffalo geo_area lists | `buildOfficeTownList` over the committed ia-spine plan: before — module absent; after — for each of the 25 geo_area routes the list deep-equals the same-office others in plan order, exact `{title, href}` keys. Catches wrong member set, wrong order, dropped self-exclusion, mutated verbatim fields. | `bun test ./.claude/hooks/tests/projection-builder.test.ts` | seconds. Rerun on any change to projections.ts or the plan fixture. |
| 2 — geo_service list | same command: hand-built plan with a geo_service entry; before — module absent; after — the list equals the geo_area routes of its office without the same office+area entry. Catches `tree_parent`-style or route-based exclusion instead of the office+area rule. | same | same |
| 3 — related-links derivation + refusals | extractor CLI over a hand-built fixture project: before — `items` binds as the literal `{projection}` object and nothing refuses (exit 0); after — data holds writer heading/intro plus built items, each refusal exits non-zero naming page, section, prop in both modes (write-only for plan-missing/unmatched), and the refused page writes no file. Catches literal fallback leakage, missing dual-key raw read, write/check mode confusion, swallowed misfits. | `bun test ./.claude/hooks/tests/projection-extraction.test.ts --timeout 60000` | seconds. Rerun on any change to derive.ts, extract-template-family.ts, binding-resolution. |
| 4 — build-entry forwarding | real `build-entry.ts` run over the fixture project (symlinked astro, real `map` command, sharp pool — the file's existing harness): before — the flag is silently ignored and `items` is the literal object; after — entry exits 0 and `service/plumbing.json` + `service/drains.json` hold the built items end-to-end through derive-page-data and extract-template-family. Catches broken forwarding at either hop and geo_service matching in the real chain. | `bun test ./.claude/hooks/tests/page-data-build-entry.test.ts` | minutes (real astro builds). Rerun on any change to build-entry.ts, derive-page-data.ts, extract-template-family.ts. |

No paid or model stage anywhere: every proof is a local script invocation; standing-design's recorded-output rule and grant budgets do not apply. No slow-run restart boundaries needed. `akrogon verify` (configured `checks`: `bun run framework:verify:cheap`) runs at implement end on the committed head per lifecycle; the merge gate's `framework:verify` runs `hooks:selftest`, which includes all three proof files. Regression surfaces for the shared-parser change (candidate-binding, section-contract, check-extracted-entries suites, composition-spine) are covered by the merge verify; the change is additive — existing kinds' behavior is untouched.

## Red evidence at planning (run through `akrogon run-check`, logs kept)

- `check plan-red-builder: 1` — `bun test ./.claude/hooks/tests/projection-builder.test.ts`: 0 pass, module-not-found for `scripts/lib/page-data/projections.ts` — the missing builder. Log `implementation/check-plan-red-builder-1795619537959-2725512.log`.
- `check plan-red-extraction: 1` — `bun test ./.claude/hooks/tests/projection-extraction.test.ts --timeout 60000`: 2 pass, 9 fail. Failures: pass-case `items` is the literal object `{projection: 'office-towns'}` instead of the built list; every write-mode refusal exits 0 or misses the `PROJECTION_*` tokens; check-mode refusals exit 0 (`DERIVED service/alden`). The two passes are the correct-at-base behaviors: check mode with no plan passes (today vacuously, because the literal object is non-blank — recorded as a known base-green guard, not a discriminating red-first test) and write-mode-only refusals pass in check mode (correct behavior both before and after). Log `implementation/check-plan-red-extraction-1795619542959-2725842.log`.
- `check plan-red-build-entry: 1` — `bun test ./.claude/hooks/tests/page-data-build-entry.test.ts -t "criterion 4"`: 1 fail. The whole chain ran green at base (entry exit 0, extraction succeeds) and `data.sections.related.items` is the literal object `{ projection: 'office-towns' }` instead of the built `[{ title: 'Rye', href: '/service-areas/rye' }]` — the flag is ignored and no refusal fires. Log `implementation/check-plan-red-build-entry-1795619549790-2726780.log`.

The tests are committed on the leaf branch (`test: canonical-list-binding criterion proofs, red before implementation`) before any product code.

## Condition-trace cases (conditions the criteria state, decisions that could break them)

| Condition | Decision | Case or traced reason |
|---|---|---|
| Plan order preserved in the list | D2 member traversal | C1 test deep-equals arrays in plan order; a wrong-order or sorted build fails the equality |
| Own town excluded, other-office towns excluded, geo_service entries never members | D2 membership/exclusion | C1: buffalo per-route equality computes the expectation independently in test code; C2: the geo_service test asserts Beta's area entry dropped while Alpha/Gamma/Delta stay and the geo_service href never appears; the other-office `Far` entry never appears |
| Items are exactly `{title, href}` with the plan's verbatim strings | D2 item shape | `exactItems` asserts exact key sets; deep equality catches rewritten routes (normalization applies to matching only) |
| Dual key refused even though `propBinding` would parse the `ref` branch first | D4 raw read | `projection beside ref` refusal case fails at base for exactly this reason (exit 0); red-first log above |
| Write-mode-only refusals do not fire in check mode | D4 mode split | `write-mode-only refusals pass in check mode` case |
| Check-mode shown coverage counts projection items as covered | D5 | `check mode with no page plan passes` — base-green guard (recorded); its discriminating power arrives with the implementation, because before it the literal object is non-blank and after it `values.items` is undefined, so any regression in the D5 skip turns this test red |
| Refused members write no file | D4 + existing derivePage misfit rule | every write-mode refusal case asserts the data file is absent |
| The no-plan refusal is per page, not a family halt | D3 | `no page plan input` case asserts the `PAGE_DATA_MISFIT` line naming the page instead of an `INVALID_INPUT` halt |
| `--page-plan` absence stays legal for non-projection pages | D3 | existing suites unchanged: every current extractor, build-entry and check-review-edit invocation carries no `--page-plan` and none binds a projection; the merge verify exercises them |

Red evidence for a deliberately introduced violation (temporary edits) is not applicable at planning: the decisions' violating code does not exist yet — each case is shown red for the missing behavior in the logs above, per the plan-pass rule.

## Waves

**Wave 1 — U1: shared parser.** Owns `.claude/skills/_shared/libraries/binding-resolution/index.js` (D1). Interfaces pinned above; nothing else edits this file. No shared test resource; the parser's regression evidence is the pre-committed extraction tests plus the existing suites in the merge verify.

**Wave 1 — U2: builder and derivation.** Owns `.claude/skills/dev-build-astro/scripts/lib/page-data/projections.ts` (new, D2) and `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts` (D4, D5). Disjoint paths with U1; the projection-kind union member it compiles against is pinned in this plan, so neither unit blocks the other's edit.

**Wave 2 — U3: flag chain.** Owns `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`, `.claude/skills/dev-build-astro/scripts/derive-page-data.ts`, `.claude/skills/dev-build-astro/scripts/build-entry.ts` (D3, D7, the TS cast extension in the extractor). Depends on wave 1: `derivePage` passes the new `DeriveContext` fields into U2's derive functions and the extraction fixtures exercise U1's kind end-to-end, so this unit lands after the wave-1 units.

Wave 1 holds two units with disjoint paths, no shared test resource and no dependency on each other, so this is not a serial-solo run. U3 is alone in wave 2 because its proofs integrate U1+U2.

## Test execution at implementation

Tests are already written and committed (planning). Workers write and edit no test. Targeted proofs per unit: U1/U2 — `bun test ./.claude/hooks/tests/projection-builder.test.ts ./.claude/hooks/tests/projection-extraction.test.ts --timeout 60000`; U3 — those plus `bun test ./.claude/hooks/tests/page-data-build-entry.test.ts -t "criterion 4"` while iterating, with the whole file as the criterion-4 proof at implement end.

## Affected docs checklist

- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` usage header — gains `--page-plan` (part of the script edit).
- `.claude/skills/dev-build-astro/scripts/derive-page-data.ts` usage header — gains `--page-plan` (part of the script edit).
- `.claude/skills/dev-build-astro/scripts/build-entry.ts` usage header — gains `--page-plan` (part of the script edit).

No agent or human doc is otherwise affected: grep over `.claude/skills/**/*.md`, `.claude/guides`, `docs`, `.claude/README.md` and `.claude/agents` finds no doc referencing `propBinding` or `binding-resolution`, and every doc that names `extract-template-family`/`derive-page-data`/`build-entry` as invocation text is pinned to composition-contract-by-prop by design correction 5.

## Limitations

- The check-mode coverage proof (`check mode with no page plan passes`) is green at base for a vacuous reason (the literal object is non-blank); it discriminates only after implementation. Recorded per the honesty rule; no base-red is achievable without pre-implementing the projection kind, because the base never treats the prop as blank or refused.
- `shownErrors` in write mode keeps the standing blank rule: a projection that legitimately builds an empty list reports `SECTION_FIELD_EMPTY`. The criteria never require an empty list to pass; noted as a known semantic, not a defect.
- A `geo_service` page whose `GEO_SERVICE_AREA`-guaranteed `geo_area` entry is missing gets no exclusion (same members as the area itself would); upstream invariant, never a refusal.
- Secondary and status page kinds ignore the flag; a projection binding in their inputs has no meaning and no refusal, since they never derive binding.props.

## Operator blockers

None. `akrogon status canonical-list-binding` shows `env_names: []` and no `Missing:` lines; no paid or live operation is planned.

## Read-first list

1. `.claude/skills/_shared/libraries/binding-resolution/index.js` — `propBinding`, `resolvePropValue`, the ref branches the projection check orders behind.
2. `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts` — `deriveBoundEntry` phase 0, the literal-write tail, `shownErrors`, `DeriveContext`.
3. `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — `parseArgs`, `normalizeRoute`, `derivePage`, the deriveCtx construction.
4. `.claude/skills/dev-build-astro/scripts/derive-page-data.ts` — `runExtract` shared-flag forwarding.
5. `.claude/skills/dev-build-astro/scripts/build-entry.ts` — the website-lane derivation invocation.
6. `.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/page-plan.yaml` — the stamped plan shape (`route`, `name`, `page_role`, `office`, `area`).
7. `.claude/skills/dev-build-astro/kit/section-content.ts` `normalizeItem` — the stability contract items must satisfy.
8. `.claude/skills/dev-build-astro/scripts/lib/composition/canonical-data-source.js` — the kebab-case projection naming convention (naming reference only; the prop projection is not a dataSource).
9. `learnings/LESSONS.md` — applied lessons: `bun test` paths need the `./` prefix; `Test-Change` trailers cite each touched test path on its own line; leaf artifacts live in the registered checkout's issues tree, never the worktree.

## Verification scenario (concrete)

`pass-projection` fixture: writer page `alden` (`/services/alden`) with `<!-- section: related -->` `## Nearby Towns` + one intro paragraph; composition binding `heading`/`intro` by ref and `items` to `{ projection: 'office-towns' }`; plan entries Alpha/Beta/Gamma/Alden all `geo_area` of office `metro` in that order. Write mode produces `sections.related` = heading `Nearby Towns`, intro verbatim, items `[{title: 'Alpha', href: '/locations/metro/alpha'}, {title: 'Beta', …}, {title: 'Gamma', …}]` — Alden itself missing, order preserved. The same run with `projection` renamed `county-cities` exits non-zero naming `alden`, `related`, `items`; the same run without `--page-plan` fails the same way in write mode and passes in check mode.

## Implementation notes

2026-11-25 (implement A): no implementation-only constraint beyond the plan was found; no model-choice reading applies (scripts only, no model stage). One planner error corrected under the first test exception: `.claude/hooks/tests/projection-builder.test.ts`'s import specifier `'../../.claude/skills/...'` resolves to a nonexistent nested path, so the planned test could never import the builder; corrected to `'../../skills/...'` (sibling-test convention) in commit 216e21646 with the `Test-Change` trailer, no expectation changed. Caught by the U2 worker before its first verification run.
