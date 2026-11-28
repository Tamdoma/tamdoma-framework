# scout-detail-2: website-lane extraction removal surface

Scope: removal leaf deletes website-lane agent extraction; website extraction manifests ship `units: []`; landing/offer lane keeps real dev-extract-batch units; the `_approved/` mirror is being deleted in both lanes. All paths repo-relative. Line numbers verified by grep/sed.

---

## Q1 — .claude/skills/dev-build-astro/subroutines/finalize/coverage.md

Structure (only two numbered steps exist in the file): "Step 4: Verify Content Coverage" (L92) and "Step 4.1: Hero Data Gate" (L128), plus a short "Offer-Scoped Writes" preamble (L88-90) and "Step 5: Return".

Lane split is by `offer_slug`:
- **Website lane** (L96-98, `offer_slug` absent): no check-extracted-entries run at all. Verbatim L98:

> When `offer_slug` is absent, derivation misfits gate page data writes in `prep/derive-page-data`. Use the producer-defect branch below for findings from a repair round. After all media and team integrations, diff any existing approved revision with `scripts/approved-page-data.js diff --root <output_path>/src/data`, resolve the reported drift, and save the integrated snapshot with `scripts/approved-page-data.js save --root <output_path>/src/data`. Continue to Step 4.1.

- **Offer lane** (L100-122, `offer_slug` bound): the only caller of `check-extracted-entries.js` in the whole finalize. Verbatim L105:

```
bun .claude/skills/dev-build-astro/scripts/check-extracted-entries.js --data <output_path> --writer <landing_copy_path> --landing-census <landing_copy_path> --offer-slug <offer_slug> --component-map <component_map> --manifest <manifest_path> --asset-root <output_path> --component-root <output_path>/src/offers/<offer_slug>/components
```

Note: uses `--landing-census`, never `--writer-manifest`. L120 reruns it with `--coverage-log <log_path>`. L122 (approved mirror, offer side):

> When a prior approved revision exists, run `scripts/approved-page-data.js diff --root <output_path>/src/offers/<slug>/data`, resolve the reported drift, and rerun the offer check. After the final files pass with zero findings, save the offer's integrated snapshot with `scripts/approved-page-data.js save --root <output_path>/src/offers/<slug>/data`.

Other extraction mentions: L113-116 "Only `dev-extract-batch` findings are data this finalize repairs" (producer labels); validation checklist bottom mentions `dev-extract-batch` findings and "required-field enforcement runs on `binding.shown` at extraction".

Verdict: website half of Step 4 is diff/save-only; check-extracted-entries is exclusively offer-lane in production. The approved-page-data diff/save appears on BOTH lanes (L98 website, L122 offer) — both die with the mirror removal.

## Q2 — .claude/skills/dev-build-astro/subroutines/phases/content-extraction.md

- L69: batch execution "Uses `prep/compute-content-batch-assignments` for partitioning and `dev-extract-batch` workers for execution. The website lane (`offer_slug` absent) derives the same files by script … Steps 2-4 apply to the offer/batch flow and the small-page-count fallback only."
- **Website lane** (L131-144 "Website Lane: Derive Page Data"): "every page's data file is derived, never agent-extracted" (L133); runs `scripts/derive-page-data.ts --project … --writer-content … --compositions … --component-map …` (L136-141); L144: "After the derivation passes, Steps 2-4 do not run on this lane; go to Step 5."
- **Offer/landing lane**: Steps 2-4 = agent batch flow (extract content to JSON, writer content integration Mode A/B, Step 4 check).
- **_approved mentions** — Step 4 (L251-255), verbatim:
  - L253: "Offer/batch lane only — the website lane's derived files carry their own misfit gate and skip this check. … After those integrations, `finalize/coverage.md` Step 4 checks the final files and saves the approved revision. The mirror at `<data-root>/_approved/` preserves relative paths and is what downstream phases read: page assembly imports from `_approved/`, never the working tree."
  - L255: "Re-extraction never overwrites the mirror silently: after integrations, run `scripts/approved-page-data.js diff --root <data-root>` … There is no identical-regeneration promise — byte-equality is reported, never gated."
- Units/manifest shape: batch agents partitioned by compute-content-batch-assignments; per-unit one content file per output page route; `src/data/pages/<routeKey>.json`, `src/data/<family>/<slug>.{ts,json}` (L151-162). Offer lane scopes everything under `src/offers/<slug>/data/` (L73-75).

## Q3 — .claude/skills/dev-build-astro/scripts/check-extracted-entries.js (1307 lines)

Major functions:
- L120 `producerOf` — maps rule → producer label. Shared (both modes).
- L163 `parseArgs`, L176 `parseFrontmatter`, L187 `truncateAtMetadataBoundary`, L197 `parseSections` — writer markdown parsing. Shared.
- L231 `iaRoutes`, L244 `norm`, L252 `stripInline`, L256 `sourceFitsValue` — matching helpers. Shared.
- L262 `entryLeafPaths`, L283 `isFieldPath`, L290 `fieldRolesOf`, L311 `leafRoleOf`, L323 `collectValues` — data-entry walking for the composition/binding check. **Non-secondary path only** (both modes can reach it, but only for composition-carrying units).
- L355 `isHeading`, L359 `h3Root` — synthesis helpers.
- **L368 `synthesize(entry, section, normalized, cons, inventory, unitsById, sharedSources)`** — rebuilds per-prop writer-source refs for one composition section: matches entry values against inventory unit texts (exact/fuzzy), grouping constraints (price row parts, captions, links), joint coverage across consecutive values. The **L480 `splitTitleDescription(unit.text)`** call: inside the list-prop credit pass — "The extractor splits list lines into fields of one item" (comment L476-477); for a writer `list` unit whose line is "Title — description", it finds the array item in `entry[key]` whose `{title, description}` match exactly and credits that item's prop. Reached from `main` L1172-1176: `synthesize(pageEntries[entry.cons], …)` — the per-unit composition path, i.e. **any non-secondary unit in EITHER mode**. Mode-independent; what matters is the unit is not in the secondary set.
- L695 `auditCoverage` — unbound-unit evidence gaps. Composition path only (both modes).
- L722 `compositionSections`, L735 `makeRouteFor`, L752 `mediaBindingValue`, L763 `leafMediaResolves`, L772 `leafTargetVerdict` — shared helpers.
- L797 `checkLeafTargets` — scalar leaf target checks under array items. Composition path only.
- **L831 `checkSecondaryUnit`** — the secondary-unit contract ({meta, content} prose wrapper). Reached for any unit in the secondary set, in EITHER mode (secondary list comes from `--secondary` file in writer-manifest mode, or from the census in census mode).
- L895 `main`.

Mode split (L900-907): `censusMode = typeof args['landing-census'] === 'string'`; census mode requires `--offer-slug` and refuses `--writer-manifest` ("--landing-census replaces --writer-manifest; pass one"); otherwise `--writer-manifest` is required. Header comment L13-18: "`--landing-census` … replacing `--writer-manifest` and `--secondary` on offer runs (landing prep writes no writer manifest)."

What each mode compares: identical check machinery; only the writer-unit source differs. `--writer-manifest` reads writer units + routes from a writer manifest.yaml (L936-937) and the secondary list from `--secondary` file; census mode reads both from `loadCensus(landing-census dir, offer-slug)` (L928-933).

**Production callers per lane**: coverage.md L105 (the only production caller) uses `--landing-census` — offer/landing lane only. No production caller uses `--writer-manifest` anymore: the website lane's coverage Step 4 (L98) never runs the script, and content-extraction.md Step 4 says "Offer/batch lane only". Test callers do use `--writer-manifest`: writer-proof.test.ts L247-258 (`--writer-manifest` + `--composition` + `--log`, the old website-shaped invocation), plus hooks tests extracted-entries-regressions, joint-step-order, heading-only-extraction, landing-label-coverage (fixtures under `.claude/skills/dev-build-astro/test/check-extracted-entries/` include both shapes, e.g. `landing-full`). So `--writer-manifest` mode is production-dead but test-alive — classification (a) applies to production; tests are a separate decision.

## Q4 — .claude/workflow/scripts/run-context-acceptance.ts

Cases: `CASE_ORDER = ['near-limit','over-limit','page-failure','oversize-handoff','shell-disabled','persisted']` (L77) + `HAND_CASE_ORDER = ['heaviest-route','batch-slot','combined','new-site']` (L78). None of the six scripted cases touches extraction. extraction references:

- L922-924 (inside `prepareBatchSlot`, the 'batch-slot' hand case): `batchLaneFit` spawns `batch-lane.ts fit <manifest> <assignments> dev-extract-batch --objective … --log-dir /.spec/development/logs/dev-extract-batch --phase development-data-extraction --id-prefix ctxacc --round 1`. Lane-independent: it is sizing/gating the fit machinery; the worker skill name is a string parameter, no extraction content exists (specs are "Batch-slot acceptance unit N" filler, PAD_LINE filler payloads).
- L979: `batch-lane create … /.spec/development/logs/dev-extract-batch development-data-extraction dev-extract-batch` — same: drives live batch-lane machinery, extraction as an incidental example.
- L781-784 ('new-site' hand case): handoff phase `development-data-extraction-prep`, objective "publish _content-batch-assignments.yaml (rename the candidate once batch-lane fit passes)". This drives a real dev-build-astro prep session through the extraction-prep phase on the website blueprint — it exercises prep machinery (batch assignments publishing), not agent extraction, but the phase itself is on the website blueprint where extraction will no longer produce units. It does NOT replay a website extraction recording; everything is live.
- 'heaviest-route'/'combined' cases use dev-build-astro handoffs, not extraction.

No recordings are replayed anywhere in the file (no `recording` references; replay lives in hooks tests). What context acceptance proves: context-injection sizing floors (near-limit/over-limit/page-failure/oversize/shell/persisted) and hand-run delivery shapes. Deleting the `dev-extract-batch` strings here breaks nothing about kept lanes semantically — the fit/create machinery is lane-generic — but the strings must be retargeted (e.g. dev-assemble-batch) or the cases kept as-is since dev-extract-batch still exists for the offer lane. Note: dev-extract-batch is NOT being deleted (kept for offer lane), so these references stay valid.

## Q5 — .claude/workflow/scripts/run-extract-worker-reads-proof.ts (650 lines)

L31: `const BLUEPRINT = 'website/local-business-website';` (L30 `WS = 'website'`, L32 `PREP_PHASE = 'development-data-extraction-prep'`, L33 `EXEC_PHASE = 'development-data-extraction'`, L35 `WORKER_SKILL = 'dev-extract-batch'`).

Entire proof IS website-shaped: seeds writer content + composition maps, drives a live `dev-build-astro` prep session on the website blueprint, asserts manifest `context_paths`, runs `extract-template-family.ts` for the services family, then `batch-lane create` and ONE live meta-batch-slot-6 worker session that hand-writes the home page data file. What it proves is lane-generic machinery (context_paths propagation → work.items; worker reads only spec/context paths; meta-lookup in output) but every fixture, phase name, and blueprint is website extraction. The landing lane is not covered (no census, no offer_slug, no offer paths). With website agent extraction gone, the prep phase it drives produces `units: []` manifests — the proof as written is dead; the machinery it proved is still exercised by run-unit-outcome-proof's extraction-review leg (also website-shaped) and by the offer lane in production.

Invocation: manual only — usage string L11-12 `bun run-extract-worker-reads-proof.ts [--evidence-dir <dir>]`. No package.json script references it (grep of package.json: zero hits).

## Q6 — .claude/workflow/scripts/run-unit-outcome-proof.ts L500-600

KINDS (L521-561):
1. `extraction-review` (L522-533): worker `dev-extract-batch`, slot meta-batch-slot-6, phase `development-data-extraction`, blueprint `website/local-business-website`, objective "Review the script-extracted data file for the unit the batch handoff carries." — **website-extraction-shaped** (blueprint + phase + worker), though the outcome-evaluator machinery it exercises is lane-generic.
2. `satellite-update` (L534-545): `write-satellite-batch` / content-writing / satellite-network-v2 — lane-independent of website extraction.
3. `rendered-review` (L546-557): `test-rendered-satellite-batch` / network-rendered-review — lane-independent.

Invocation: manual `bun .claude/workflow/scripts/run-unit-outcome-proof.ts [--kind <kind>] [--case <dir>] [--dry-run]` (header L26-29); evidence dirs are replayed by `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` (imports the driver, L57/L533). No package.json entry. The replayed fixtures live under `.claude/hooks/tests/fixtures/unit-outcome/<kind>/` — the extraction-review fixture is a recorded dev-extract-batch session; deleting website extraction means this leg/fixture proves a dead lane (the evaluator itself is shared and stays proven by the two satellite legs).

## Q7 — .claude/workflow/scripts/contracts-verify.ts

Overall: "Keeps generated framework contracts fresh and refuses blueprint or extension phases whose routed-skill routes are missing or undeclared" (L4-7) — skill-deps freshness, log-facts contract, subroutine warnings, handoff input declarations, coverage findings, plus model/effort pin verification against EFFORT_ORACLE.

L456 (verbatim):
```
'dev-extract-batch': { model: 'claude-sonnet-5-5', effort: 'high', basis: { kind: 'paired_check', record: '.claude/workflow/effort-pins/dev-extract-batch.md' } },
```
Classification: **lane-generic** — it is the pin oracle for the skill dev-extract-batch itself, which survives (offer lane). Must stay as long as the skill exists.

Other extract references: L461 `'arch-extract-competition-data': …` — an unrelated SEO skill (competition data), not part of this removal. All other matches are `extractFrontmatter` utility calls — irrelevant.

## Q8 — client-voice-spine website/rewrite fixture

Tree (stage dirs in order): `01-prep`, `02-write-1`, `03-extract-1`, `04-rewrite-prep`, `05-rewrite-1`, `06-review`, `07-extract-rewrite-1`, plus `artifacts/` (site + workspaces). Each stage dir holds `captures/`, `claude-result.json`, `handoff.json`, `return.txt`, `session.json`, `transcript-child.jsonl`. End-to-end lane: prep → write-1 (write-batch create) → extract-1 (dev-extract-batch create) → rewrite-prep → rewrite-1 (writer rewrite) → review (write-review-copy) → extract-rewrite-1 (extraction rewrite sync).

Consumers in `website-rewrite.test.ts`:
- L148: session labels asserted — `expect.arrayContaining(['prep','write-1','extract-1','rewrite-prep','rewrite-1','review','extract-rewrite-1'])` — deleting either extraction dir breaks this test directly.
- L146-150: `sessionDirs(REC)` iterated, `sessionAt(REC, dir)` reads each session dir (tier/dispatch checks).
- L319-336 (c6): "the rewrite extraction sync --units on finalized JSON leaves all 6 extraction rows complete" — reads extraction artifacts.
- L432, L439: ordering assertions — review must precede first `extract-rewrite-d+` label; `stepIndex('batch-lane rewrite extract')`.
- L284: EXTRACT_ASSIGNMENTS_REL hash check; L118/L131-133 extractUnits()/extractFor() read the extraction manifest; L293-305 tokens must appear in extracted JSON + rendered HTML; L557-560 planted sentence must NOT appear in extraction output.
`client-voice-spine.test.ts` uses a different case dir (the website "create" recording), but L1332-1402 reads recorded extraction output: `extractUnit()` from the recorded extraction manifest, L1393 "the recorded extracted JSON carries the token", L1402 copies `src/data/_approved/<rel>` into a staged site — also extraction-fixture-dependent (different fixture tree though).

Deleting the two extraction stage dirs breaks: L148 label assertion, L146-150 per-session iteration (`recorded()` throws on missing files), L432 ordering (firstExtract = -1), and all extraction-output reads. The whole test file is a recording of website-lane agent extraction — dead behavior under the removal.

## Q9 — writer-proof.test.ts

L247-258: runs `check-extracted-entries.js` with `--writer-manifest` against recorded extraction output (`EREC` = recordings/extract) — expects zero findings. This is exactly the production-dead writer-manifest mode.

L274-281 planting (verbatim shape):
```
fs.mkdirSync(path.join(tmp, 'src', 'data', '_approved', 'proof'), { recursive: true });
fs.copyFileSync(path.join(EREC, 'output', 'page-data', 'water-heater-repair.json'),
  path.join(tmp, 'src', 'data', '_approved', 'proof', 'water-heater-repair.json'));
```
L365-368: page-map bindings use `data_file: 'src/data/_approved/proof/water-heater-repair.json'`. The proof proves the **render/assembly lane** (astro build + coverage verify + page-map writer contract) — extraction is only the recording the data was copied from; the `_approved` path is the assembly import contract. Both halves are extraction-record- and mirror-dependent.

`fixtures/writer-proof/recordings/extract/`: a captured dev-extract-batch session — handoff.json, inputs/manifest.json, output/log.md + output/page-data/ (the page data copied into _approved), session.json, transcript-child.jsonl, captures/. It is a website-shaped extraction recording.

## Q10 — blueprint-fixture.ts L260-300

L274-277:
```
// Per-page data under src/data/pages/ AND the approved lane assembly reads.
for (const page of spec.pages) {
  const data = pageDataJson(page);
  consumerWrite(bc, spec.siteRel + '/src/data/pages/' + page.unit_id + '.json', data);
  consumerWrite(bc, spec.siteRel + '/src/data/_approved/' + page.unit_id + '.json', data);
}
```
Writes both the working-tree copy and the mirror copy because "the approved lane assembly reads" the mirror. Offer side L290-295: `fs.mkdirSync(path.join(slugDir,'data','_approved'), …)` then per page `fs.writeFileSync(path.join(slugDir, 'data', '_approved', page.unit_id + '.json'), pageDataJson(page))` — offer fixtures only plant the approved copy (assembly never reads a working tree for offers). Used by run-formspark-build-wiring-proof and sibling f3 proofs. With the mirror gone, the mirror writes and the data_files_path values pointing at `_approved` all need retargeting.

## Q11 — run-formspark-build-wiring-proof.ts

L1160-1180 region: the prep objective instructs stamping manifest rows with pass-through fields including `data_files_path (' + opts.spec.siteRel + '/src/data/_approved)` — assembly units read page data from the mirror.
L2280-2295 region (verbatim key line): `data_files_path: spec.siteRel + '/src/data/_approved',` inside the planted manifest unit row for the contact-page assembly handoff (log dir `/.spec/development/logs/dev-assemble-batch`, phase development-page-assembly).
Both are page-assembly-lane mirror consumption, not extraction — but they pin the `_approved` contract the removal deletes.

## Q12 — emdash

- build-seed.ts L740-745: `dataFamily(dataFile)` — "an `_approved/` segment is skipped": `if (parts[2] === "_approved") return parts[3] ?? null;` — fires when a page-map `data_file` path is `src/data/_approved/<family>/<slug>.json`; strips the mirror segment so the family resolves correctly.
- fill-local.ts L502: `const family = (parts[0] === "_approved" ? parts[1] : parts[0]) as string;` — same strip when classifying data files into collections.
- route-families.ts L597-601: `isStorefrontDataFile` — `const dir = parts[2] === "_approved" ? parts[3] : parts[2];` — same strip for storefront classification. Also L29 comment.
When they fire: only when the input data_file path actually contains the `_approved/` segment. They are path-shape adapters, not producers.
`test/fixture-root-routes/` DOES carry `src/data/_approved/` files: products/skillet.json, service_locations/{bed-bugs,printing,termites}-town.json, services/{ants,bed-bugs,…}.json. Tests consuming the fixture: `route-buckets.test.ts` (L201-210 plant bindings with `data_file: "src/data/_approved/service_locations/bed-bugs-town.json"`), `served-rest-routes.test.ts`, `write-profile.test.ts`.
Would deleting the strip logic break a fixture NOT using `_approved`? No — the strip is a conditional branch on the segment's presence; a path without `_approved` takes the same branch as today (parts[2] returned unchanged). But deleting the strip while `fixture-root-routes` still plants `_approved` bindings breaks route-buckets/served-rest-routes/write-profile. Correct order: migrate fixtures first, then strip.

## Q13 — offer-privacy/run-fixtures.ts

Lane: offer/landing (reserveOffer + privacy split). `_approved` uses:
- L38 DOC_CONTRACTS pin: `page-assembly.md` must literally contain `src/offers/<slug>/data/_approved/pages/privacy.json` — doc-drift grep.
- L93-96: `applyPrivacySplit` reads the offer's vendors from `src/offers/<slug>/data/_approved/pages/privacy.json` and the shared vendors from `src/data/_approved/pages/privacy.json`.
- L151/L202-203: before/after sha1 pins that the SHARED mirror file `src/data/_approved/pages/privacy.json` is never modified by an offer leg.
- L169: plants the offer privacy data INTO the mirror — comment L165-167: "Model content-extraction's offer output as approved: the privacy data lands in the approved mirror after reservation".
- page-assembly.md L120 pins the offer path verbatim: "extracted privacy data at `src/offers/<slug>/data/_approved/pages/privacy.json`". Note asymmetry: the doc names the shared comparison file as `src/data/pages/privacy.json` (non-mirror) while the fixture reads the shared side from the mirror — worth flagging to the removal owner either way.
All mirror-dependent; none extraction-dependent.

## Q14 — dev-extract-batch/SKILL.md (full)

Frontmatter: `context: fork`, `agent: general-purpose`, `background: true`, model sonnet/high, `allowed-tools: [Read, Write, Bash]`; `batch:` block: parent dev-build-astro, `units: page: phases/content-extraction`, `repairs: missing_fields: targeted/missing-fields`, reads create/repair `[spec_path, context_paths]` / `[spec_path, path, context_paths]`. Body: 10 inject-context page injections; two-turn protocol (Turn 1 reads every spec_path/path/context_paths in parallel; Turn 2 writes outputs + log, no verification re-read); extraction rules (H2 kept as heading/block, no anchor comments, hero = composition-declared role, H1 → hero heading only); outcomes in log frontmatter `units[]` (done/failed/not_run); forbidden reads (manifest, assignments, business, IA, directives).

Classification: entirely lane-generic worker mechanics — nothing in the file is website-only. The `units: page: phases/content-extraction` subroutine binding is shared; content-extraction.md's Steps 2-4 already say offer/batch-only. Kept wholesale for the offer lane.

## Q15 — batch-lane.ts extraction carve-out

L541-559 verbatim:
```
  // other lane keeps the output-dir join: <output_path>/manifest.yaml is the
  // lane manifest for assembly. Only extraction must not read it — page
  // assembly owns the project-root manifest after prep.
  …
  if (manifestAbs === null && skill !== 'dev-extract-batch') {
    manifestAbs = outdirAbs + '/manifest.yaml';
  }
```
Carve-out: schema_facts/source_paths join from the output-dir manifest is skipped for dev-extract-batch because page-assembly owns the project-root manifest post-prep. Lane-generic (applies to the surviving offer-lane worker identically); stays.

## Q16 — fixtures with derived data and no _approved

- `.claude/skills/dev-build-astro/test/mpa-navigation/`: full astro fixture site; `src/data/` holds `analytics.public.json`, `pages/`, `shared/` — NO `_approved` dir (verified). Consumed by test:mpa-navigation / test:sb-mpa-meta (package.json L133, L220). Already mirror-free — evidence the mirror-free shape works in astro-lane fixtures.
- `.claude/skills/dev-build-emdash/test/fixture-simple-banner/`: emdash seed fixture; `src/data/` holds `analytics.public.json`, `locations/`, `pages/`, `shared/` — NO `_approved` dir. Mirror-free as well.
Both confirm downstream tooling can already run on plain `src/data/<family>/` layouts; the `_approved` strips in Q12 exist only because fixture-root-routes (and the production contract in Q10/Q11) still plant mirror paths.
