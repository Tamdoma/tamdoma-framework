# Scout report: unit-outcomes / batch-lane extraction inventory

Worktree: /home/ivan/.akrogon/worktrees/framework/remove-agent-extraction (read-only, nothing modified).

## 0. Lane model established first (everything depends on it)

Two pipelines run `dev-extract-batch` today:

- **Website lane** (`.claude/workspaces/website/blueprints/local-business-website.md:170-171`): phase `development-data-extraction` -> `skill: dev-extract-batch`, scope `data-extraction`.
- **Landing lane** (`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:135-138`): same phase name, `skill: dev-extract-batch`, prep route `offer-data-extraction-prep` (`dev-build-astro/SKILL.md:259`).

Key asymmetry (`.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md`, frontmatter + Purpose):
- **Website lane emits the zero-unit form**: "derived pages get no page unit ... the assignments file and the manifest collapse to the zero-unit form (`batches: []`, `units: []`)". Website family/custom pages are derived by script (`extract-template-family.ts` / `derive-page-data.ts`), not agent-extracted. The website `dev-extract-batch` phase is already a no-op in production.
- **Offer (landing) lane keeps real agent extraction units** (`offer_slug` variant inputs, `landing_copy_path` census).

`dev-extract-batch` does NOT declare review reads (`.claude/skills/dev-extract-batch/SKILL.md:21-23`: reads create/repair only). So `review_only` extraction units can never be dispatched through batch-lane in production - `batch-lane-fixtures.test.ts:368` pins the refusal: "dev-extract-batch create refuses a review_only unit: the review lane is retired" (stderr `mode review not declared by dev-extract-batch`, line 390). The `extraction-review` kind in unit-outcomes is **proof/legacy-recordings-only machinery**, website-shaped, never reachable through the landing lane either.

No skill/subroutine in production emits `script_families`, `review_for`, or extraction `review_only` - grep across skills/subroutines finds zero outside tests/recordings. `review_only` is a declared mode only in `write-batch`, `write-satellite-batch`, `design-compose-batch`, `arch-template-build-batch` SKILL.md files (writer/composition/satellite review lanes, all kept).

## 1. unit-outcomes.ts / batch-lane.ts extraction cases

Files: `.claude/skills/_shared/scripts/unit-outcomes.ts` (1018 lines), `.claude/skills/_shared/scripts/batch-lane.ts` (1002 lines). `.claude/skills/_shared/scripts/batch-size-fit.ts` (194 lines) has zero extraction references - fully lane-generic.

### unit-outcomes.ts

- **L21** `export type UnitKind = 'ordinary' | 'extraction-review' | 'satellite-update' | 'rendered-review' | 'rendered-variety';` - the 'extraction-review' member is website-only (proof-only); the satellite kinds are satellite; 'ordinary' serves every lane incl. landing extraction.
- **L346-351** `kindFor`: `if (skill === 'dev-extract-batch' && unit?.review_only === true) return 'extraction-review';` (L347). **Website-only**: the dev-extract+review_only combination is production-unreachable for both lanes; landing extraction units are ordinary create/repair. Satellite disjuncts L348-350 are satellite, kept.
- **L390** `if ((kind === 'extraction-review' || kind === 'satellite-update' || ...) && artifactPath === null)` in `domainCheck` - shared branch shape; the 'extraction-review' disjunct is dead without the kind.
- **L410-423** `familyEvidence`: reads `manifestUnit?.review_for` (L415) + `assignments?.script_families` (L417) -> evidence.family/representative/sampled_scope. **Website-only**: script_families and review_for are extraction-family concepts with no production emitter; consumed only by unit tests and the extraction-review proof seed. Gated on review_only so satellite-update units without review_for pass through inert.
- **L425-458** `loadAssignments`: candidates `_content-batch-assignments.yaml` (L430) / `_batch-assignments.yaml` (L431) / assignments glob. Loader itself is shape-generic (satellite assignments share the filename pattern) but its ONLY consumer is familyEvidence - effectively website-only unless retained for satellite paths.
- **L522, L597** call sites inside `evaluateUnits`: `const assignments = loadAssignments(handoff, manifestDir)` and spread `...familyEvidence(manifestUnit, assignments, unitPath)`. Shared call sites, inert for non-review units.

Everything else in unit-outcomes.ts is lane-generic (ordinary units serve write-batch/design-compose-batch/dev-assemble-batch/dev-extract-batch landing create+repair) or satellite (`wasSatelliteWriter` L708-718, page-evidence re-check in `revisionsMatch` L727-799, satellite/rendered parsing L272-328, inputRevisionFor rendered hashing L332-344). **Deletion candidate: the 'extraction-review' kind member (L21), the kindFor disjunct (L347), familyEvidence + loadAssignments (L410-458) and their two call sites (L522, L597).** Nothing else in the file is website-extraction-specific. Note: landing extraction units evaluate as kind 'ordinary' - they need no special case at all.

### batch-lane.ts

Only one extraction-specific spot; the rest is lane-generic:

- **L542-544 comment + L558-559**: `// ... <output_path>/manifest.yaml is the lane manifest for assembly. Only extraction must not read it - page assembly owns the project-root manifest after prep.` and `if (manifestAbs === null && skill !== 'dev-extract-batch') { manifestAbs = outdirAbs + '/manifest.yaml'; }`. **Shared (landing + website), must survive**: the carve-out serves any dev-extract-batch repair joining schema_facts/source_paths from the lane manifest; landing still runs extraction repairs (`repairs_with: dev-extract-batch` at advertising-landing-page.md:157). Extraction-specific but NOT website-only.
- L36/L208 `extractFrontmatter` import/use - unrelated frontmatter parser, shared.

The `skill` parameter is a positional CLI arg everywhere else; write-batch, design-compose-batch, dev-assemble-batch and satellite workers flow through the same create/rewrite/repair/fit/reconcile/sync code with no extraction branches.

## 2. Importers of unit-outcomes and batch-lane (lane attribution)

### unit-outcomes importers (.claude, excl. node_modules)

Runtime/scripts:
- `.claude/hooks/infrastructure/verification-gates.ts` (~L38-40 require of requestIdFor/isUnitDispatch) - gate infra, shared, all lanes
- `.claude/hooks/infrastructure/residue-triage.ts` - close infra, shared
- `.claude/hooks/posttool/skill-completion.ts` - completion hook, shared
- `.claude/skills/_shared/scripts/batch-lane.ts:56` - sync/reconcile, shared
- `.claude/skills/_shared/scripts/batch-size-fit.ts` - fit, shared
- `.claude/skills/_shared/scripts/retirement-retry.ts` + .test.ts - retry helper, shared
- `.claude/skills/write-satellite-content/scripts/forecast-content.ts`, `prepare-briefs.ts` - satellite writer, kept
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` - satellite design, kept
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` - satellite audit, kept
- `.claude/skills/_shared/libraries/page-evidence.ts`, `repo-paths/index.ts` - satellite evidence lib, kept
- `.claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` - extraction entry checker fixtures (offer lane per coverage.md Step 4), kept-lane
- `.claude/workflow/scripts/advance-phase.ts`, `lib/blueprint-run.ts` - orchestrator, shared
- `.claude/workflow/scripts/run-unit-outcome-proof.ts` - live proof driver: extraction-review leg website-only, satellite legs kept
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts`, `record-homepage-chain.ts`, `record-mockup-*.ts`, `run-satellite-cadence-capture.ts` - proof/recording drivers (mixed; none website-extraction-critical except run-unit-outcome-proof)

Docs referencing it (no code import): `write-content/subroutines/finalize/sync-manifest.md`, `prep/init-manifest.md` (writer lane, website, kept); `dev-build-astro/subroutines/finalize/coverage.md` + `prep/compute-content-batch-assignments.md` (extraction lane, both lanes); `test-verify/subroutines/verify/content-extraction-coverage.md:61` (extraction gate, both lanes); `test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` (satellite).

### batch-lane importers

Runtime/scripts:
- `.claude/hooks/infrastructure/blueprint-resolution.ts` - orchestrator infra, shared
- `.claude/skills/arch-create-wireframe/scripts/plan-units.ts` - arch/writer prep (website wireframe), writer lane kept
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts`, `prepare-briefs.ts`, `verify-network.ts` - satellite writer, kept
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`, `verify-rendered-review.ts` - satellite audit, kept
- `.claude/workflow/scripts/advance-phase.ts`, `lib/blueprint-run.ts` - orchestrator, shared
- `.claude/workflow/scripts/run-batch-lane-trace.ts` + `check-batch-lane-trace.ts` - writer-lane trace only (write-content/write-batch, zero extraction refs), kept
- `.claude/workflow/scripts/run-context-acceptance.ts`, `lib/context-acceptance-consumer.ts`, `lib/satellite-replay-consumer.ts`, `record-composition-spine.ts`, `record-fixture-weave.ts` - proof/recording drivers
- `.claude/skills/_shared/scripts/{batch-size-fit,check-batch-reads,gate-repairs,repairs-envelope,unit-outcomes}.ts` - the shared batch machinery itself
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` - satellite design

Docs: `write-content/SKILL.md`, `write-content/subroutines/prep/{init-manifest,extract-unit-specs}.md` + `finalize/sync-manifest.md` (writer, website, kept); `dev-build-astro/subroutines/prep/compute-batch-assignments.md` (assembly, kept); `compute-content-batch-assignments.md` (extraction, both lanes); `test-audit-deliverable/subroutines/prep/compute-check-batches.md`, `test-audit-technical-seo/subroutines/prep/compute-audit-batches.md` (audit lanes); `design-create-compositions/subroutines/prep/page-planner.md`, `design-create-mockup/subroutines/prep/variant-planner.md` (composition/design, kept); `write-satellite-content/subroutines/phases/{prep,finalize}.md` (satellite).

## 3. batch-lane-*.test.ts and unit-outcomes tests - extraction pins

### batch-lane-fixtures.test.ts (1026 lines)
Header L4-12: fixture coverage for write-batch, dev-extract-batch, design-variant-batch, dev-assemble-batch.
- L256-314 `dev-extract-batch create handoffs cover every page unit and validate` - create-mode context_paths passthrough. **Shared** (landing extraction uses create+context_paths).
- L317-342 `dev-extract-batch repair handoff validates` - repair kind missing_fields. **Shared** (landing runs extraction repairs).
- L345-365 create refuses a unit missing the context_paths key. **Shared.**
- L368-393 `create refuses a review_only unit: the review lane is retired` - **website-only pin** in effect: asserts dev-extract-batch has no review mode. Dropping extraction-review machinery leaves this test untouched or stronger.
- L395-416 repair refuses an entry missing the context_paths key. **Shared.**
- L876-937 `extraction create emits the project output_path from plain and offer manifests beside the context assignments` - **the plain half (website test-blueprint manifest, L878-887) is website-only; the offer half (blueprint: advertising-landing-page, offer-one/offer-two, L888-909) is landing and must survive.** This test already distinguishes the lanes.
- L940-1024 `extraction repair after page assembly joins the lane manifest, not the output_path assembly manifest` - pins the batch-lane.ts:558 carve-out. Lane-generic mechanism in a website-shaped fixture (blueprint: test-blueprint); landing extraction repair exercises the same path. **Shared mechanism, website-shaped fixture** - survives as long as landing extraction does.

### batch-lane-rewrite.test.ts (369 lines)
- Tests 1-6 (through L281): writer-lane write-batch rewrite/selection. Kept lanes.
- L283-317: comment - "The committed website rewrite recording's extraction state in a temp git repo: site manifest, outcome store, extracted JSON, extraction context inputs and writer pages (the extraction spec_paths)" - replays `fixtures/client-voice-spine/website` artifacts (RECORDING L286).
- Test 7 L319-343 `sync --units on the finalized recorded state re-evaluates only the selected rows`; test 8 L345-368 refusal cases. **Website-only extraction sync behavior** - they exercise the generic sync machine against website-extraction outcome records (dev-extract-batch logs + finalize image write-backs). Break if the website recording/artifacts are deleted; the sync machine itself is lane-generic and covered elsewhere for writer.

### batch-lane-reconcile.test.ts / batch-scripts.test.ts / batch-size-fit.test.ts
- batch-size-fit.test.ts L103: `'dev-extract-batch': { types: ['page'], keys: ['spec_path', 'context_paths'] }` - worker-shape fixture entry; shared mechanism, extraction-flavored fixture. L290 comment lists dev-extract-batch among dev workers.
- batch-scripts.test.ts, batch-lane-reconcile.test.ts: zero extraction references.

### unit-outcomes.test.ts (1007 lines)
- L390 `test.each(['dev-extract-batch', 'write-satellite-batch', 'test-rendered-satellite-batch'])('%s combines explicit mixed review results and retries only unfinished units')` - the dev-extract-batch leg (review_only units, L395) is **website-only**; the other two legs are satellite. Breaks if extraction-review kind dropped.
- L733-779 `describe('criterion 7 wording: family review evidence for review_only units')`: L734-758 records family/representative/sampled_scope from assignments (seeds `script_families: services: [...]` L744, expects `outcome.kind === 'extraction-review'` L753); L760-779 fallback without assignments. **Website-only direct pin of familyEvidence/script_families.** Both break if dropped.
- Everything else (L260-731, 781-1007) is lane-generic evaluator behavior seeded mostly with write-batch/generic skills.

### unit-outcome-spine.test.ts (840 lines)
L58-63 `RECORDED_RUNS = ['extraction-review', 'satellite-update', ...renderedReviewCaseDirs(...)]` - replays `fixtures/unit-outcome/extraction-review/` (328K) as stage-1's extraction leg. **The extraction-review leg is website-only; satellite-update/rendered-review legs are satellite.** Dropping the kind breaks the spine's first run leg unless the leg is excised. Spine command: hooks:selftest.

### unit-outcome-consumers.test.ts / unit-outcome-transfer.test.ts
Zero extraction references - lane-generic (writer-shaped).

## 4. run-context-acceptance.ts (1679 lines)

**Correction to the brief's premise: this file replays no recordings.** It is a live driver (claude -p sessions on a rebuilt consumer, evidence under .temp/context-acceptance/<HEAD>/). The replay half is `.claude/hooks/tests/context-delivery-recordings.test.ts` over fixtures written by `check-context-acceptance.ts --record`.

Structure:
- L75-77 `CASE_ORDER = ['near-limit', 'over-limit', 'page-failure', 'oversize-handoff', 'shell-disabled', 'persisted']` - scripted cases, all probe-skill context-delivery infrastructure. **Lane-generic; nothing website-extraction.**
- L76 `HAND_CASE_ORDER = ['heaviest-route', 'batch-slot', 'combined', 'new-site']`.
- L920-924 batchLaneFit + L975-980 create: the batch-slot hand case drives batch-lane fit/create with `'dev-extract-batch'` as the worker over a synthetic 24-unit manifest - chosen as a real pinned batch worker whose reads fit the regroup scenario (comment L915-918 references compute-content-batch-assignments Step 4.6). **The mechanism under test is batch-lane fit/regroup + slot render: lane-generic, shared with writer/composition/assembly/landing. The skill choice is incidental and substitutable.**
- L781-829 prepareFreshSite + new-site evaluation ~L1303-1320: runs dev-build-astro `data-extraction-prep` for the **website** blueprint `website/local-business-website` (fonts, content collections, published `_content-batch-assignments.yaml`). The one genuinely website-extraction-flavored part - but it covers extraction PREP in the zero-unit derivation era, and the prep route is shared with landing (offer variant).
- heaviest-route (L819-833) = dev-build-astro context injection, assembly-side.

KEY ANSWER: nothing in this file is website-extraction-ONLY. The six scripted cases cover context-delivery infrastructure used by every lane and must survive intact. The hand cases use dev-extract-batch/dev-build-astro as convenient real workers for infrastructure proofs; at most the batch-slot manifest shape is extraction-flavored, and the skill constant could be swapped for write-batch without losing coverage.

## 5. contracts-verify.ts (~1136 lines)

Lane-generic contract freshness checker (`.claude/workflow/scripts/contracts-verify.ts`):
- skill-dependencies yaml freshness, log-facts contract freshness, subroutine input/output frontmatter shape, handoff input declarations, blueprint/extension route coverage findings, SKILL.md frontmatter lane validation (L288-303: lane must be script or fork, script-lane audit set), effort-pinned model/effort oracle.
- Extraction-touching entries: **only oracle rows** - L456 `'dev-extract-batch': { model: 'claude-sonnet-5-5', effort: 'high', basis: { kind: 'paired_check', record: '.claude/workflow/effort-pins/dev-extract-batch.md' } }`. write-batch/write-draft-landing-copy/meta slots/composition skills all carry their own rows (L434-468). No dev-extract-batch-specific logic branches; no extraction lane behavior anywhere.

KEY ANSWER: 100% of contracts-verify covers kept lanes. Since dev-extract-batch survives for landing, zero changes needed. No extraction-only subsystem exists here.

## 6. run-extract-worker-reads-proof.ts / run-unit-outcome-proof.ts

### run-extract-worker-reads-proof.ts (650 lines)
Header L2-8: live proof that "a real data-extraction-prep run writes context_paths on manifest units, batch-lane create emits them in work.items, and one dev-extract-batch worker ... writes page data matching its composition and meta-lookup.json". Pins L30-37: `WS='website'`, `BLUEPRINT='website/local-business-website'`, prep dev-build-astro -> worker dev-extract-batch via meta-batch-slot-6. Evidence .temp/extract-worker-reads-proof.
- **Website-shaped end-to-end**, but the mechanism proven (prep writes context_paths -> batch-lane create passthrough -> worker reads) is the SAME mechanism landing extraction uses (landing extraction units carry context_paths).
- Invocation: manual operator run only - not in any package.json script. Its shallow trust test `.claude/hooks/tests/extract-worker-reads-proof.test.ts` (inside hooks:selftest) only proves dirty-tree/trust behavior of the CLI with a stubbed claude binary, not the extraction flow.
- Attribution: website-only as written. Nothing landing-specific re-proves this chain today.

### run-unit-outcome-proof.ts (952 lines)
Live driver, three kinds (KINDS table L520-556):
- `extraction-review` - worker dev-extract-batch, phase development-data-extraction, blueprint website/local-business-website (L523-531). Seed seedExtraction (L198-282) fabricates a review_only+review_for extraction manifest with `script_families` (L265-266). **Website-only** and production-unreachable (section 0).
- `satellite-update` - write-satellite-batch, satellite-network-v2 - satellite lane, kept.
- `rendered-review` - test-rendered-satellite-batch - satellite lane, kept.
Evidence copies to `.claude/hooks/tests/fixtures/unit-outcome/<kind>/` (fixtureRelFor L666-671), replayed by check-unit-outcome-proof.test.ts and unit-outcome-spine.test.ts. Invocation: manual operator lane (`bun .claude/workflow/scripts/run-unit-outcome-proof.ts [--kind ...]`), never in verify.

## 7. approved-render-coverage.test.ts / page-map-data-pairing.test.ts

### approved-render-coverage.test.ts (41 lines, single test)
L12-41: builds a tmp src/data tree, runs the real `dev-build-astro/scripts/approved-page-data.js save --root`, writes .page-map.json with `data_file: 'src/data/_approved/pages/home.json'`, then proves extractDataFiles + pairDataFilesToRoutes (render-paragraph-coverage library) pair the **_approved mirror** while working files remain. Pure tmp fixtures, no recordings.
- **NOT website-extraction-specific**: it covers the render-coverage audit lane's pairing over approved-mirror paths. The _approved mirror is written by BOTH lanes' finalize (coverage.md L98 website lane `save --root <output_path>/src/data`; L122 offer lane `save --root <output_path>/src/offers/<slug>/data`). With landing extraction kept, _approved mirrors survive in the offer lane at minimum; this test keeps full value. Note page-assembly guidance was already migrated OFF _approved except the offer mirror (page-data-guidance.test.ts L84-88 strips only `src/offers/<slug>/data/_approved` before forbidding the token).

### page-map-data-pairing.test.ts (176 lines, 7 tests)
Synthetic-tmp tests of extractDataFiles/pairDataFilesToRoutes halts: PAIRING_UNMATCHED_FILE (x2), verbatim claims pairing "an approved-mirror page and a finalize status page pair side by side" (L100-114, uses _approved/pages/home.json as a fixture path), PAIRING_AMBIGUOUS_ROUTE (L117-129), skipped .ts files, unmapped-file-never-read. No recordings, no lane logic - **fully lane-generic render-coverage machinery**; _approved appears only as one example path shape. Nothing here is website-extraction-specific.

## 8. client-voice-spine.test.ts - stage inventory

Six stages (header L1-37). Fixture layout `.claude/hooks/tests/fixtures/client-voice-spine/`:
- `website/{happy,no-voc,no-voc-approved,neutral,spec-sections,stop,rewrite,refine,repair}` - website lane recordings. happy stages: `01-prep, 02-write-1, 03-verify`. **rewrite stages: `01-prep, 02-write-1, 03-extract-1, 04-rewrite-prep, 05-rewrite-1, 06-review, 07-extract-rewrite-1`** (+ artifacts/, hashes-*.json, plants.json, meta.json, scripts.json; dir total 5.1M). Each extraction stage holds captures/, claude-result.json, handoff.json, return.txt, session.json, transcript-child.jsonl.
- `landing/{happy,neutral,no-voc,no-voc-approved,research,stop,verify,wireframe,execution-missing}` - landing recordings: `01-research, 02-copy-prep, 03-copy-execution, 04-copy-verify` - **copy lane only; zero extraction stages anywhere in the landing tree** (landing extraction is a dev-build-astro/dev-extract-batch phase outside this spine's scope).
- Plus research/, local/, satellite-write/, stage-4-pitch/, review/<lane>/, verify/website, ecommerce/, landing-inputs/.

Stage coverage in the test:
1. stage 1 (L333): research write gate - business-paths authority infra. Lane-generic.
2. stage 2 (L677): write-research-voc - writer-input lane (website + landing research cases).
3. stage 3 (L889): prep - write-content prep incl. website happy prep (L1153), no-voc cases, area_facts allocation, rewrite subset (L1293-1409, below).
4. stage 4 (L1469): write - website write-batch + content-writing-verify (L1470-1587), spec-sections (L1588+), satellite lane (L1652+), pitch lane, and landing: L2543 `stage 4 write, landing (replayed)`, L2632 landing copy sequence contract, L2686 landing verify replayed, L2733 landing chain proof.
5. stage 5 (L2010): review - write-review-copy per-lane replays (website/landing/pitch/satellite, L1898).

What touches 03-extract-1 / 07-extract-rewrite-1:
- **client-voice-spine.test.ts never opens those session dirs.** Its rewrite subset (L1289-1409) reads only artifacts/site products: the extraction manifest row lookup (L1332-1337), link 3 extracted-JSON token check (L1392-1394), link 4 real Astro render of `src/data/_approved/<rel>` (L1396-1408; the _approved copy happens at L1401-1402).
- The direct consumer of the extraction sessions is **website-rewrite.test.ts** (the real dependency, outside the brief but decisive): L148 requires meta sessions `['prep','write-1','extract-1','rewrite-prep','rewrite-1','review','extract-rewrite-1']` and tier-checks every transcript incl. both extraction sessions; L293-340 extraction sync/rewrite linkage; L428-439 review ordering against `batch-lane rewrite extract`.

What remains proving the landing lane after cutting the two website extraction stages: **everything landing** - the entire `landing/` fixture tree and its four describes (L2543, L2632, L2686, L2733) never reference extraction at all. The landing lane in this spine is copy-side (write-draft-landing-copy/write-review-copy/test-verify). Nothing in the spine proves landing's dev-extract-batch extraction phase, with or without the website stages.

## 9. package.json extraction/proof/spine scripts

Exact lines:
- L196 `"framework:verify:cheap": "bun run --parallel --no-exit-on-error test:photo-relevance-rule contracts:verify hooks:typecheck skills:typecheck fingerprint:typecheck lint skills:scan sections:scan test:schema-version-bumps test:browser-owner test:route-verdicts test:satellite-fixture-network validators:verify-secret-env validators:verify-secret-env-index test:sb-forms-declaration test:sb-offer-forms test:backlink-canonical-pull-fixture test:backlink-toxicity-spam-kits test:backlink-disavow-build test:backlink-disavow-tail-build test:backlink-promotion-map test:backlink-audit-spine test:open-event-items test:analytics-config test:wiring-checks"`
- L207 `"framework:rerun": "bun .claude/hooks/scripts/rerun-named-failures.ts"`

Extraction/approved/proof/spine-bearing scripts:
- L103 `test:extract-template-family` = verify-extract-template-family-fixtures.ts + buffalo tests + page-data/item-stability - derivation machinery, in framework:verify:rest-b.
- L104 `test:check-extracted-entries` = verify-check-extracted-entries-fixtures.ts - extraction entry checker (offer lane per coverage.md Step 4), in rest-c.
- L105 `test:approved-page-data` = verify-approved-page-data-fixtures.ts - the _approved save/diff tool (both lanes), in rest-b.
- L14 `proof:internal-gate-function` - manual proof driver, not in verify.
- L177 `test:backlink-audit-spine` - in cheap; backlink lane.
- L67 `spine:emdash` - emdash lane.
- No script mentions client-voice-spine, unit-outcome-proof, extract-worker-reads-proof, or context-acceptance - those proof drivers are unwired manual operator tools.

## 10. composition-spine / page-data-guidance / writer-proof - extraction/_approved refs, one line each

- **composition-spine.test.ts** (2706 lines): stages 6/7 run the real script derivation extract-template-family.ts over recorded composition+writer copy (L1582-1765; recordings/stage-6 deleted per leaf contract), stage 10 replays a dev-assemble-batch recording, L1765 asserts assembled pages do not contain _approved - **zero dev-extract-batch dependency; derivation+assembly spine, fully kept-lane**.
- **page-data-guidance.test.ts** (228 lines): literal pins FOR the removal leaf - L54-62 stage 6 provenance must name extract-template-family.ts and NOT dev-extract-batch, recordings/stage-6 must be deleted; L74-78 stage-11 bindings never _approved; L186-227 criterion 5 pins the zero-unit extraction contract, derivation-ending prep route, no check-extracted-entries on derived pages. **This test is the leaf's own acceptance harness.**
- **writer-proof.test.ts** (424 lines): replays committed write-batch then dev-extract-batch recordings (L5-7, EREC L41 recordings/extract, L195-204 "records exactly one dev-extract-batch dispatch") plus real check-extracted-entries.js + typed render coverage - **the one writer-adjacent test genuinely bound to website agent extraction** (writer-output -> agent-extraction chain the leaf removes); the extraction recording is website-only though check-extracted-entries itself serves the landing offer lane.

## 11. dev-extract-batch recording locations

| Path | Lane | Size | Contents |
|---|---|---|---|
| `.claude/hooks/tests/fixtures/unit-outcome/extraction-review/` | website (review_only proof; production-unreachable) | 328K | run-unit-outcome-proof capture: handoff.json, log.md, evidence.json, seeded-files.json + files/ mirror, child transcript |
| `.claude/hooks/tests/fixtures/writer-proof/recordings/extract/` | website (writer -> extract chain) | 360K | one dev-extract-batch claude-p session |
| `.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/03-extract-1/` + `07-extract-rewrite-1/` | website | inside 5.1M rewrite dir | full sessions (transcript-child.jsonl, captures/, handoff.json, session.json) |
| `.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/artifacts/` | website | same dir | extracted JSON, src/data/_approved/ mirror, extraction manifest + unit-outcomes store - consumed by client-voice-spine.test.ts, website-rewrite.test.ts, batch-lane-rewrite.test.ts |
| `.claude/workflow/scripts/recordings/variant-count-proofs/` | mockup/design | - | transcripts mention dev-extract-batch incidentally; NOT extraction recordings |
| landing extraction recordings | landing | none | **do not exist anywhere in the repo** |

## 12. Test-suite chain

- `framework:verify` (L204) = run-with-root-state-guard -> run-verify-stages -> `bun run framework:verify:cheap` then `bun run framework:verify:core`.
- **cheap** = parallel: contracts:verify, typechecks, lint, scans, small fixture tests (backlink, satellite-fixture-network, analytics, wiring-checks). **No hooks:selftest - no spine/batch-lane/unit-outcome tests run in cheap.** No extraction-adjacent script is in cheap either.
- **core** = parallel lanes: `hooks:selftest` (all of .claude/hooks/tests - client-voice-spine, website-rewrite, batch-lane-*, unit-outcome*, composition-spine, page-data-guidance, writer-proof, approved-render-coverage, page-map-data-pairing, extract-worker-reads-proof), core-lane-a/b/c, verify:rest-a..d sequential lanes. Extraction-adjacent membership: test:extract-template-family + test:approved-page-data in rest-b; test:check-extracted-entries in rest-c; test:residue-close-docs in rest-d.
- **Proof drivers never run in verify**: run-unit-outcome-proof.ts, run-extract-worker-reads-proof.ts, run-context-acceptance.ts, run-batch-lane-trace.ts are manual operator-lane live drivers. Verify runs only their replay halves: unit-outcome-spine.test.ts (hooks:selftest), context-delivery-recordings.test.ts (hooks:selftest), check-batch-lane-trace.test.ts (hooks:selftest).
- `.claude/workflow/scripts/*.test.ts` files (check-unit-outcome-proof.test.ts, check-context-acceptance.test.ts, ~20 others) sit in **no** package.json script and no bun-test directory sweep - check-unit-outcome-proof.test.ts is wired to nothing (referenced only by unit-outcome-spine.test.ts comment L106 and fixture READMEs).
- `framework:rerun` reruns akrogon-named failures by mapping test titles back to whichever framework:verify-reachable script's bun-test paths hold the file (rerun-named-failures.ts L1-9).

## Bottom line for the deletion plan

1. **Website-only, safe-deletion candidates**: unit-outcomes 'extraction-review' kind + kindFor disjunct + familyEvidence/loadAssignments; unit-outcomes.test.ts L390 dev-extract leg + L733-779 family describe; unit-outcome-spine extraction-review leg + its 328K fixture; run-unit-outcome-proof extraction-review kind+seed; writer-proof extraction leg; client-voice-spine website/rewrite extraction sessions + the artifact consumers (website-rewrite.test.ts, batch-lane-rewrite tests 7-8, client-voice-spine rewrite-subset links 3-4); the plain half of batch-lane-fixtures L876.
2. **Shared, must survive**: batch-lane.ts L558 dev-extract-batch carve-out (landing extraction repair), everything else in batch-lane/batch-size-fit/unit-outcomes ordinary path, check-batch-reads, context_paths machinery, _approved mirror tooling (offer lane), check-extracted-entries (offer lane), contracts-verify in full, run-context-acceptance in full (infrastructure), extract-template-family derivation spine.
3. **Gap the plan must own**: nothing in the repo records or replays the *landing* extraction lane (no fixtures anywhere). If the landing lane keeps agent extraction, the surviving proofs are mechanism-level only (batch-lane create/repair context_paths tests); every end-to-end extraction proof is website-shaped.
