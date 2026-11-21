# Plan: extraction-manifest-path (#753)

Move the extraction lane's manifest to
`/.spec/workspaces/[workspace]/context/development/[project]/manifest.yaml` (beside
`_content-batch-assignments.yaml`) on the plain and the offer branch, with top-level
`output_dir: /<output_path>`. Page assembly keeps `<output_path>/manifest.yaml`. Ported
from Buffalo Exterminators per mechanism (consumer commit 61909e327, read-only),
adapted to main: Buffalo's moved manifest had no `output_dir` (B, D) — on main it is
required, since `resolveOutdir` falls back to the manifest dir when `output_dir` is empty.

## Read-first

- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` — Step 4.5 (the write), the offer note, the Step 4.6 `fit` note, validation checklist
- `.claude/skills/_shared/scripts/batch-lane.ts` — `repair()` schema-facts join (reads `outdirAbs + '/manifest.yaml'`), `resolveOutdir`, `loadDeclaredBatches`
- `.claude/skills/_shared/scripts/batch-size-fit.ts` — `batchHandoffJson` (`inputs.output_path`, `inputs.manifest_path`), `batchItems`
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `resolveOutputDir` (`''` → envelope dir, leading `/` → repo-rooted), `outcomesPath` binds to the manifest dir
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `GateHandoffLike` (`inputs.phase_handoff_path`), `gateReceiptDirs`
- `.claude/skills/_shared/scripts/repairs-envelope.ts` — envelope shape (`output_dir` required string, `gate_handoff_id`)
- `.claude/hooks/validation/validate-spec-path.ts` — admits `manifest.yaml` under `context/[category]/[project]/`
- `.claude/hooks/tests/batch-lane-fixtures.test.ts` — `runCreate`/`runRepairWithGate` helpers, new cases appended
- `.claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts` — `runChain` manifest plant, per-leg asserts (committed this pass)
- `.claude/workflow/orchestrator/parallel.md` — Selected-page rewrite steps 2–3
- `.claude/workflow/guides/skill-partitioning-migration.md` — "Always `[output_path]/manifest.yaml`" consistency rule
- `.claude/workflow/scripts/run-extract-worker-reads-proof.ts` — `manifestRel`/`assignmentsRel`, `batch-lane create` call
- `.claude/workflow/scripts/run-unit-outcome-proof.ts` — `seedExtraction` (`manifestRel`, implicit-output_dir comment)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` — `EXTRACT_MANIFEST_REL`
- `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md` — repairs derivation paragraph
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md` — its lane's derivation, unchanged (contrast only)
- Buffalo reference (read only, `git show`): `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, commit `61909e327` — prep Step 4.5 + coverage wording the port adapts

## Decisions

- **D1 — The prep prose writes the manifest; no script.** `compute-content-batch-assignments` Step 4.5 already instructs the write and `fit` consumes the path; moving the path is a doc-line change, the `fit` call is path-agnostic. No script to add or move. (Answers "whether a script or the prep prose writes the manifest".)

- **D2 — Manifest carries `output_dir: /<output_path>` top-level, both modes.** `resolveOutputDir` gives the context dir for `''`, so without the key worker output would land under `.spec`; `/<output_path>` resolves to the project. Offer unit `path`s keep their `src/offers/<slug>/data/` prefix (repo-rooted relative to the project), so `inputs.output_path` is the project and `unit.output_path` stays under the offer data root. Batch-level `output_dir: src/offers/<slug>/data` on offer assignments stays (doc-only; nothing reads it).

- **D3 — The verify gate reads `inputs.manifest_path` with no derivation.** Delete the `else derive <inputs.output_path>/manifest.yaml` fallback in `content-extraction-coverage.md`; `render-coverage.md` keeps its own lane's derivation (assembly manifest is still at `output_path`). A verified handoff lacking `manifest_path` now maps no unit — the unmappable-finding path already exists; no new machinery. Buffalo kept a `.spec`-pointing fallback; main's locked design deletes it (D X5: it fires only on a handoff that already lacks a required input, and 6a wants loud failure).

- **D4 — `batch-lane.ts repair` names the lane manifest through the gate handoff chain.** `joinAbs` resolves `gateHandoff.inputs.phase_handoff_path` → that handoff's `inputs.manifest_path` → `absPath`. `phase_handoff_path` is the verified finalize/phase handoff; criterion 3 requires `manifest_path` declared on it, which is exactly "the manifest of the lane being repaired" for extraction, assembly and writer lanes alike. Rejected alternatives: (a) an envelope `request_manifest_path` key — `unit-outcomes` reads it from the request manifest, but test-verify findings and `mapFindings` would both need new optional keys, widening two schemas for no added resolution power; (b) a new CLI arg — the repair dispatcher in `parallel.md` knows only the receipt and the gate handoff, so it cannot supply it. Old-handoff behavior: an unresolvable `phase_handoff_path`/`manifest_path` yields no join manifest — the same silent-empty outcome today's missing file produces, preserving the `fileExists` opportunism; `SCHEMA_` still fails closed (`SCHEMA_FACTS_MISSING`). Limitation (open, kept): a repair whose lane manifest is unreachable joins nothing, so `source_paths` silently misses and `schema_facts` fails only when a `SCHEMA_` item is present.

- **D5 — Fixture lane path = the recorded contract path.** Tests and drivers name `/.spec/workspaces/website/context/development/<project>/manifest.yaml` (scratch repos: `writeSpec` plants inside the scratch `.spec`; offer-scoping uses its own `workspace/context/development/<project>` root). Committed recordings keep their historical paths; re-record is owed only when a leaf changes a model-facing input (pick 8a families) — none of this leaf's doc lines feed a recorded prompt's binding surface; the recorder-script path edits are code, not re-captures.

- **D6 — `skill-partitioning-migration.md` "Always `[output_path]/manifest.yaml`" gets the extraction-lane exception named inline** (one clause: the extraction lane publishes at `/.spec/workspaces/[workspace]/context/development/[project]/manifest.yaml`). The `manifest_path_pattern` example at line 158 stays generic.

- **D7 — `parallel.md` Selected-page rewrite names the context path** where it instructs `rewrite`/`sync` on "the extraction manifest" (step 3 and the step-2/3 sync lines) — the lane manifest is `/.spec/workspaces/[workspace]/context/development/[project]/manifest.yaml`.

## Needed interfaces

- `GateHandoffLike.inputs.phase_handoff_path` → verified handoff JSON → `inputs.manifest_path` (D4). No schema changes; `parseJsonFile` + `absPath` already in `batch-lane.ts`.
- Manifest contract (extraction lane): `blueprint`, `skill: dev-build-astro`, `output_dir: /<output_path>` (new), `units[].{unit_id, unit_type: page, path (repo-rooted from the project), spec_path, context_paths, status}`.
- `batchHandoffJson` unchanged: emits `inputs.manifest_path` = the manifest arg and `inputs.output_path` = `resolveOutputDir(manifestDir, manifest.output_dir)/`.
- `unfinishedUnits(manifestDir, manifest)` unchanged: `unit-outcomes.json` binds beside the context manifest.
- `validate-spec-path` unchanged: already admits `manifest.yaml` under `context/[category]/[project]/`.

## File/criterion checklist

Every wave holds one unit; the run is serial-solo (implement-issue rule: A implements, no workers).

| Unit | Owns | Criterion | Proof |
|---|---|---|---|
| U1 (wave 1) | `.claude/skills/_shared/scripts/batch-lane.ts` — the schema-facts join block: replace `outdirAbs + '/manifest.yaml'` with the D4 chain resolution; update the join comment | 1 | `bun test --isolate ./.claude/hooks/tests/batch-lane-fixtures.test.ts` — `extraction repair after page assembly joins the lane manifest…` |
| U2 (wave 2) | `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md`, `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md`, `.claude/workflow/orchestrator/parallel.md`, `.claude/workflow/guides/skill-partitioning-migration.md` | 2 (declares path + output_dir), 3 (no derivation) | Criterion-2 mechanical: the committed create case asserts `output_path`/`manifest_path`/`output_dir` behavior; criterion 3 by the reviewing seat's read |
| U3 (wave 3) | `.claude/workflow/scripts/run-extract-worker-reads-proof.ts` (`manifestRel` → `.spec/workspaces/website/context/development/extract-proof/manifest.yaml`, comment/assignment paths already match), `.claude/workflow/scripts/run-unit-outcome-proof.ts` (`seedExtraction` `manifestRel` → a context-shaped path + `output_dir: '/.temp/unit-outcome-proof/extraction'` + comment rewrite), `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (`EXTRACT_MANIFEST_REL` → `WS_REL + '/context/development/' + PROJECT + '/manifest.yaml'`) | 1, 2 | `bun test --isolate ./.claude/hooks/tests/batch-lane-fixtures.test.ts` + `bun .claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts` |

Already landed in this pass (test commit `bf531d9fb`): `batch-lane-fixtures.test.ts` new cases + helpers, `run-fixtures.ts` plant/asserts. Human/agent docs affected: none beyond the four doc files in U2 (no SKILL.md, agent, or operator doc names the extraction manifest location).

## Criterion proofs

**Criterion 1** — `batch-lane.ts create` for extraction then an assembly-manifest write at `output_path` leaves the extraction manifest byte-identical, an extraction repair unit for `lt-page` (present in both manifests) resolves and carries the extraction row's `schema_facts`/`source_paths`, and both manifests keep distinct JSON (`src/data/pages/lt.json`) and Astro (`src/pages/lt.astro`) paths.
- Test: `extraction repair after page assembly joins the lane manifest, not the output_path assembly manifest` in `batch-lane-fixtures.test.ts`. Observation boundary: the scratch-repo `batch-lane.ts repair` CLI, before/after manifest bytes. Catches the product failure: join reading the assembly manifest → wrong `schema_facts`/`source_paths` on the repair unit (what #753's lost units looked like).
- RED on main (recorded): `error: repair unit joins the extraction row's schema_facts, not the assembly manifest's: {"route":"/lt-astro/","template":"lane-assembly",…}` — `check criterion-tests-on-main: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lane-manifest-paths/extraction-manifest-path/implementation/check-criterion-tests-on-main-1795247005566-1520419.log`. Command: `bun test --isolate ./.claude/hooks/tests/batch-lane-fixtures.test.ts`. Size: seconds. Rerun: `akrogon run-check --name 'criterion-tests' -- bun test --isolate ./.claude/hooks/tests/batch-lane-fixtures.test.ts` after U1/U3.

**Criterion 2** — plain + two offer manifests at the context path: real `create` emits `inputs.output_path` = the project (`output_dir` working through `resolveOutdir`), `inputs.manifest_path` = each context manifest; offer-scoping fixture plants context manifest + `output_dir` and stays green.
- Test: `extraction create emits the project output_path from plain and offer manifests beside the context assignments` + updated `run-fixtures.ts`. Note: the create half is green on main — `output_dir`/`outdirRel` resolution already produces the project `output_path`; it is the contract guard for the moved location, and it RED-catches a regression where `output_dir` is dropped. RED was shown for the fixture side: `[FAIL] two-offer-chain: offer-a manifest output_dir undefined !== /project`, `[FAIL] unbound-parity: unbound manifest.yaml must land beside the context assignments` (assertions against the pre-change plant — `check offer-scoping-red-on-old-plant: 1 …/check-offer-scoping-red-on-old-plant-1795247017519-1539068.log`); green after the plant update: `check offer-scoping-green: 0 …/check-offer-scoping-green-1795247024414-1544274.log`. Commands: `bun test --isolate ./.claude/hooks/tests/batch-lane-fixtures.test.ts`; `bun .claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts`. Size: seconds. Rerun trigger: any diff in U1–U3.

**Criterion 3** — `content-extraction-coverage.md` reads `manifest_path` from the verified finalize handoff with no derivation clause; the resolve step reads that manifest.
- Proof: the reviewing seat reads the file (locked by the brief); no test, no run — criterion is doc-state, and a grep-for-the-clause check is already covered by the case-2 offer-scoping doc-contract pass staying green on its own literals. What stays unproven by tests: nothing — the clause's absence is the whole claim. Checked condition trace: "reads `manifest_path` with no derivation" — the only decision that can break it is a retained `else` clause; U2's diff removes it; the reviewing seat verifies.

## Checked conditions (decisions vs criterion clauses)

- D2 vs "output writes into the project": `resolveOutdir` feeds `inputs.output_path` and `unit.output_path`; a manifest omitting `output_dir` would emit `.spec/.../` paths — broken by construction in the create case (asserts `output_path` + `manifest_path` exact strings). Shown red-by-absence in the offer-scoping RED run (`output_dir undefined`).
- D4 vs "joins from the lane's manifest": the chain is resolved per repair invocation; a regression restoring `outdirAbs + '/manifest.yaml'` fails the lt-page join assertion. Red on main recorded above.
- D3 vs "no derivation": verified by the doc read in U2/review, not a case — the clause's absence is unobservable mechanically beyond text, and per the model-choice/record rule a doc-state criterion takes its read proof.
- Condition "extraction manifest intact after assembly prep": byte-equality assert in the criterion-1 test (`manifestBefore` vs after).
- Condition "each offer keeps its own context manifest": `manifest_path` inequality + exact-path asserts in the criterion-2 test.

## Residual limitation

D4's silent-empty join when `phase_handoff_path`/`manifest_path` is absent on the gate handoff: `source_paths` misses and `schema_facts` fails only via `SCHEMA_`. Kept deliberately — the envelope has no lane identity otherwise, and silent-empty is today's behavior for a missing manifest file; the unmappable/loud failure for extraction units is carried by criterion 3's `manifest_path` requirement (6a). Recorded as an open limitation for review, not expanded into a new input contract.

## Implementation notes

- 2026-11-21. Stage the selected-page rewrite recorder's synthetic extraction manifest beside its assignments with the project `output_dir`, as required by the brief's What bullets for the extraction path and `capture-website.ts`.
