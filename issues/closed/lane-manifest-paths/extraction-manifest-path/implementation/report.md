# Implementation report: extraction-manifest-path (#753)

Base: `008cc39638` (AKROGON_BASE, refreshed pre-implement and pre-verify; branch was
already at origin/main tip both times). Committed head: `bd63f9cd3`.

## Changed files

- `.claude/skills/_shared/scripts/batch-lane.ts` (commit `b2fb579f6`): repair's
  schema-facts join resolves the lane manifest through the gate handoff chain
  (`inputs.phase_handoff_path` → that handoff's `inputs.manifest_path`) instead of
  `outdirAbs + '/manifest.yaml'`, which page assembly owns. Unresolvable chain or
  missing file yields no join manifest; `SCHEMA_` still fails closed.
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md`
  (commit `bd63f9cd3`): Step 4.5 writes `manifest.yaml` beside
  `_content-batch-assignments.yaml` under `.spec` in both modes, with
  `output_dir: /[output_path]`; offer note, plain-mode line, fit note, checklist updated.
- `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md`
  (`bd63f9cd3`): reads `inputs.manifest_path` with no derivation; the
  `<output_path>/manifest.yaml` derivation clause deleted (criterion 3).
- `.claude/workflow/orchestrator/parallel.md` (`bd63f9cd3`): Selected-page rewrite
  step 3 names the extraction manifest's context path.
- `.claude/workflow/guides/skill-partitioning-migration.md` (`bd63f9cd3`): consistency
  rule 6 names the extraction-lane exception.
- `.claude/workflow/scripts/run-extract-worker-reads-proof.ts` (`bd63f9cd3`):
  `manifestRel` names the context path; new `manifest-output-dir` check.
- `.claude/workflow/scripts/run-unit-outcome-proof.ts` (`bd63f9cd3`):
  `seedExtraction` manifest/assignments live under `EXTRACT_CTX_REL`
  (`.spec/workspaces/proof/context/development/proof`), manifest carries
  `output_dir`; snapshot roots include the context dir.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`
  (`bd63f9cd3`): `EXTRACT_MANIFEST_REL` names the context path; committed
  recordings untouched per 5a.
- `.claude/hooks/tests/batch-lane-fixtures.test.ts` (commits `bf531d9fb7`,
  `b2fb579f6`): criterion cases + `writeSpec`/`runRepairWithGate`/`writeGateChain`
  helpers; dev-assemble `sr`/`sx` fixtures gained the gate→phase chain the new
  join resolution requires.
- `.claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts` (`bf531d9fb7`):
  plant and assertions on the context-path + `output_dir` contract.

## Commands run

- `akrogon run-check --name 'criterion-tests-on-main' -- bun test --isolate ./.claude/hooks/tests/batch-lane-fixtures.test.ts` — red on main at plan time; artifact `check-criterion-tests-on-main-1795247005566-1520419.log` (join read assembly `schema_facts`).
- `akrogon run-check --name 'offer-scoping-red-on-old-plant'` / `'offer-scoping-green'` — red vs old plant, green after plant update; artifacts `check-offer-scoping-red-on-old-plant-1795247017519-1539068.log`, `check-offer-scoping-green-1795247024414-1544274.log`.
- `akrogon run-check --name 'criterion-tests' -- bun test --isolate ./.claude/hooks/tests/batch-lane-fixtures.test.ts` on `b2fb579f6` — 23 pass 0 fail; artifact `check-criterion-tests-1795247196061-1581634.log`. Interim run during fixture chaining red (sr fixture missing the gate chain; `SCHEMA_FACTS_MISSING:homepage`), fixed by `writeGateChain` in the same commit.
- `akrogon run-check --name 'offer-scoping-final'` on `bd63f9cd3` — all cases pass; artifact `check-offer-scoping-final-1795247300847-1591378.log`.
- `akrogon verify` on `bd63f9cd3` — `verify leaf bd63f9cd3d…: green`.
- `bun run hooks:typecheck` — clean (ran inside `akrogon verify`'s cheap stage too).

Grant/paid-session count lines: none. No worker sessions were spawned (serial-solo);
no command in this pass reached a paid model session. The live-model proof drivers
edited (`run-extract-worker-reads-proof`, `run-unit-outcome-proof`, `capture-website`)
were not run — they are outside `checks` and outside the leaf's criterion proofs, and
running them consumes paid sessions not granted here.

## Criterion results

- Criterion 1 (page-assembly prep never overwrites the extraction manifest; extraction
  repair joins the lane manifest): green on `bd63f9cd3` via
  `extraction repair after page assembly joins the lane manifest, not the output_path assembly manifest`
  — byte-identical extraction manifest after assembly manifest write + repair;
  `lt-page` carries extraction `schema_facts`/`source_paths`; both manifests keep
  their JSON/Astro paths. Red-on-main recorded in the plan-time check log.
- Criterion 2 (plain + offer manifests at the context path; `output_dir` still
  drives `inputs.output_path` to the project): green via
  `extraction create emits the project output_path from plain and offer manifests beside the context assignments`
  and the offer-scoping fixture run (context manifest + `output_dir` planted and
  asserted on every leg).
- Criterion 3 (coverage verifier reads `inputs.manifest_path`, no derivation):
  satisfied by the doc diff — the derivation clause is deleted; the file now names
  `inputs.manifest_path` and calls `<output_path>/manifest.yaml` the page-assembly
  manifest.

## Known limitations

- The repair join silently skips when `phase_handoff_path`/`manifest_path` is absent
  or unreadable on the gate handoff (same silent-empty outcome as today's missing
  manifest file; `SCHEMA_` items still fail closed). Recorded in plan.md as the
  accepted residual of D4.
- Committed client-voice recordings keep historical manifest paths; a re-record is
  owed only when a leaf changes a model-facing input (none here).
- `content-extraction-coverage.md` keeps the assignments-path `else` fallback;
  only the manifest derivation was deleted, per the locked design.

## 2026-11-21 check.fix round 2 (red merge ending)

Recorded merge failure (review-B merge verification): `bun run framework:verify`
exit 1 on tested head `e22bc17aa6` rebased onto `c4f6bf7a4d` — 3 failures:
schema-spine stage-10 ×2 (`SCHEMA_FACTS_MISSING:drain-cleaning` at the real
`batch-lane.ts repair` boundary) and validate-handoff-schema (`batch-lane.ts:
phase_handoff_path` unlisted undeclared input read). Rejected run: base
`c4f6bf7a4d31e78d8066216f172e7c0377104856`, head `e22bc17aa6de97b45823717a933a6c248a2619f0`;
log `implementation/check-verify-1795266553539-1247344.log`.

Reproducing command (narrowest on the rejected head):
`bun test --timeout=30000 --isolate ./.claude/hooks/tests/schema-spine.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts`
— red on `e22bc17aa6` with all 3 named failures
(`implementation/check-fix-round-2-reproducer-1795266761011-3480037.log`);
green on repaired head `99a6e5652` (334 pass, 0 fail,
`implementation/check-fix-round-2-reproducer-1795266782836-3504034.log`).

Repairs:
- F3 (`af61a6717`): `batch-lane.ts` repair keeps the `outdirAbs + '/manifest.yaml'`
  join for every non-extraction lane when the gate→phase chain yields no
  `manifest_path`/writer `output_path` derivation; `dev-extract-batch` is the
  only lane that must never join the output-dir manifest (page assembly owns it).
  Reproduction: the two schema-spine stage-10 cases, red before, green after.
- F4 (`99a6e5652`): `KNOWN_RUNNER_KEY_DEFECTS` records
  `batch-lane.ts:phase_handoff_path` — a producer-handoff read declared on the
  verify gates' inputs (`test-verify` verify/* subroutines), matching the
  `gate-repairs.ts:network_id` precedent.

Criterion rerun: `bun test --isolate ./.claude/hooks/tests/batch-lane-fixtures.test.ts`
24 pass on `af61a6717`+ (`implementation/check-criterion-tests-1795266793546-3515787.log`);
the extraction criterion test still green — explicit `manifest_path` beats the
restored fallback, and extraction never falls back. `akrogon verify` green on
committed head `99a6e565252f59a1ce0357ddf3f9043cdb8805c3` (base unchanged
`c4f6bf7a4d`; no new merge-target commits).
