# Scout report: website-lane agent extraction removal inventory

Repo: /home/ivan/.akrogon/worktrees/framework/remove-agent-extraction (read-only survey, nothing edited)
Paths below are repo-relative.

## Orientation (true signal)

The website lane ALREADY derives page data by script: `prep/derive-page-data` runs `scripts/derive-page-data.ts` (which shells `extract-template-family.ts` per unit set), the website extraction manifest is written with `units: []`, and `dev-extract-batch` is dispatched zero units on website runs. `build-entry.ts` re-derives at every build. What remains of "website-lane agent extraction" is mostly vestigial routing text, repair ownership, and rewrite-flow extraction steps. IMPORTANT: `dev-extract-batch` is NOT website-only — the landing/offer lane (`advertising-landing-page`, offer_slug bound) still agent-extracts real units through it. A leaf deleting the whole skill breaks the landing lane unless the landing flow is migrated too.

---

## 1. `.claude/workflow/orchestrator/parallel.md` — "Selected-page rewrite" (lines 101–127)

Full quote with markers — [X]=extraction mention, [F]=finalize mention, [A]=approved-save/_approved mention, [B]=batch units mention:

- 101: `### Selected-page rewrite`
- 103: "Rewrites chosen pages of a finished site and carries the change through to page JSON. On the website lane, the build entry derives page JSON from the rewritten writer pages and compositions." — no marks; website lane derives by script, no extraction.
- 105: "1. Run write-content prep with `rewrite_unit_ids`. Only the selected specs are re-specced, and the manifest gets the top-level `rewrite` mark." — [B] (writer units)
- 106–109: step 2 writer rewrite/sync + write-review-copy — [B] writer batch handoffs, `--units` ids.
- 110: [X][B] "3. When the website extraction manifest has `units: []`, go directly to step 5. For an agent-extracted offer, run `batch-lane.ts rewrite` on the extraction manifest at `/.spec/workspaces/[workspace]/context/development/[project]/manifest.yaml` (never `<output_path>/manifest.yaml`, the page-assembly manifest), with `--units` set to the extraction rows whose `spec_path` is a changed writer page, dispatch dev-extract-batch, then `batch-lane.ts sync <manifest> --units <same ids>`. Before step 4, every selected unit must be `complete` in both manifests."
  - KEY: website lane already skips extraction entirely (empty manifest). The extraction rewrite path is explicitly "agent-extracted offer" = landing lane.
- 111: [X][F] "4. For the agent-extracted offer, rerun `data-extraction-finalize`." — offer-only.
- 112–122: step 5 build-entry command block; no extraction marks.
- 124: [X] "For an agent-extracted offer, pass `--offer-slug <offer-slug>` and omit the website derivation inputs."
- 126: [X][F][B] "For agent-extracted data, plain `create` is not used after finalize, because finalize rewrites page JSON and voids those extraction records…" — all extraction-record logic is about the offer lane.
- NO mention of "approved-save" or `_approved` anywhere in parallel.md (grep: zero hits). Approved-save lives in finished-site-review.md:166 and finalize/coverage.md instead.
- Also relevant: line 216 (Repair lane exits): "…For a derived file, correct the authoritative writer page or composition. A writer correction starts at Selected-page rewrite step 1 and a composition correction goes straight to the build entry in step 5. If the source is already correct, rerun the build entry. For an agent-extracted file, resolve the extraction manifest row from the named data file, then rewrite and sync that extraction id before finalize. The failed assembly template id does not identify the extraction row. Rerun the build entry and gate after the correction." — [X][F]; keyed to agent-extracted (offer) files vs derived (website) files, which already branch to writer/composition correction.
- Lines 405, 412–418: SPLIT-01 example still uses `development-data-extraction` as the canonical triple example.

## 2. `.claude/skills/test-verify/subroutines/verify/finished-site-review.md`

`dev-extract-batch` itself is NEVER named in this file. Extraction references:

- 166: "- `write-batch`: the operator reruns the page through Selected-page rewrite (`.claude/workflow/orchestrator/parallel.md` steps 1–5: writer re-spec/rewrite/review, extraction rewrite + sync, `data-extraction-finalize` rerun, approved-page-data save, build), then this gate reruns."
- 167: "- `design-compose-batch`: dispatch `design-create-compositions` with `mode: direct`, `route: apply-change`… Rerun `composition-maps-finalize` and `composition-maps-impeccable-audit`, then run Selected-page rewrite steps 3 to 5. For step 3, match extraction rows by `spec_path` using the bound composition manifest unit's `content_files` for a custom unit or every `members[].source_ref` for a template unit. Pass the matched extraction `unit_id` values as `--units` to both rewrite and sync. Rerun this gate after the build in step 5. The lane carries no page-assembly step…"

Surrounding routing structure — Step 3 producer dispatch table (lines 110–120), the ONLY producers:
- 112/113/114/116: `dev-assemble-batch` (assembly/rendered-surface/first-screen/card-navigation/action defects)
- 115/117: `design-compose-batch` (composition defects)
- 118: `write-batch` (shape-fit writer flattened)
- 119/120: `operator` (cosmetic / unbindable / component-library gaps)
There is NO extraction producer and NO framework producer in the table. Framework/checker mismatches route to `/seed-issue` per parallel.md:216. Binding details per producer: dev-assemble-batch line 160, design-compose-batch line 161, write-batch line 162; line 164 forces write/design causes to `producer: operator` because `development-render-verify` admits only `dev-assemble-batch` as batch producer. ("Composer" = design-compose-batch; there is no separate "composer" or "assembler" beyond these names.)

## 3. Blueprints

Files: three website blueprints + landing + template. `development-data-extraction` phase has `skill: dev-extract-batch` in ALL of them; prep/finalize are `dev-build-astro` routes `data-extraction-prep`/`data-extraction-finalize` (landing prep route differs: `offer-data-extraction-prep`). `phases/content-extraction.md` is never referenced from blueprints — it is injected into dev-extract-batch workers via the skill's batch units map.

### Website: `.claude/workspaces/website/blueprints/local-business-website.md`
- 163–169: `development-data-extraction-prep` / dev-build-astro / `scope: data-extraction-prep` / `route: data-extraction-prep`
- 170–177: `development-data-extraction` / **171: `skill: dev-extract-batch`** / `scope: data-extraction` / `parallelizable: true`
- 183: `parallel-with: development-data-extraction` (on component-build)
- 188–192: `development-data-extraction-finalize` / dev-build-astro / `route: data-extraction-finalize`
- 193–198: `development-foundation-data-verify` / test-verify / `route: foundation-data` / **198: `repairs_with: dev-extract-batch`**
- 632–635 routing rows (633: `development-data-extraction | dev-extract-batch | data-extraction`)
- 1216–1239 Phase 5 narrative: 1218/1234 name dev-extract-batch; 1239: prep runs `phases/environment-check` + `prep/shared-data-prepass` "before batched extraction"; finalize runs `phases/site-media-publish`.
- 1429: stage table row.

### Website: `.claude/workspaces/website/blueprints/ecommerce-website.md`
- 159–165 prep triple start; **167: `skill: dev-extract-batch`**; 179 parallel-with; 184–188 finalize
- DIFFERENCE: 189–194 `development-foundation-verify` / `route: foundation` (UNSPLIT, not foundation-data) / **194: `repairs_with: dev-extract-batch`**
- 495–496 ascii diagram; 602–605 rows (603: `5a | development-data-extraction | dev-extract-batch`); 1136, 1141, 1174, 1346 narrative.

### Website: `.claude/workspaces/website/blueprints/national-brand-website.md`
- 158–164 prep; **166: `skill: dev-extract-batch`**; 178 parallel-with; 183–187 finalize
- SAME UNSPLIT GATE as ecommerce: 188–193 `development-foundation-verify` / `route: foundation` / **193: `repairs_with: dev-extract-batch`**
- 496–497 diagram; 602–605 rows; 1135, 1161, 1179, 1352 narrative.

### Landing: `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- 130–134: prep with `route: offer-data-extraction-prep` (the one real lane distinction in blueprint YAML)
- 135–139: **136: `skill: dev-extract-batch`**, parallelizable
- 147–151 finalize `route: data-extraction-finalize`
- 152–157: `development-foundation-data-verify` / `route: foundation-data` / **157: `repairs_with: dev-extract-batch`**
- 413–418 routing rows (414: `development-data-extraction | dev-extract-batch | data-extraction | No | Yes`); 832–838, 856, 870, 1117 narrative.

### Template: `.claude/workspaces/global/blueprints/_template.md`
- 80–96 same triple; **85: `skill: dev-extract-batch`**; 97–101 foundation-data-verify **101: `repairs_with: dev-extract-batch`**; 139, 152 narrative.

## 4. `.claude/skills/_shared/scripts/gate-repairs.ts` — missing_fields logic

- 40–49 `ROUTE_KINDS`:
  - 43: `'development-foundation-verify': ['missing_fields']` — used by ecommerce + national-brand website blueprints (unsplit `route: foundation`)
  - 44: `'development-foundation-data-verify': ['missing_fields']` — used by local-business-website + landing + template (split `route: foundation-data`)
  - 45: `'development-foundation-component-verify': ['component']` — the split partner
- 57–61 `REPAIR_OWNERS`: **58: `missing_fields: { skill: 'dev-extract-batch', route: null }`** — the single ownership binding; `component` → dev-build-astro/apply-change. Comment 54–56: "context-build.ts refuses cross-owner repair dispatches against this table."
- 116–122 `checkDoc`: route must be in ROUTE_KINDS; verdict validation.
- 132–150 `checkFinding`: unit_id/kind/path non-empty, items non-empty on fail.
- Website vs landing distinction in this file: NONE. Both lanes map `missing_fields` to dev-extract-batch identically. The lane distinction lives in the findings producer `verify/content-extraction-coverage.md`: lines 61–67 — website script-generated pages get `unit_id: script:<family>/<page-id>` with `producer`/`spec_path` naming `extract-template-family.ts` plus required `context_paths`; batch-unit-backed findings (offer lane real units) resolve through the extraction manifest. `foundation-verify` vs `foundation-data-verify` is a per-blueprint split difference, not a website/landing difference.
- CAUTION: `.claude/hooks/types/contracts.ts:229` and `.claude/hooks/infrastructure/handoff-resolver.ts:1091` use `missing_fields` as a resolver output key (missing INPUT fields) — unrelated to the repair kind; do not confuse when grepping.

## 5. `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (1307 lines)

- Header 3: "post-extraction function check (agent-content-extraction D3/D4)".
- Lane decision, `main()` 895–945: `censusMode` at 900 — landing lane = `--landing-census` + `--offer-slug` (901–905, mutually exclusive with `--writer-manifest`); batch lane = `--writer-manifest` (906–908, required otherwise). Census loading 923–934 via `loadCensus` from `_shared/scripts/family-membership.ts` (imported 108).
- Producer tagging 111–124: `const PRODUCER = 'dev-extract-batch'` (111); `producerOf()` 120–124 maps `binding-missing/binding-invalid/n1-unresolved` → design-create-compositions, `props-unavailable` → dev-build-astro, everything else → dev-extract-batch. Used at 1078, 1200, 1270.
- `splitTitleDescription` imported 106 from `./lib/composition/section-contract.js`, used ONCE at 480 inside `synthesize()` (368–~694): credits a list unit split by the extractor into `{title, description}` items of one array prop (comment 475–476 "The extractor splits list lines into fields of one item"). Lane-neutral.
- Landing-specific parts: `isLandingCopyMarkdown` (import 102, used 865 in checkSecondaryUnit and 1119 in main loop, feeds `buildInventory` 1120–1121); census mode branches; `--component-root` = `src/offers/<slug>/components` for offer builds (43–48, 946–950).
- Batch-lane-only inputs: `--writer-manifest`, `--secondary` (33–41, 936–944); `--ia` (231–243 iaRoutes, 1068).
- Lane-neutral core: `synthesize` 368–694, `auditCoverage` 695–721, `checkLeafTargets` 797–830, `checkSecondaryUnit` 831–893, log-facts gate 972–1053, per-unit loop 1056–1290, emit 1298–1304 (`unbound-unit` prints as non-blocking `EVIDENCE`).
- IMPORTANT lane fact: per `phases/content-extraction.md:253` the website lane SKIPS this check entirely ("Offer/batch lane only — the website lane's derived files carry their own misfit gate"). `finalize/coverage.md` website lane (line 98) only diffs/saves approved data. The checker's active production use is the offer/landing lane; `--writer-manifest` mode mainly serves fixtures and the retired small-page-count website fallback.

### `scripts/verify-check-extracted-entries-fixtures.ts` (193 lines)
Fixture runner over `test/check-extracted-entries/*/fixture.json` (60 case dirs). Per run asserts: exact exit status (0 pass / 1 fail), exact blocking-finding count (`expectCount` or number of `expectIncludes`), `expectIncludes` substrings among blocking lines, `expectEvidence` substrings + exact evidence-line count, empty stderr (no HALT). Pins lane wiring: `landing_census` fixture field → `--landing-census` + `--offer-slug` INSTEAD of writer-manifest/secondary (lines 135–141); only the `offer-census` case dir uses it. `landing-full`/`landing-labels` despite their names use `writer-manifest.yaml` + `secondary.txt` (batch-lane mode). Also pins unit-outcomes.json log resolution (@root substitution), optional `--log`, `EVIDENCE` never counted in exit code.

### `.claude/skills/dev-build-astro/scripts/approved-page-data.js`
- 3: "approved saved revision for extracted page data (agent-content-extraction D7)". 8–9, 23: `save` mirrors extraction-output files into `<data-root>/_approved/`, excluding `shared/` (prepass-owned), `_approved`, `_*`; `diff` reports drift vs mirror. Used on BOTH lanes per finalize/coverage.md 98 (website) and 122 (offer). Page assembly reads from `_approved/` (content-extraction.md:253).

## 6. `targeted/missing-fields` references repo-wide

Definition: `.claude/skills/dev-build-astro/subroutines/targeted/missing-fields.md` (107 lines). Frontmatter 1–98 (website-blueprint variants 73–97); body 100–106: "A repair unit whose `repair.kind` is `missing_fields`. `repair.items` names the fields the extracted data file is missing; `path` is the existing data file; `spec_path` is the unit spec; `output_path` is where the corrected data file goes." Steps 1–4 plus EmDash branch.
References (excluding node_modules; complete list):
- `.claude/skills/dev-extract-batch/SKILL.md:18` — `missing_fields: targeted/missing-fields` (batch repairs map)
- `.claude/skills/dev-build-astro/SKILL.md:233` — library binding `targeted/missing-fields: { libraries: [libraries/content-separation-patterns.md] }`
- `.claude/skills/dev-build-astro/SKILL.md:389` — subroutine table row "Repair an extracted content data file that a gate flagged for missing fields… A repair unit carries `repair.kind: missing_fields`."
- `.claude/skills/dev-build-astro/kit/ownership-record.md:42` — ownership row
- `.claude/hooks/tests/context-loading-coverage.md:58` — coverage table entry
- `.claude/hooks/tests/apply-change-routes.test.ts:236` — expects dev-extract-batch + missing_fields → this subroutine
- `.claude/hooks/tests/batch-library-map.test.ts:163` — expects injected subroutine selection
- `.claude/hooks/tests/gate-repairs-adapter.test.ts:395` — expects `## Subroutine: targeted/missing-fields` in injected context
- `.claude/hooks/tests/inject-context.test.ts:580` — same expectation
- `.claude/hooks/tests/validate-handoff-schema.test.ts:1094, 1397, 4154` — handoff schema entries
`targeted/missing_fields` (underscore): ZERO matches repo-wide, including fixtures.

## 7. `.claude/skills/dev-extract-batch/` contents and references

Files in the skill dir: ONE file only — `SKILL.md` (4442 bytes). Key content: frontmatter 2–22 (`context: fork`, `agent: general-purpose`, `background: true`, `model: claude-sonnet-5-5`, `effort: high`); batch block 13–22: `parent: dev-build-astro`, `units: { page: phases/content-extraction }` (16), `repairs: { missing_fields: targeted/missing-fields }` (18), `reads: create [spec_path, context_paths] / repair [spec_path, path, context_paths]` (20–21); 10 inject-context `!` lines 34–43; worker protocol body (two-turn read/write, units[] log frontmatter).

Non-test/non-fixture references, grouped (W=website, L=landing/offer, S=shared/agnostic):

PRODUCTION:
- `.claude/skills/_shared/scripts/gate-repairs.ts:58` — REPAIR_OWNERS missing_fields → dev-extract-batch [S]
- `.claude/skills/_shared/scripts/batch-lane.ts:558` — `if (manifestAbs === null && skill !== 'dev-extract-batch')` special-case manifest resolution [S]
- `.claude/skills/_shared/scripts/unit-outcomes.ts:347` — `skill === 'dev-extract-batch' && unit?.review_only === true` → 'extraction-review' kind [S, retired-mode remnant]
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js:57,111,114` — PRODUCER constant + comments [L mostly, see item 5]
- `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md:110,160` — producer-defect branch: only dev-extract-batch findings are repaired in the data flow [L]
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md:69` — "Uses `prep/compute-content-batch-assignments` for partitioning and `dev-extract-batch` workers for execution. The website lane … derives the same files by script; Steps 2-4 apply to the offer/batch flow and the small-page-count fallback only." [L + W-fallback]
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md:68,173,275,279,289` — every page unit dispatched to dev-extract-batch; website lane emits zero units (165, 188, 223) [L units, W zero-form]
- `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md:67` — script-producer finding "context_paths … is required by dev-extract-batch" [W script lane + L]
- `.claude/skills/test-audit-technical-seo/SKILL.md:23` — deliverable consumer entry `skill: dev-extract-batch` for `meta-mapping` [S]
- `.claude/workflow/effort-pins/dev-extract-batch.md:1,10` — effort pin basis doc [S]
- `.claude/workflow/scripts/contracts-verify.ts:456` — EFFORT_ORACLE entry [S]
- `.claude/workflow/orchestrator/parallel.md:110` — Selected-page rewrite step 3 dispatch [L]
- `.claude/workflow/scripts/run-context-acceptance.ts:922,923,979`; `run-extract-worker-reads-proof.ts:6,34,508`; `run-unit-outcome-proof.ts:11,143,526,530`; `check-unit-outcome-proof.test.ts:52` — proof harnesses [S]
- Blueprints (item 3): `_template.md` [S], `advertising-landing-page.md` [L], three website blueprints [W]

TESTS (`.claude/hooks/tests/`, harness pins [S]): apply-change-routes.test.ts:234; batch-lane-fixtures.test.ts:5,11,256,298,299,314,317,336,337,342,345,361,368,388,390,395,412,914,966,1009,1023; batch-library-map.test.ts:114,132,157,159; batch-size-fit.test.ts:103,290; blueprint-phase-split.test.ts:43,48,204,223; context-loading-coverage.md:66; context-paging-walk.test.ts:216; foundation-split-acceptance.test.ts:173,179,233,428; gate-repairs-adapter.test.ts:382,393; heading-only-extraction.test.ts:103; inject-context.test.ts:455,470,477,563,566,578,591 (cross-owner refusal both directions); page-data-guidance.test.ts:55,61 ("the recorded dev-extract-batch stand-in is gone"); parallel-with-phase-flow.test.ts:153; phase-decomposition-rules.test.ts:141 (website blueprint!),205 (landing); repair-rule-text.test.ts:209; satellite-page-currency.test.ts:603,604,650; slot-render.test.ts:32; unit-outcomes.test.ts:390,746,749,768,771; writer-proof.test.ts:6,202,204.

FIXTURES: 203 files under `.claude/hooks/tests/fixtures/` mention dev-extract-batch — top groups: client-voice-spine 85 (incl. real `website/rewrite` recordings of extraction dispatches: `website/rewrite/03-extract-1/` and `07-extract-rewrite-1/` handoffs+transcripts+`artifacts/.../logs/development/dev-extract-batch/*.md` and `orchestrator/handoffs/website-extract-r1-b1.json`, `website-extract-r2-b1.json` — these pin the CURRENT pre-removal website rewrite extraction flow), ia-spine 24, unit-outcome 13 (incl. `unit-outcome/extraction-review/`), context-delivery 12, composition-spine 11, writer-proof 10, plus smaller groups. Also `.claude/workflow/scripts/recordings/variant-count-proofs/**.jsonl` transcripts.

## 8. `.claude/hooks/tests/gate-repairs-adapter.test.ts` — missing-fields coverage

- 177–185 ROUTES table: 179 `{ route: 'development-foundation-verify', kinds: ['missing_fields'] }` and 180 `{ route: 'development-foundation-data-verify', kinds: ['missing_fields'] }` — per-route adapter test writes fail-verdict findings and asserts exact envelope.
- 329–348 "split foundation checks refuse each other's kind with no file": data-verify+`component` and component-verify+`missing_fields` (332) both exit 1 `UNMAPPABLE_FINDING:<route>:<kind>:<unit>` with no repairs file written.
- 350–396 script-producer test: `unit_id: 'script:services/braunfels'`, kind missing_fields, producer+spec_path = `extract-template-family.ts`, context_paths → emit exit 0 with verbatim repairs (372–375); then `batch-lane repair … dev-extract-batch` produces one handoff carrying context_paths/producer/spec_path (382–390); inject-context output contains `## Subroutine: targeted/missing-fields` (393–395). This pins the website script-lane repair flow END TO END through dev-extract-batch — removing the skill breaks this pinned path.

## 9. `phases/content-extraction.md` — who references it

File: `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` (318 lines). Non-fixture/non-test references:
- `.claude/skills/dev-extract-batch/SKILL.md:16` — `units: page: phases/content-extraction` — the worker injection hook, THE load-bearing reference for batch extraction
- `.claude/skills/dev-build-astro/SKILL.md:193` (library binding), 360 (subroutine table), 439, 441, 449, 461 (principles rows)
- `.claude/skills/dev-build-astro/kit/ownership-record.md:18` — ownership row for `development-data-extraction`
- `.claude/skills/dev-build-astro/kit/contracts.md:349` — "Documented here and in `content-extraction.md` Mode A step 3b"
- `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md:184`; `libraries/typed-nav-rendering.md:3` — canonical dataset / navigation-spec contracts cite its Step 2.6
- `.claude/skills/design-create-components/libraries/canonical-sections/service-area-grid.md:58` — per-service variant dataset reference
- `.claude/docs/canonical-data-sources.md:64` — Step 2.6 demand-driven generation + HALT behavior
- `.claude/skills/dev-build-astro/scripts/approved-page-data.js:3` and `check-extracted-entries.js:3` — "(agent-content-extraction D7)" / "D3/D4" provenance comments
- `.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md:45` — "see dev-build-astro/subroutines/phases/content-extraction.md for production version"
- `.claude/skills/_shared/scripts/image-slot-assignment.ts:448` — comment
- Input-description boilerplate "content-extraction fallback when _navigation-spec.json is absent": dev-build-astro/SKILL.md:46, analytics/apply-config.md:43, analytics/consent-lifecycle.md:43, analytics/ga4-direct.md:43, analytics/gtm.md:43, phases/build-verify.md:53, targeted/missing-fields.md:43, targeted/failing-checks.md:43, targeted/rendered-review.md:40
- `phases/whole-skill-default.md:302,357,467,476` — whole-skill path embeds content-extraction behavior
- `prep/compute-content-batch-assignments.md`, `prep/shared-data-prepass.md:57`, `prep/compute-batch-assignments.md:36` — cross-references
- Tests: batch-library-map.test.ts:162, page-data-guidance.test.ts:213–214, reader-consistency.test.ts:156, validate-handoff-schema.test.ts:1033–1034,1085,1143, context-loading-coverage.md:58, composition-spine.test.ts:3, contracts-verify.test.ts:146, family-membership-spine.test.ts:466,474,498,506
- DISTINGUISH: `verify/content-extraction-coverage` (test-verify subroutine) is a different artifact, referenced by meta-create-blueprint/SKILL.md:317, test-verify/SKILL.md:83,131,134,318, workflow/orchestrator/verification.md:36, workflow/phase-decomposition-rules.md:27.

## 10. `prep/compute-content-batch-assignments.md`

EXISTS at `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (318 lines) and heavily mentions family/extraction units. Relevant lines:
- 6–11 frontmatter: "partitions content extraction into agent units (one per page: CUSTOM, every family member, and SECONDARY)… Website runs emit the zero-unit form: derived pages get no page unit and the manifest carries units: []."
- 68: "Every page is extracted by a `dev-extract-batch` worker; there is no script lane and no review lane."
- 115–155 Step 1 Resolve Family Membership: landing shape via `--landing-census`/`--offer-slug` (119–132), website shape via `--writer-manifest`/`--secondary` (134–153); classifies custom/family/secondary/status; "The `status` set … extracts by derivation, never by batch unit" (149).
- 163–173 Step 3: "Website lane (`offer_slug` absent): zero agent units…" (165); offer lane units one page unit per CUSTOM/family member/SECONDARY (167–171); "Every page unit is dispatched to `dev-extract-batch`… maps `unit_type: page` only" (173).
- 186–188 Step 4: website lane stages zero-unit form (`total_pages: 0 … batches: [], rounds: []`).
- 219–273 Step 4.5: website manifest = `units: []` with only blueprint/output_dir (223–231); offer lane full unit rows with spec_path/context_paths (233–273).
- 275: "The remaining unit fields below describe the offer-lane units; the website lane emits none."
- 289 Step 4.6: fit check run against dev-extract-batch.
- 312 validation: "website lane emits `units: []`".

## Removal blast radius summary

1. Vestigial-on-website text (safe-ish removals): the three website blueprints' `skill: dev-extract-batch` / `repairs_with: dev-extract-batch` rows and phase narrative; parallel.md steps 3/4 already branch away for website; compute-content-batch-assignments zero-unit form is current website behavior.
2. Shared blocking pins: gate-repairs.ts REPAIR_OWNERS:58 + ROUTE_KINDS:43–44 — `missing_fields` has NO other owner; the website script-lane repair (`script:<family>/<page>` findings, pinned end-to-end in gate-repairs-adapter.test.ts:350–396) flows through dev-extract-batch today. Any removal must re-home missing_fields repair or the foundation-data gates lose their repair lane.
3. Landing lane hard dependency: advertising-landing-page extraction is REAL batch work through dev-extract-batch; check-extracted-entries `--landing-census` mode, coverage.md offer lane, and the offer-census fixture all assume it. Deleting the skill outright breaks the landing blueprint, `_template.md`, phase-decomposition-rules.test.ts:205, blueprint-phase-split.test.ts:43,48,204,223.
4. Effort/contracts pins: contracts-verify.ts:456 + effort-pins/dev-extract-batch.md + slot-render/context-paging/inject-context tests fail validation if the skill file disappears without updating oracle tables.
5. Fixture mass: 203 fixture files (85 client-voice-spine incl. real website-rewrite extraction recordings) reference the skill; writer-proof.test.ts:202–204 expects exactly one dev-extract-batch dispatch — these pin pre-removal behavior and need re-recording or fixture edits.
