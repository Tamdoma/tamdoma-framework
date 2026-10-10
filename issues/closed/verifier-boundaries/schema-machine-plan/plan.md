# Plan: schema-machine-plan

Synthesis for leaf `schema-machine-plan` (debate: no — direct from brief + design, resolved against live surfaces at a1805af10).

## Read-first paths

- `docs/reference-index.md` (grounding index)
- Design/brief: this leaf's `brief.md`, `design.md`
- Producer: `.claude/skills/test-audit-technical-seo/kit/schema-recommendations-template.md`; `subroutines/planning/{schema-recommendation,national-schema-recommendation,ecommerce-schema-recommendation}.md`
- Reader home: `.claude/skills/_shared/libraries/` (sibling examples: `meta-slice`, `page-map`, `atomic-write`)
- Injection: `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` (Step 2.1 per-unit `fidelity_source` is the precedent); `.claude/skills/_shared/scripts/{batch-size-fit.ts,batch-lane.ts,context-build.ts}`; `.claude/skills/dev-assemble-batch/SKILL.md`; `.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`
- Verifier/finalize: `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js`, `scripts/lib/dist-dir.js`, `scripts/fixtures/schema-conformance/`, `subroutines/finalize/page-assembly-finalize.md` Step 9, `subroutines/phases/post-build-gate.md` :200, `verification-gates.json` :122-131
- Repair flow: `test-verify` `gate-repairs.ts` (ROUTE_KINDS) → `batch-lane.ts repair` → `.claude/workflow/orchestrator/parallel.md` :95,184,207
- Spine precedent + launcher: `.claude/hooks/tests/composition-spine.test.ts`, `.claude/hooks/tests/fixtures/composition-spine/`; `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession` :197, `buildArgv` :110-121, `checkChildTier` :202); `.claude/workflow/scripts/{run-context-acceptance.ts,context-acceptance-consumer.ts}` (CONSUMER_ROOT :29)
- Lessons: `learnings/LESSONS.md` :104 (share one function writer/checker; real upstream fixtures; thin real pipeline early), :101 (dual route derivation divergence), :105 (assert guarded evidence file exists), :155 (bun install before checks)
- Stale-citation corrections in design (use these anchors): verifier TOKEN_PATTERN :13, spec read :50-58, ID checks :166/:190, token check :172, noindex :208, DOUBLE_JSONLD :218-220, @graph select :217-227, CLI :365-386; schema-graph-rendering token table :38-45; post-build-gate schema call :200; finalize Step 9 :252-258; dispatch flow in `dev-build-astro/SKILL.md` :408-419, not `page-assembly.md`.

## Decisions

- **D1 — Plan block syntax.** `schema-recommendations.md` stays the one artifact. One HTML-comment marker `<!-- schema-plan:v1 -->` directly opens a single fenced ```json block containing the plan. That block is the only machine-read region; prose and other fenced examples remain human documentation. Chosen over a `##` heading because the marker is resilient to heading edits and is literally the "explicitly marked" requirement. Foreclosed per design: whole-file JSON.parse of the .md, reading unmarked fenced examples, a separate JSON authority.
- **D2 — Plan schema (`plan_format: "schema-plan/v1"`).** Keys: `scope` (`local|national|ecommerce`), `producer_revision` (string the producer stamps), `tokens` (declared substitution-token names, e.g. `site-url`, `business-name`), `templates` (named template graphs: `{ "<name>": { "@type": [...], "ids": {...}, "required_entities": [...], "required_properties": {...}, "required_relationships": [{ "from": "@id-pattern", "via": "property", "to": "@id-pattern" }] } }`), `routes` (ordered map `route → { "template": "<name>", "tokens": {<per-route values>} }`). Required entities/properties/relationships live on the template graph; a route binds one template.
- **D3 — Shared reader.** New CommonJS module `.claude/skills/_shared/libraries/schema-plan/index.js` + `schema-plan.test.ts` (Bun test). CJS so the Node-invoked verifier (`mpa-navigation/run.js:222` uses `node`, not bun) and the TS injector both load it without a build step. Exports `parseSchemaPlan(markdown) → { plan } | { error: { code, message } }` with codes `SCHEMA_PLAN_MISSING` (no `schema-plan:` marker — message names migration or a new producer revision, per criterion 4), `SCHEMA_PLAN_PARSE`, `SCHEMA_PLAN_SCOPE_UNKNOWN`, `SCHEMA_PLAN_VERSION_UNKNOWN`. Reader = the single plan rule; template, worker library, injector and verifier import or restate it (lesson :104 — writer/checker share one function; tests keep independent expected results).
- **D4 — Producers.** All three planning subroutines and the kit template instruct emitting the marked block after the prose: one plan per artifact, `scope` matching the subroutine, a template graph per documented template type, `routes` bound from the page map the planning stage already has. `producer_revision` is a new stamped field on the plan (no existing producer-revision mechanism — `schema-producer-gate.ts` only gates `.claude/schemas/` YAML versions). Bump each edited doc's frontmatter `version`.
- **D5 — Injection.** In `compute-batch-assignments.md` (new Step, after 2.1, same mechanism as `fidelity_source`): when `schema_recommendations_path` is bound, run a new injector `bun .claude/skills/_shared/scripts/inject-schema-facts.ts <md-path> <unit-facts-json>` that parses the plan through the shared reader and resolves declared tokens from site/business/page facts; attach the resolved per-route facts as `schema_facts` on each page's unit row. `batch-size-fit.ts createBatchItems` (:81) already passes unknown unit keys verbatim into `work.items`, and `fitSlot` (:105) counts the full injected slot render — criterion 5's slot-fit counting is satisfied with zero changes there. A planned route with no unit, or a unit whose binding has no facts → HALT `SCHEMA_FACTS_MISSING` naming the route/unit (criterion 5's named input failure). Worker reads stay `work.items` (dev-assemble-batch SKILL.md :57) — no new `batch.inject`/`batch.reads` key needed. `schema-graph-rendering.md` gains one rule: emit JSON-LD only from the unit's `schema_facts`; the plan file itself is never a worker named read (foreclosed).
- **D6 — Repair path.** `schema_facts` lives on the manifest unit row, so `batch-lane.ts repair` handoffs carry it verbatim for repair units exactly like creation — verify this join point during implementation (gate-repairs.ts ROUTE_KINDS `development-render-verify`/`failing_checks` emits the route; the repair handoff must join back to the manifest unit for `schema_facts`). Criterion 7: a verifier failure on a planned route yields a repair handoff carrying that route's injected facts; finalize never writes a graph.
- **D7 — Verifier rework.** `verify-schema-conformance.js` reads the bound `.md` through the shared reader (replaces `readJson` at :50-58). Absent marker → `SCHEMA_PLAN_MISSING` input failure (named, points to migration/new producer revision). Planned routes get descriptors derived from their bound template (required entities/ids/relationships). New blocking findings: `SCHEMA_PLANNED_ROUTE_MISSING:<route>` (planned route absent from dist) and `SCHEMA_PLANNED_CONTENT_MISSING:<route>:<what>` (route present, required entity/relationship absent). `SCHEMA_DANGLING_ID`, `SCHEMA_RESIDUAL_TOKEN`, `SCHEMA_MISSING_ID` keep blocking, now bound to plan relationships/tokens — an unresolved required token fails. `SCHEMA_DOUBLE_JSONLD` and bound-`@graph`-packaging become `SCHEMA_REVIEW:*` findings: reported, non-blocking, and all ld+json blocks are still verified for content. The noindex skip (:208) no longer applies to routes the plan binds; unplanned noindex routes keep skipping. Gate wiring (`verification-gates.json`, post-build-gate :200) is unchanged — the flag already passes the .md path.
- **D8 — Finalize.** Step 9's `src/pages/**` grep instruction is deleted with its reason (presence is proven on built output by the live verifier through `inputs.dist_root`). When `schema_recommendations_path` is bound, finalize instead runs the verifier CLI over `dist_root` as the blocking check stage. Validation checklist updated.
- **D9 — Spine test.** `.claude/hooks/tests/schema-spine.test.ts` + `fixtures/schema-spine/`, modeled on `composition-spine.test.ts` (stages.json, recordings/, pure replay under os.tmpdir, `skillPin`/`checkChildTier` for the model stages). Fixture project is a minimal Astro site inside the fixture dir, built with repo dev-dep `astro@^7.3.3` (already in package.json — no install needed). Recordings carry `source`, framework revision, date, model, capture command, per the design's standing design.
- **D10 — Real-run capture.** Three real producer runs (planning-local, -national, -ecommerce) and one real dev-assemble-batch worker run, captured via `launchSkillSession` with `skipPermissions:false` (`--allowedTools Skill`), cwd the trusted consumer `.temp/proof-34b/consumer` (main checkout — exists at CONSUMER_ROOT), child model pinned at an effort-writing tier (design: Sonnet-class; Haiku 4.5 fails `checkChildTier` with effort-missing). planning-local recording replays end-to-end in the spine; national/ecommerce recordings replay through the reader stage only. Any later change to the template, a planning subroutine, `schema-graph-rendering.md` or the fact shape triggers re-recording.
- **D11 — Dependency (already declared).** dist-root-binding owns `inputs.dist_root`/`.build-published.json`+`.build-origin.json`. This base already carries `dist-dir.js` enforcing them, and the diff between worktrees on `build-record*`/`scripts/lib/dist*` is empty — the spine wires the build/publish stage through the existing contract (kit `pattern-build-origin.cjs` writes the record; `assertDistRoot` enforces identity). No new work here; merge ordering is owned by the leaf's `blocked-by`.
- **D12 — Noindex/negative fixture cases.** Hand-written negatives each map to a criterion (design): no-marker .md, planned route removed from build, required relationship removed from a built page, unresolved required token, noindex planned route still checked, unit missing `schema_facts`, double-JSON-LD valid page → review-only.

## Interfaces

- `parseSchemaPlan(markdown) → {plan}|{error}` — `.claude/skills/_shared/libraries/schema-plan/index.js`
- Plan block: `<!-- schema-plan:v1 -->` + fenced JSON, schema per D2
- `inject-schema-facts.ts <recommendations-md> <unit-facts.json> → stdout { "<route>": schema_facts }` — used by compute-batch-assignments
- Unit row key: `schema_facts` (manifest → `work.items[]` verbatim; carried into repair handoffs)
- Verifier: `verify-schema-conformance.js <project> --schema-recommendations-path <md> --dist-root <dist>` — blocking findings to stderr, `SCHEMA_REVIEW:*` non-blocking, exit 0/1 unchanged
- Recording file: `recordings/<stage>/session.json + transcript-child.jsonl + handoff.json` + `meta.json {source, framework_revision, date, model, capture_command}`

## Waves

**Wave 1**
1. **U1 shared reader + plan format.** Owns `.claude/skills/_shared/libraries/schema-plan/{index.js,schema-plan.test.ts}` and writes the marker/schema contract used by every other unit. No other owned paths.
2. **U2 producer prompts + kit template.** Owns `kit/schema-recommendations-template.md`, `subroutines/planning/{schema-recommendation,national-schema-recommendation,ecommerce-schema-recommendation}.md`. Depends only on the plan.md contract (D1/D2), not U1 code.

**Wave 2** (need U1)
3. **U3 injection plumbing.** Owns `subroutines/prep/compute-batch-assignments.md`, `_shared/scripts/inject-schema-facts.ts` (new), and the repair-facts carry-through touchpoint in `batch-lane.ts`/`gate-repairs.ts` if the manifest join needs code. Needs U1 (reader import).
4. **U4 verifier rework.** Owns `scripts/verify-schema-conformance.js` + `scripts/fixtures/schema-conformance/` fixtures. Needs U1 (reader import). Disjoint paths from U3.

**Wave 3** (needs U1+U3)
5. **U5 worker/finalize docs + finalize check.** Owns `libraries/schema-graph-rendering.md`, `dev-assemble-batch/SKILL.md` named-reads wording, `subroutines/finalize/page-assembly-finalize.md` Step 9 + checklist, and the parallel.md repair-note line only if U3's join requires it. Needs U3's `schema_facts` shape.

**Wave 4** (needs U1-U5)
6. **U6 spine test + real captures.** Owns `.claude/hooks/tests/schema-spine.test.ts`, `fixtures/schema-spine/` (fixture project + recordings + meta.json). Runs the four real sessions (3 producers, 1 assembly worker) per D10 — recordings must replay leaf-modified prompts and worker text, so they run after every prompt/doc commit lands. Capture pattern: `run-batch-lane-trace.ts` `buildConsumer` (consumer built from the leaf worktree's `.claude`) + `launchSkillSession` with `skipPermissions:false`, pinned `sonnet`/`high`. Shared live resource: the consumer dir — serial, owned by this unit.

Doc checklist (agent + human docs, one line each):
- `kit/schema-recommendations-template.md` — gains marked plan block + producer instruction (U2)
- `subroutines/planning/schema-recommendation.md`, `national-schema-recommendation.md`, `ecommerce-schema-recommendation.md` — emit the plan (U2)
- `subroutines/prep/compute-batch-assignments.md` — injection step + HALT (U3)
- `libraries/schema-graph-rendering.md` — emit only from `schema_facts` (U5)
- `dev-assemble-batch/SKILL.md` — named reads gain `work.items[].schema_facts` (U5)
- `subroutines/finalize/page-assembly-finalize.md` — Step 9 replaced; checklist (U5)
- `.claude/skills/_shared/libraries/AREA.md` or index entry — register `schema-plan` if the area file lists libraries (verify)
- `post-build-gate.md`/`verification-gates.json` — no change (flags identical)
- `learnings/LESSONS.md` — new lesson entries if re-recordings reveal a mechanism

## Verification (criterion → proof)

| # | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun run hooks:selftest` (spine test green: recorded producer → reader → injection → recorded worker → real `astro build` → published `.build-*` → finalize → verifier → repair handoff) | Any broken chain stage; also proves grep/stand-ins removed (test asserts Step 9 absent) | minutes | Any change to a spine stage or recording |
| 2 | Same spine test's negative matrix (planned route removed; required relationship removed; `schema_facts` dropped from one unit; noindex planned route) — each asserted to go red and name route/fact | Silent pass on missing plan/route/relationship/fact | seconds | Verifier/injection/test edits |
| 3 | Committed `recordings/*/meta.json` reviewed + `bun test schema-plan` parses each saved `schema-recommendations.md` | Producer drift; unverifiable recording provenance | seconds | Any re-record |
| 4 | Negative fixture: .md without `<!-- schema-plan:` → `SCHEMA_PLAN_MISSING` naming migration/producer revision | Reader silently guessing, fenced-example fallback | seconds | Reader or fixture edits |
| 5 | Injection unit tests + spine dispatch assertion: every batch `work.items[].schema_facts` present; `fitSlot` byte count includes them; missing-binding HALT `SCHEMA_FACTS_MISSING` | Facts dropped in handoff, slot-fit undercount, silent dispatch | seconds | batch-lane/context-build/injector edits |
| 6 | Verifier fixture cases: dangling ID on planned route blocks; unresolved `[token]` blocks; double-JSON-LD + non-@graph page → `SCHEMA_REVIEW:` exit 0 | Over/under-blocking on form vs function | seconds | Verifier edits |
| 7 | Spine repair-dispatch stage: induced planned-route failure → asserted repair handoff carries that route's `schema_facts`; finalize test asserts no graph write | Repair losing facts; finalize writing schema | seconds | Repair-path or finalize edits |

Restart boundaries for the slow parts: each real capture is independently re-runnable per D10 (one `launchSkillSession` call per recording, cached on disk); the fixture `astro build` is a single cached stage keyed on fixture+worker-recording content. Merge-time `bun run framework:verify` is not a criterion, only the leaf's configured merge check.

## Implementation notes (2026-10-07)

- The shared reader is CommonJS `.js`, not TS: `mpa-navigation/run.js:222` invokes the verifier under `node`, which cannot load `.ts`. Verifier `require`s the reader; the TS injector imports it under bun. (Refines D3.)
- Repair facts join inside `batch-lane.ts repair`: the repairs envelope carries `{unit_id, path, kind, items}` only (gate-repairs.ts emits from gate findings, which know nothing about `schema_facts`). `repair` joins repair units back to `<outdir>/manifest.yaml` on `unit_id` and copies the unit row's `schema_facts`; when the finding kind/items name schema (`failing_checks` items matching `SCHEMA_`) and the manifest row lacks facts, refuse `SCHEMA_FACTS_MISSING:<unit_id>` — fail-closed per criterion 5's named input failure. (Refines D6.)
- No `context-build.ts`/`batch-size-fit.ts` code change: `createBatchItems` passes unknown unit keys verbatim into `work.items` (:81) and `fitSlot` measures the full injected slot render (:105). (Refines D5.)
- Live worker capture uses a consumer built from the leaf worktree (`run-batch-lane-trace.ts` `buildConsumer` shape) rather than `CONSUMER_ROOT`, because `createAcceptanceConsumer` demands a clean worktree and worker edits are uncommitted. Trust for `.temp/proof-34b/consumer` is already granted; the spine capture consumer reuses that path under the same settings. (Refines D10.)
- `.claude/hooks/checksums.json` covers only `.claude/hooks/**.ts` (`generate-checksums.ts`); skill/docs edits in this leaf do not touch it.

## Check.fix notes (2026-10-08, review B F1/F3)

- Templates are graph-authored: `templates.<NAME> = { "graph": [<entity objects>] }` carrying the subroutine example's entity array verbatim. The reader derives ids, required entities/properties/relationships from the graph and rejects descriptor keys, so old-shape plans fail loudly. `schema_facts.graph` is that entity array token-substituted, and the worker emits it as the page `@graph` verbatim. (Refines D2/D5; re-recorded all four model stages per the design rule.)
- Built-output conformance is verified by the `schema-conformance` blocking gate in `phases/post-build-gate` after `build-verify` publishes `dist_root`. Finalize (`page-assembly-finalize`) runs before the build on the live route, so its Step 9 no longer invokes the verifier or consumes `dist_root`; it records scope and never writes a graph. The spine drives the gate as configured instead of a direct CLI call. (Settles the D8 stage split; design's "finalize verifies built output" holds for the finalize route, not the pre-build subroutine.)
- `capture.ts` now refuses a recording whose plan does not parse under the capturing worktree's reader: the shared consumer can be rebuilt by a sibling lane mid-run, which poisoned one capture round with foreign docs. (Refines D10.)
- Producer graphs use distinct tokens for properties that take different values: opening-hours `opens`/`closes` are `[Opens]`/`[Closes]` in the kit HOME example and the local subroutine example (kit 2.2.1, subroutine 1.0.3), resolved from the distinct `opens`/`closes` parent facts. The spine pins built HOME hours to those supplied business hours. (Refines D4/D5; all four model stages re-recorded.)

## Open limitation

None blocking. `blocked-by: dist-root-binding` is sequencing only — required machinery (`dist-dir.js`, `pattern-build-origin.cjs`, `.build-published.json`) already exists on this base and is byte-identical to the sibling worktree's files.
