# U3 ledger — schema spine trim

Written 2026-12-04 by worker U3 at worktree `site-build-spine-trim-u3`, creation commit 2b138838597f56d5968d624f2b8914faf46267af.

Rule (D2): the after-run case list plus this ledger's KEEP/MERGE entries account exactly for the baseline case list. Every baseline case appears exactly once below as KEEP, MERGE (name changed, assertions kept or folded) or DROP. The junit diff (normalized testcase names) equals this ledger exactly. After XML: `implementation/after-u3-schema-spine.xml` (29 cases); baseline: `implementation/baseline/schema-spine.xml` (38 cases).

## schema-spine.test.ts — 38 baseline → 29 after

Normalized diff (gone = baseline names replaced or dropped, added = merged names):

```
+ stage 7 :: records one dev-assemble-batch dispatch at its pin, finishing DONE, on a custom-plus-family handoff whose output holds every page
+ stages 1-3 :: producer-{local,national,ecommerce} records one test-audit-technical-seo dispatch at its pin, finishing DONE, from the page plan and wireframes
+ stages 8-9 :: astro build emits every emitted route plus the build records, the thank-you route noindexed
- (11 baseline names, itemized below)
```

### stage table (2 → 0)

- DROP `lists all 10 stages exactly once` — R-REC: fixture metadata table, not a pipeline outcome; not in the binding keep list. (Note: composition/csp merged theirs because their tables classify owned/unowned stand-ins; schema's table only repeats recording/real modes already exercised by the cases themselves.)
- DROP `recording stages are 1,2,3,7; the rest run real code` — R-REC: same.

### stages 1-3 producer recordings (6 → 3)

- MERGE `producer-X records one test-audit-technical-seo dispatch with the pinned tier` + `producer-X recorded plan was made from the page plan and wireframes and passes the planning check` → `producer-X records one test-audit-technical-seo dispatch at its pin, finishing DONE, from the page plan and wireframes` (×3) — collapsed recording case per plan (dispatch+skill+tier+DONE verdict) with the input-shape assertions (page_plan_path/wireframes_path/business_data_path present, ia_path absent) and meta-mapping route/H1 rows folded in; the `check-seo-plan.ts` replay arm is hoisted to start position (D8, below) so it runs once ahead of the first stage case.
- Inside the merge: DROP `handoff.$schema === 'handoff-v1'` pin (R-DETAIL: boilerplate repeated per recording, per plan line 19); DROP the schema-recommendations.md existsSync arm (R-DUP: stage-4 parses the same file); DROP argv/cwd pins and meta.json key pins inside the shared `assertRecording` (R-REC: capture-launcher hygiene, per plan R-DETAIL/R-REC classes).

### stage 4 shared reader (4 → 4)

KEEP all four: `producer-{local,national,ecommerce} artifact parses to scope X` (3 scopes) + `local plan binds exactly the fixture planned routes` — parse outcomes and route binding, plan-explicit.

### stage 5 injector, stage 6 create (1+1 → 1+1)

KEEP both unchanged: `injector resolves every planned route with no residual declared token`; `the emitted batch handoff carries custom units and one family unit, all without schema_facts`.

### stage 7 worker recording (5 → 4)

- MERGE `records one dev-assemble-batch dispatch on a custom-plus-family handoff` + `recorded output holds every custom page plus the family root rest route file` → `records one dev-assemble-batch dispatch at its pin, finishing DONE, on a custom-plus-family handoff whose output holds every page` — collapsed recording case (dispatch+skill+tier+DONE) with the handoff item/schema_facts/input/objective assertions and the output-files assertions folded in. The output-files arm is what criterion 5's planted red surfaces at; folding keeps that surface inside stage 7.
- KEEP `the recorded rest route file imports the facts file and inlines no graph` — facts-import.
- KEEP `the recorded worker never reads the facts file by any tool` — read boundary.
- KEEP `the recorded worker log binds every composition member` — member-bindings.

### stages 8-9 build/records/gate (6 → 5)

- MERGE `the thank-you route ships a noindex robots meta` → folded as one arm into `astro build emits every emitted route plus the build records, the thank-you route noindexed` — plan-explicit ledgered MERGE (the noindex assertion is one byte-needle over the same built output the build case already loads).
- KEEP `the configured schema-conformance gate passes on the built output` — gate verdict.
- KEEP `every built page graph equals its facts file row; the rowless member emits none` — graph-equality.
- KEEP `one facts file edit reaches only its own member page on rebuild` — mutation-propagation.
- KEEP `built HOME opening hours equal the supplied business hours` — opening-hours fidelity.

### stage 11 (2 → 2)

KEEP both: `a generated 404 carries its injected graph and passes the gate`, `a planned noindex route with no built page fails SCHEMA_PLANNED_ROUTE_MISSING`.

### stage 10 repair (2 → 1)

- KEEP `a real gate failure on drain-cleaning feeds emit and repair with no facts join` — end-to-end: live gate failure → emitted SCHEMA_* findings → gate-repairs emit → batch-lane repair staging with no facts join.
- DROP `a failing family unit emits a repair handoff carrying no schema_facts` — R-DUP per plan §4.2/brief: same verdict (repair handoff carries the family unit with no schema_facts), weaker proof (staged synthetic findings only); the kept end-to-end case emits the same handoff shape from a real gate failure.

### negative matrix (7 → 6)

KEEP six: `undeclared bracketed copy stays non-blocking` (residual-token boundary), `the real declared HH:MM token blocks when its fact is missing` (SCHEMA_RESIDUAL_TOKEN), `a required relationship removed from a built page names route and edge` (SCHEMA_PLANNED_CONTENT_MISSING), `a planned noindex route is still checked` (noindex routes stay in scope), `schema-recommendations.md without the marker fails SCHEMA_PLAN_MISSING` (SCHEMA_PLAN_MISSING), `a second valid ld+json block degrades to SCHEMA_REVIEW findings, exit 0` (DOUBLE_JSONLD review-only).
- DROP `planned route removed from built output names SCHEMA_PLANNED_ROUTE_MISSING` — R-DUP: same finding code and same verdict class as the kept stage-11 `SCHEMA_PLANNED_ROUTE_MISSING` case; brief counts exactly six distinct negative-matrix cases.

### office coordinates (2 → 2)

KEEP both: `storefront routes carry their office coordinates, the null storefront and the SAB route carry no geo, and the gate passes` (distinct token/geo verdict), `the recorded producer-local plan binds no geo on any route` (criterion-4 binding verdict).

## Validator hoist (D8)

`check-seo-plan.ts` hoisted to `beforeAll` at start position: one invocation per producer stage over the committed inputs (`family/plan/<scope>/page-plan.yaml`, `wireframes/`, `business/`) against the recorded deliverables (`recordings/<stage>/output/`), exit 0 asserted. A tampered committed input fails the spine before its first stage case.

Tamper-red proof (criterion 4): one byte corrupted in `recordings/producer-local/output/schema-recommendations.md` — the `/contact/` schema-sources entry `section` value `"body"` → `"bofy"` — makes the standalone validator print `SEO_PLAN_SECTION_MISSING /contact/ [page-url]#webpage section bofy is not in stem secondary-contact` and exit 1. Spine run with the corruption in place: `check u3-red-validator-tamper2: 1` — `(fail) (unnamed)` at line 128 (the beforeAll assertion), 0 pass / 0 cases run: the file fails ahead of the first stage case. Restored with `git checkout` immediately after; sha256 after restore `1f354827c30166fe8816d0c3aa2c9a8847494252622275f8e573adaab9b51f06` = HEAD.

Coverage note (ledgered, not a patch): the validator checks meta rows, schema-sources resolution, H1 duplication and keyword fidelity against the planning inputs. It does not compare the schema-plan route key set against the page plan — a first attempt corrupting a schema-plan route key (`/contact/` → `/contacu/`) passes the validator clean (`check u3-red-validator-tamper: 1` showed red only downstream at stage-4/5 consumers). The `bofy` byte sits inside validator coverage.

## Planted reds (criteria 4-5) — captured, restored, fixtures clean after

- Criterion 4 validator tamper: `check u3-red-validator-tamper2: 1` (above). The earlier same-file attempt at the route-key byte: `check u3-red-validator-tamper: 1` (red downstream, validator blind spot — recorded, not the proof).
- Criterion 5 output-files: deleted `recordings/worker/output/site/src/pages/index.astro` in place → `check u3-red-output-files: 1` — first failure exactly at `stage 7 :: records one dev-assemble-batch dispatch … whose output holds every page` (the folded output-files arm), plus downstream build/gate cases that consume the missing page. 20 pass / 9 fail. Restored with `git checkout`; `git status` clean of the file after.
- Existing negative cases counting as planted-defect proofs by construction: the rewriteJsonLd mutation family (`undeclared bracketed copy` boundary, `HH:MM token blocks`, `required relationship removed`, `noindex route still checked`, `second ld+json block`), the stage-11 `planned noindex route with no built page` mutation, the plan-marker strip case, and the stage-10 real-gate-failure case (itself a planted defect feeding the repair chain end to end). All green in the final suite.

## Transcript strip — byte counts before → after

Rule applied (identical to U2's strip): every entry keeps `type`, `agentId`, `sessionId`; assistant entries additionally keep `effort`, `message.model` and `message.content` reduced to `tool_use` blocks holding `{type, id, name}` plus `input` filtered to exactly the keys the worker facts-read scan judges: `file_path`, `path`, `command`. No tool_result content is kept — the schema spine has no consumer of tool_result payloads (unlike composition finalize). `api-request-blob` rows are stripped to the same envelope (droppable mirrors, kept only as bare rows so entry-level cardinality is unchanged).

| transcript | before | after | reduction |
|---|---|---|---|
| producer-local/transcript-child.jsonl | 820475 | 30014 | 96.3% |
| producer-national/transcript-child.jsonl | 753172 | 24472 | 96.7% |
| producer-ecommerce/transcript-child.jsonl | 730875 | 31346 | 95.7% |
| worker/transcript-child.jsonl | 812968 | 14632 | 98.2% |
| **total** | **3117490** | **100464** | **96.8%** |

Every transcript beats the ≥70% target. Spine green after strip: `check u3-stripped-schema-spine: 0` (29 pass) — tier checks and the facts-read scan unaffected.

## Frozen-input determination (criterion 3) — capture.ts read before any deletion

`scripts/capture.ts` consumes: `family/workspace/` (copyDir), `family/plan/{local,national,ecommerce}/` (page-plan.yaml copyFile + wireframes/ + business/ copyDirs), `family/specs/`, `family/compositions/`, `family/objective.md`, `family/facts.json`, `fixture-site/` wholesale, and `recordings/producer-local/output/schema-recommendations.md` (worker-stage input). Everything else under `recordings/` is capture OUTPUT (regenerated per run; the capture writes them, never reads them — except the one worker-stage input above).

End-state verification: `capture.ts` sha256 `baeb50dda86e039af4d3305476a681eea92247fb5cb3bca23a1a3273033b74e8` = git HEAD (MATCH). `git diff HEAD` over `family/`, `fixture-site/` and `scripts/`: the only entries are the two deleted `family/ia/{local,national}.md` files, which capture.ts never reads (it seeds no IA input — the handoff it emits carries `page_plan_path`/`wireframes_path`/`business_data_path` and the spine asserts `ia_path` absent). Every byte capture.ts consumes is unchanged; `fixture-site/**` has zero deletions. `recordings/producer-local/output/schema-recommendations.md` sha256 `1f354827c30166fe8816d0c3aa2c9a8847494252622275f8e573adaab9b51f06` = HEAD.

## Fixture deletions — 40 files, each with reason. Restorations: none needed (every reader green on first pass).

Retention rule applied to recording output: keep files a test reads, capture-consumed inputs (frozen), and unique provenance artifacts; delete junk (payload dumps, caches), accidental runtime state, and byte-identical duplicates of frozen `family/`/`fixture-site/` files that no test reads at the recording path.

- `recordings/*/captures/` (12 files, 4 stages) — hook payload dumps written by capture with computed (session-id) names; no test reads them (U6's hook-capture precedent).
- `recordings/worker/output/site/.astro/` (2 files) — astro build cache accidentally committed inside the recorded output tree; no reader; deleting them is what keeps `bun run hooks:typecheck` honest (they are ambient astro cache, not sources).
- `recordings/worker/output/site/.build-published.json` — build record emitted by a build that ran in the consumer, not by the worker session; accidental commit; no reader.
- `recordings/worker/output/site/src/pages/.gitkeep` — placeholder; the pages dir holds real files; no reader.
- `recordings/worker/output/site/src/data/**` (7 files: pages×3, services×2, shared/business.json, shared/schema-facts.json) — wholesale consumer-copy duplicates of `fixture-site/src/data/**` (the schema-facts copy duplicates the kept `recordings/worker/inputs/schema-facts.json`); the spine reads member data from `fixture-site`, nothing reads the recording-path copies.
- `recordings/worker/output/site/{astro.config.mjs,build-origin.cjs,_component-map.json}` + `src/components/ContentBlock.astro` + `src/layouts/BaseLayout.astro` — wholesale-copy duplicates of `fixture-site` skeleton files, unread at the recording path; the spine copies only `output/site/src/pages` into build projects.
- `recordings/worker/inputs/specs/*.yaml` (3) + `inputs/compositions/{contact,home,thank-you}.json` (3) + `inputs/facts.json` + `inputs/schema-recommendations.md` — byte-identical duplicates of the frozen `family/specs|compositions|facts.json` files and of `recordings/producer-local/output/schema-recommendations.md`; no test reads them at the recording path (`inputs/compositions/service.json` IS read by the spine FAMILY_MEMBERS resolution and stays; unique capture-written artifacts `inputs/manifest.yaml`, `inputs/_batch-assignments.yaml`, `inputs/schema-facts.json` stay as provenance).
- `recordings/producer-local/output/facts.json` — byte-identical duplicate of `family/facts.json`; capture copies it for the verifier but the verifier reads no facts file (verify-schema-conformance.js has no facts input); no test reads it.
- `stages.json` — fixture metadata table; its only reader was the dropped stage-table cases.
- `family/ia/local.md`, `family/ia/national.md` — no reader anywhere in the repo and no capture input binding (only `ecommerce.md` is read, by keyword-intent.test.ts; it stays).

## Deletion-run evidence (every section-6 reader green after all deletions, each through run-check)

```
check u3-delrun-schema-spine: 0             (29 pass)
check u3-delrun-batch-lane-fixtures: 0      (26 pass)
check u3-delrun-batch-library-map: 0        (6 pass)
check u3-delrun-handoff-resolver: 0         (150 pass)
check u3-delrun-ia-spine: 0                 (206 pass)
check u3-delrun-keyword-intent: 0           (17 pass)
check u3-delrun-recording-driver-cleanup: 0 (12 pass)
check u3-delrun-validate-handoff-schema: 0  (323 pass — wait-bucket, runs green)
check u3-delrun-section-reader: 0           (12 pass)
check u3-delrun-meta-row-edits: 0           (10 pass)
check u3-delrun-meta-content-coverage: 0    (9 pass)
```

Second pass after the late `output/facts.json` deletion (readers touching recordings/*/output): `check u3-delrun2-schema-spine: 0`, `check u3-delrun2-ia-spine: 0` (206 pass), `check u3-delrun2-meta-row-edits: 0`, `check u3-delrun2-meta-content-coverage: 0` — all green. The remaining readers (`batch-lane-fixtures`, `batch-library-map`, `handoff-resolver`, `keyword-intent`, `recording-driver-cleanup`, `validate-handoff-schema`, `section-reader`) reference no producer output/facts path and were green in pass one with all other deletions already applied.

## Typecheck (criterion 3)

`check u3-typecheck: 0` — `bun run hooks:typecheck` green with all deletions applied (the deleted `.ts` files under recordings — none — plus the `.astro/*.d.ts` cache files removed no import target of any remaining `.ts`; `section-content.ts` in both trees typechecks).

## T2 after-run junit evidence

`check u3-final-schema-spine: 0` — 29 pass, junit XML copied to `implementation/after-u3-schema-spine.xml`. Normalized diff vs `implementation/baseline/schema-spine.xml`: added 4 merged/collapsed names, gone 11 baseline names — exact match to this ledger, no other differences, no skipped cases.

## Duplicates check (fixture-trim step 3)

Beyond the deletion list: `recordings/worker/output/site/src/utils/section-content.ts` is byte-identical to `fixture-site/src/utils/section-content.ts` but is directly read by `dev-build-astro/test/section-reader.test.ts` (the test pins the recorded copy staying as-recorded) — stays. `recordings/worker/inputs/compositions/service.json` duplicates `family/compositions/service.json` but is the spine's FAMILY_MEMBERS resolution source — stays. `recordings/worker/handoff.json` is read by batch-library-map; producer handoff.json files are read by ia-spine — stay. `recordings/producer-local/output/schema-recommendations.md` duplicates `recordings/worker/inputs/schema-recommendations.md` — the inputs copy was the unread one (deleted); the output copy is the spine's PLAN_MD and a frozen worker-stage capture input — stays. `recordings/README.md` and `recordings/*/meta.json` have no test reader but are the T5 recording stamps/provenance docs (audit names them; no-patching rule treats them as recording metadata) — stay, matching U2's retention.

## Size

Fixture folder: 148 files / 3.5MB (inventory baseline; du-reported 3.8M at check-out) → 108 files / 356364 bytes (~348KB). Transcripts account for 100464 bytes of the remainder.

## Log paths

All run-check logs under `implementation/`, pattern `check-u3-*.log`; typecheck capture logs `capture-u3-typecheck-*`. After XML at `implementation/after-u3-schema-spine.xml`.
