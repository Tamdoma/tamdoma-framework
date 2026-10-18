# Plan: landing-composition

Slot A synthesis (`debate: no` — direct synthesis from brief + design; no positions/rebuttals exist).

## Decisions

- **D1 — Three composition phases in the landing blueprint, website topology.** `advertising-landing-page.md` frontmatter replaces `composition-maps` (`design-create-compositions`, `route: prep`) with `composition-maps-prep` (`design-create-compositions`, `route: prep`) → `composition-maps` (`design-compose-batch`, `parallelizable: true`) → `composition-maps-finalize` (`design-create-compositions`, `route: finalize`). The gates PCC-LAND-012/013/026, IPW-LAND-001, SCA-LAND-001 keep their producer/direction rows: `composition-maps` stays the artifact phase; the prep-first gate row at :1423 (`design-components-impeccable-audit` → `composition-maps`) repoints to `composition-maps-prep` because that is the phase the audited component map feeds. Phase-table row :390 and prose Phase 3d (:747-774) gain the same split and rename `landing-page-variants.md` out of inputs (variant chain exclusion from landing-source); `_composition-notes.md` moves to `output_path` root (validator contract).
- **D2 — Landing inputs are variants, `blueprint` is the discriminator.** `prep/page-planner.md` `inputs:` becomes: required `component_map`, `offer_slug`; optional `mockup_path`; variants — `when: blueprint: [advertising-landing-page]` requires `landing_copy_path`; `when: blueprint: [local-business-website, ecommerce-website, national-brand-website]` requires `ia_path`, `content_path`. `finalize/composition-validator.md` `inputs:` becomes: required `output_path`, `component_map`, `design_system_path`; optional `unit_specs_path`, `component_root`; variants — landing requires `landing_copy_path`, `offer_slug`; website requires `ia_path`, `content_path`. `variants[].when` matches `handoff.blueprint` (admission `variantConditionMatches` / draft `activeRequiredEntries`), so this is a contract-only change — no resolver code touched. `offer_slug` resolves from `blueprint_bindings`; `output_path` from the phase `inputs:` row (added on all three landing phases).
- **D3 — `landing_copy_path` becomes a produced key.** `write-draft-landing-copy/SKILL.md` gains `produces: landing_copy_path` (pattern `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/`, format `directory`); `bun run generate:deps` regenerates `skill-dependencies.yaml` (preserves existing `note`/`prerequisite`/`fallback_option`; D9's stale note stays for producer-walk-check).
- **D4 — Shared route function answers "Open for the plan".** New `.claude/skills/_shared/scripts/offer-routes.ts` exports `offerRoutes(slug, variants): { routes, optional_routes, sitemap_urls }`, the verbatim route arrays from `reserve-offer.ts:72-80` (`variantRoutes`, `routes`, `optional_routes`, `sitemap_urls`). `reserve-offer.ts buildEntry` calls it — same values written as before. The checker and `family-membership.ts` `require()`/`import` the shared path; no cross-skill relative path for the new function (`.js` callers name the `.ts` extension, the `log-facts.ts` precedent).
- **D5 — One census adapter shape, three consumers.** Census mode is `--landing-census <dir> --offer-slug <slug>` on `family-membership.ts check` (mutually exclusive with `--writer-manifest`; `--secondary` rejected in this mode). Internally: `readLandingCensus(dir)` → `WriterManifest { dir: <dir>, units }` with `unit_id` = file stem (`landing-page`, `disclaimer`, `privacy-policy`), `path` = census file name, `route` = `offerRoutes(slug)` base `/disclaimer`/`/privacy`; `secondaryUnitIds` derived from `census.legalPages` stems. `LandingCensusError` propagates as the CLI's named halt — never a finding list.
- **D6 — Checker census input.** `check-candidate-bindings.js` gains `--landing-census <dir> --offer-slug <slug>` (both required together, `ia_path` must be `-`). Census mode: `knownRoutes` = `offerRoutes(slug).routes` + `optional_routes`; `writerPages` keyed by file stem with `route` bound (`landing-page`→`/<slug>`, `disclaimer`→`/<slug>/disclaimer`, `privacy-policy`→`/<slug>/privacy`); `normalizedSources` for the base file = one source per `##` heading block keyed by the kebab-cased census `sections[]` name in sequence order (census stays section authority; heading blocks are the markdown). Legal files keep heading-only sources for fragments. Census presence is the explicit flag, never title sniffing (`isLandingCopyMarkdown` unchanged).
- **D7 — Planner reads the census, plans CUSTOM + SECONDARY only.** Under the landing variant `prep/page-planner.md` runs `readLandingCensus` on `landing_copy_path`: `custom_pages.pages` = `[{slug: 'landing-page', url: /<offer_slug>, content_file: 'landing-page.md'}]`, `secondary_pages.pages` = `[disclaimer, privacy-policy]` (SECONDARY), `template_types.count: 0`, one batch `[landing-page]`, one manifest `custom` unit (`content_files: [<landing_copy_path>/landing-page.md]`, `members: null`, `wireframe_path: null`, `mockup_path` null when unbound). Composer `content_source`/`binding.sources` use the kebab-cased census section names. `family-membership.ts` census mode feeds extraction prep (`compute-content-batch-assignments.md` `landing_copy_path` variant + offer_dir rules unchanged).
- **D8 — Live run: three-stage landing capture.** `composition-spine/scripts/capture-landing-composition.ts` drives `captureStage` per `capture-finalize.ts`: stages recorded landing copy (`client-voice-spine/landing/happy`, consumed copy named in `meta.json` as `consumed_copy_recording`), recorded `declared-surfaces` components map + design-system tokens, `bindings: {offer_slug: 'offer-a'}`; runs prep session → `batch-lane create` + one `design-compose-batch` session + `batch-lane sync` → finalize session; records `prep/`, `compose/`, `finalize/` dirs + `meta.json` under `recordings/landing/`. Basis: session timeout 1,800,000 ms; restart boundary is "re-run the script". System-rule-5 basis: the planner procedure changed, so the fresh run is required.
- **D9 — Boundary notes kept honest.** (a) `landing_copy_path`'s `prerequisite: wireframes_path` in deps YAML is ignored by `resolveDependencyEntry` (candidates only); left for producer-walk-check. (b) `page-composition.md`'s `content_path`/`ia_path` manifest entries stay — batch workers read `work.items`, never handoff inputs; catalog tables note the landing units. (c) `composition-spine/family` stays the website good case untouched.
- **D10 — Serial shape.** Wave 1 = the three script/lib edits (disjoint paths); Wave 2 = the three doc/blueprint/contract edits + blueprint split (page-planner, validator, extraction-prep, SKILL.md catalog, blueprint YAML) — independent of Wave 1 at file level but drafted-admission needs the contract first; Wave 3 = capture driver + `readLandingCensus` re-export helper file if needed (none planned — the checker requires `landing-census.ts` directly); Wave 4 = one live recording run; Wave 5 = replay assertions green. Waves: W1 {U1 routes, U2 family, U3 checker} → W2 {U4 contracts+blueprint, U5 deps, U6 docs} → W3 {U7 driver} → W4 {U8 recording} → W5 {U9 replay green}. Waves 1-2 hold 3 units each (disjoint files, no shared test resource); W3-W5 hold one unit each.

## Read-first paths

- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` — landing route contract + planner procedure (`inputs:` :6-27, Output yaml, manifest contract :159-197).
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — `inputs:` :10-36, Gate 0 :63-67, Gate 1, Gate 11 :290-302, Gate 12/13 :305-327.
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — argv :178-215, `writerPages`/`writerRoutes`/`fragments` build :315-345, `normalizedSections` :348-380.
- `.claude/skills/_shared/scripts/family-membership.ts` — `resolveFamilies`, `loadWriterManifest`/`loadSecondary`, `check` flags :49-75, usage.
- `.claude/skills/_shared/libraries/landing-census.ts` — `readLandingCensus`, `LandingCensusError`, `LandingCensus` shape.
- `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` — `buildEntry` :72-80, `OfferEntry`.
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` — family rule consumption :83-95, offer-scoped rules.
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — phase frontmatter :104-115, gates :1423-1450, Phase 3d prose :747-774.
- `.claude/workspaces/website/blueprints/local-business-website.md` — three-phase composition topology :111-124.
- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture-finalize.ts` — driver template (stageArtifacts, `captureStage`, `writeRecording`).
- `.claude/workflow/scripts/lib/phase-capture.ts` — `captureStage`, `StageSpec`, `CaptureTarget.bindings`, `writeSpecRoots`.
- `.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/` — recorded landing copy consumed by the live run.
- `.claude/hooks/tests/fixtures/declared-surfaces/recordings/{components,design-system}/output/` — recorded `_component-map.json` (unbuilt entries) + `tokens.yaml`.
- `.claude/hooks/tests/receiving-contract-draft.test.ts` — draft+admission harness style; `.claude/hooks/tests/family-resolver.test.ts` — CLI spawn style.
- `issues/open/blueprint-walk/receiving-contract-draft/receiving-contract-draft/plan.md`, `.../landing-copy-sequence/landing-copy-sequence/plan.md`, `.../phase-capture/phase-capture/plan.md` — shape precedent.

## Interfaces

- `offerRoutes(slug: string, variants: string[]): { routes: string[]; optional_routes: string[]; sitemap_urls: string[] }` — `_shared/scripts/offer-routes.ts`; consumed by `reserve-offer.ts`, `check-candidate-bindings.js`, `family-membership.ts`.
- `family-membership.ts check --compositions <dir> --landing-census <dir> --offer-slug <slug>` — census mode; `--writer-manifest`/`--secondary` exclusive with it.
- `check-candidate-bindings.js <composition> <content_root> <map> <asset_root> - --landing-census <dir> --offer-slug <slug>` — census mode; `ia_path` positional is `-`.
- `readLandingCensus(dir): LandingCensus` — consumed unchanged by the adapter and the checker.
- Input keys (landing): `landing_copy_path` (producer `write-draft-landing-copy`), `offer_slug` (blueprint binding), `output_path`, `component_map`, `design_system_path`, optional `mockup_path`, `component_root`.
- Recording: `composition-spine/recordings/landing/{meta.json, prep/, compose/, finalize/}`; `meta.consumed_copy_recording: 'client-voice-spine/landing/happy'`.

## Checklist (waves)

### Wave 1 — code (three disjoint units)

| # | Unit | Paths |
|---|------|-------|
| U1 | `offerRoutes` + `reserve-offer` share | `.claude/skills/_shared/scripts/offer-routes.ts` (new), `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` |
| U2 | family census mode | `.claude/skills/_shared/scripts/family-membership.ts` |
| U3 | checker census mode | `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` |

### Wave 2 — contracts, declarations, docs (three disjoint units)

| # | Unit | Paths |
|---|------|-------|
| U4 | receiving contracts + blueprint split | `subroutines/prep/page-planner.md`, `subroutines/finalize/composition-validator.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` |
| U5 | producer declaration | `.claude/skills/write-draft-landing-copy/SKILL.md` (`produces: landing_copy_path`), `.claude/workflow/skill-dependencies.yaml` (regenerate) |
| U6 | extraction prep + SKILL.md surfaces | `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (landing_copy_path variant), `.claude/skills/design-create-compositions/SKILL.md` (routes/input catalog for landing), `.claude/skills/design-create-compositions/subroutines/build/page-composition.md` (entry inputs note: census section ids for landing units) |

### Wave 3 — capture driver (one unit)

| # | Unit | Paths |
|---|------|-------|
| U7 | landing capture driver | `.claude/hooks/tests/fixtures/composition-spine/scripts/capture-landing-composition.ts` (new) |

### Wave 4 — live recording (one unit)

| # | Unit | Paths |
|---|------|-------|
| U8 | three-stage landing recording | `.claude/hooks/tests/fixtures/composition-spine/recordings/landing/` (new tree) |

### Wave 5 — replay green (one unit)

| # | Unit | Paths |
|---|------|-------|
| U9 | replay + README | `recordings/README.md` (landing section); `composition-spine.test.ts` landing describe flips green (assertion file owned at plan time, not edited here) |

## Docs

- `advertising-landing-page.md` — phase split + Phase 3d prose input/output lists (leaf-owned contract).
- `page-planner.md`, `composition-validator.md`, `compute-content-batch-assignments.md`, `page-composition.md`, `design-create-compositions/SKILL.md`, `write-draft-landing-copy/SKILL.md` — contract/doc edits in scope.
- `recordings/README.md` — landing recording section.
- No other agent or human doc affected (check-candidate-bindings usage header updates in-file; `docs/` index unchanged — no new area).

## Verification (per done-criterion)

| # | Criterion | Proof observation | Command | Size | Rerun trigger |
|---|-----------|-------------------|---------|------|---------------|
| 1 | Landing drafts admit, no IA/writer manifest | `landing-composition.test.ts` criterion-1 describes: `draft()` RESOLVED with `landing_copy_path` bound, `ia_path`/`writer_content_path` absent, `validateHandoffSchema` errors `[]`; before: phases `composition-maps-prep`/`composition-maps-finalize` absent or `ia_path`/`content_path` MISSING → product failure: every landing composition run blocks at dispatch (#273). Red: phases missing + contract unchanged — check `lc-tests-red`: 1 `implementation/check-lc-tests-red-1792294298949-592561.log` | `akrogon run-check --name lc-tests -- bun test ./.claude/hooks/tests/landing-composition.test.ts` | seconds | contract/blueprint phase edit |
| 2 | Real run plans base CUSTOM + legal SECONDARY on offer routes; Gates 0,12 pass; names consumed copy | `recordings/landing/` captured by the driver: `plan.yaml` custom page `landing-page` @ `/offer-a`, secondaries `[disclaimer, privacy-policy]`; `_composition-notes.md` "Assignment check passed: YES", "All candidate bindings pass: YES"; `meta.consumed_copy_recording`. Red: recording absent — check `lc-replay-red`: 1 `implementation/check-lc-replay-red-1792294302210-593553.log` | `akrogon run-check --name lc-capture -- bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture-landing-composition.ts` then replay inside `bun test ./.claude/hooks/tests/composition-spine.test.ts` | ~minutes (3 skill sessions, basis 1,800,000 ms each) | planner/validator/blueprint/contract edit |
| 3 | Gate 12 resolves landing/legal links, fails broken link/fragment (synthetic) | criterion-3 describes: exit 0 on `/offer-a/privacy` + `#form-cta`; exit 1 + `unresolved-ref` on `/offer-a/no-such-page` and `/offer-a#no-such-fragment`. Red: flags unknown — same `lc-tests-red` log | same `lc-tests` command | seconds | checker census mode edit |
| 4 | Extraction family rule assigns landing pages from census (synthetic) | criterion-4: `family-membership.ts check --landing-census --offer-slug` → `{custom:[landing-page], secondary:[disclaimer,privacy-policy], families:{}}`. Red: usage error (mode absent) — same log | same | seconds | resolver census mode edit |
| 5 | Missing base page/sequence halts naming it (synthetic) | criterion-5: exit≠0 naming `landing-page.md` / `prep/section-sequence.md`. Red: usage error — same log | same | seconds | census reader/adapter edit |
| 6 | Reservation writes same routes (A) | criterion-6: `offerRoutes` arrays equal `reserveOffer` entry for same slug+variants (2 cases). Red: module absent — same log | same | seconds | route logic edit |
| 7 | Website composition (stage 2) + extraction unchanged | Existing suite stays green minus the new landing describe: `bun test ./.claude/hooks/tests/composition-spine.test.ts` + `./.claude/hooks/tests/family-*.test.ts` + `node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js`. Green at baseline except the 5 landing tests | `akrogon run-check --name lc-regress -- sh -c 'bun test ./.claude/hooks/tests/family-resolver.test.ts ./.claude/hooks/tests/family-membership-spine.test.ts ./.claude/hooks/tests/family-artifact.test.ts ./.claude/hooks/tests/family-secondary-conflicts.test.ts && node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js'` | minutes | any touched surface regresses |
| — | Leaf check | configured cheap check | `akrogon run-check --name cheap -- <checks.cheap>` | minutes | final before implement complete |

No `merge_checks` or whole-suite requirement added (brief names none). Tests committed red on the leaf branch before product code. Restart boundaries for the slow criterion-2 run: the driver deletes and rewrites `recordings/landing/` wholesale; a mid-stage failure re-runs the whole script.

## Risks / watch items

- R1: Census section names → kebab ids are positional vs `##` blocks; an executed file whose section order differs from `prep/section-sequence.md` pairs the wrong id to a block. Acceptable: sequence is the section authority and copy-execution writes that order; a real mismatch surfaces as `CONTENT_SOURCE_UNKNOWN`/binding findings at Gate 12/11.
- R2: `draft()` requires `parsedPhase` for `blueprintBindings` — blueprint phase split must land before drafts run (wave order).
- R3: The `composition-maps` phase name collides with the old `route: prep` phase; the rename (`composition-maps-prep`) keeps `composition-maps` as the artifact phase producer-walk-check's gate rows already name.
- R4: `mockup_path`/`component_root` unbound in the landing finalize — unbuilt map entries read no file (component-loader contract), so `component_root` absence never masks a Props read; recorded map is `needs-creation` throughout.
