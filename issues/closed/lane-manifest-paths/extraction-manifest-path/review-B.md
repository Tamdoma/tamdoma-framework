# Slot B initial review

Verdict `fix`. Base `008cc396383522df9389de72bd87e676183e1326`. Reviewed head `bd63f9cd3db0e347f86e1f7095756083986c517b`.

## Fixes

### F1. Writer repairs drop their voice and research inputs

`.claude/skills/_shared/scripts/batch-lane.ts:531` requires `inputs.manifest_path` on the phase handoff for every repair lane. The live `content-writing-verify` route supports non-batch phase handoffs without that field. Its mapping contract explicitly resolves the writer manifest from `inputs.output_path` in this case (`.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md:87` and `proper-noun-consistency.md:78`). The route dispatches its findings to `write-batch` (`.claude/workspaces/website/blueprints/local-business-website.md:77`).

I ran the recorded client-voice homepage repair receipt through both CLI revisions, with the gate pointing to the recorded non-batch writer prep handoff to exercise the documented input shape. The base populated `source_paths` with the voice and customer research files. The head returned success and emitted the repair without that field. The worker can read those sources only when its work item names them (`.claude/skills/write-batch/SKILL.md:67–73`). The same receipt on the head still carries both sources when the gate points to the recorded batch handoff. This breaks D4's writer-lane claim and the existing writer repair contract. The batch fixture cases cover explicit manifest references, leaving this contract untested at the CLI.

- `check review-b-writer-repair-base-head: 0` [base and head on the same non-batch handoff](implementation/check-review-b-writer-repair-base-head-1795247707732-2002687.log).
- `check review-b-writer-repair-live-contract: 0` [batch and non-batch handoffs on the head](implementation/check-review-b-writer-repair-live-contract-1795247652393-1991790.log).

### F2. The selected-page rewrite recorder stops at its first extraction create

The supported `capture-website.ts --case rewrite` entry point seeds the extraction manifest by copying `website/inputs/rewrite/site/` into the project (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts:340–345`). It puts only the assignments in the context directory. The case performs writer prep and then calls extraction `batch-lane.ts create` with the new context manifest path (lines 705–715 and 839–855). The committed seed manifest also lacks `output_dir`. The first extraction create exits 1 with `ENOENT` for the context manifest. A path-only move of the seed would also leave worker output resolving against the context directory. This breaks the recorder path named by the brief and D5.

I copied the recorder's committed seeds into scratch using its destination layout and ran the same extraction `create` arguments. The local CLI reproduced the failure before any worker dispatch. The recorder seed needs the context destination and the repo-rooted project `output_dir`.

- `check review-b-rewrite-seed-cli: 0` [probe asserting the CLI exit 1 and missing manifest path](implementation/check-review-b-rewrite-seed-cli-1795247584622-1969072.log).

## Verification

- Criterion 1. The [plan-time test on main](implementation/check-criterion-tests-on-main-1795247005566-1520419.log) shows the same-id repair joined the assembly schema facts. The planned `bun test --isolate ./.claude/hooks/tests/batch-lane-fixtures.test.ts` passed on the reviewed head, 23 tests. It checks the extraction and assembly paths, unchanged extraction manifest bytes, and the repair unit's extraction schema facts and source paths. [Head run](implementation/check-review-b-criterion-tests-1795247628488-1977786.log).
- Criterion 2. The same run proves plain and two-offer handoff path resolution. The planned offer-scoping script failed against the old seed and passed on the head. [Old seed](implementation/check-offer-scoping-red-on-old-plant-1795247017519-1539068.log) and [head run](implementation/check-offer-scoping-final-1795247300847-1591378.log).
- Criterion 3. `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md:61–67` reads the verified finalize handoff's `inputs.manifest_path`, maps the file against rows of that manifest, and makes an unresolved finding unmappable. The assignments lookup remains the separate input. The assembly-only lookup in `render-coverage.md` is intact.
- The checked-in implementation ran the configured `cheap` check via `akrogon verify` on the reviewed head. I checked the kept log and its exit 0 in `issues/timings.jsonl`. `git diff --check` passed. [Configured check log](implementation/check-cheap-1795247325177-1591844.log).
- Reviewed the prep instructions, selected-page rewrite runbook, partitioning guide, coverage instructions and their reference index paths. No `AREA.md` changed. Extraction finalize already requires the manifest path in its route contract. Page assembly retains its own manifest location.
- The leaf has no grants or paid sessions in its logs and timing entries. Review used recorded inputs and local commands. The successful diagnostic probes include scratch cleanup. Earlier diagnostic setup attempts have completed logs and supplied no verification evidence.

## Test-Change trailers

- `bf531d9fb7` — `.claude/hooks/tests/batch-lane-fixtures.test.ts`. The two added CLI cases map to criteria 1 and 2. The plan-time red case demonstrates the wrong-lane join.
- `bf531d9fb7` — `.claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts`. Criterion 2 explicitly moves the fixture plant and requires `output_dir`. This supersedes the old plain-mode root expectation. The old-plant run demonstrates both mismatches.
- `b2fb579f66` — `.claude/hooks/tests/batch-lane-fixtures.test.ts`. The assembly fixtures now model the explicit reference required by `finalize/page-assembly-finalize.md`. Their schema-facts success and refusal assertions still run. F1 covers the supported writer shape without an explicit reference.
- `bd63f9cd3d` — `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`. The path change matches the brief. F2 shows that the driver still seeds the old path. The recorded runs remain evidence of their captured inputs.

## 2026-11-21 check.repair

Reviewed head `bd63f9cd3db0e347f86e1f7095756083986c517b`. Repaired head `599377a180ecc924477270f4adf61a06ffcb4bc3`.

- **F1**. A writer repair now resolves the manifest from the verified non-batch handoff's declared writer directory when the handoff supplies no manifest reference. This implements the existing writing gate contract. An explicit manifest reference still takes priority, and extraction uses the explicit reference. Reproduction `316150e595`, fix `0c761f0752`. [Red, exit 1](implementation/check-repair-f1-red-1795247882784-2053110.log) and [green, exit 0](implementation/check-repair-f1-green-1795247917964-2067629.log).
- **F2**. The rewrite recorder stages its synthetic manifest next to its assignments and gives it the project directory as `output_dir`. Reproduction `39e4d48a20`, fix `599377a180`. [Red, exit 1](implementation/check-repair-f2-seed-red-1795247949915-2071397.log) and [green, exit 0](implementation/check-repair-f2-green-1795247972195-2073488.log). The production seed and recorded writer pages fed an offline extraction `create` call. It emitted one handoff for six units with the context manifest and site output path. [CLI proof, exit 0](implementation/check-repair-f2-cli-1795248041485-2082477.log).

The planned batch-lane proof passed all 24 tests, offer-scoping passed, and the criterion 3 doc still resolves through the explicit finalize handoff reference. The writer voice and selected-page rewrite replays passed all 38 tests. [Batch-lane](implementation/check-repair-final-criterion-tests-1795248044869-2082478.log), [offer-scoping](implementation/check-repair-offer-scoping-1795247971598-2073489.log), [recorded replays](implementation/check-repair-recorded-replays-1795248041900-2082479.log).

The capture proof exercised the seed and first extraction create offline. Paid session count was zero.

`akrogon verify` was green on the committed repaired head. The configured `cheap` check exited 0. [Check log](implementation/check-cheap-1795248075908-2085240.log).

## 2026-11-21 merge verification

Attempt `ae3584e7-d3c5-46a0-946b-cc562578fa3a`. Rebase target `c4f6bf7a4d31e78d8066216f172e7c0377104856`. Tested head `e22bc17aa6de97b45823717a933a6c248a2619f0`. The worktree matches the applied top, and range-diff pairs all seven leaf commits unchanged.

The command ran `akrogon verify --attempt ae3584e7-d3c5-46a0-946b-cc562578fa3a`. Run `8bd9e1ba-bb70-46a7-967f-8b29a17b11bf` recorded the failing configured command exactly as `bun run framework:verify`, exit 1. Its core stage invoked `bun run --parallel --no-exit-on-error hooks:selftest test:render-satellite test:variant-review test:cf-workers-deploy test:form-delivery test:recording-replay test:audit-satellite-network test:motion-probe framework:verify:rest-a framework:verify:rest-b framework:verify:rest-c framework:verify:rest-d test:playback-probe test:port-parallel test:meta-content-coverage test:satellite-network test:version-migration`. The failing lane's package script ran `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests`. It completed with 5,919 passed, eight skipped and three failed. [Configured check log](implementation/check-verify-1795266553539-1247344.log).

- **F3. Assembly repairs lose the assembly manifest binding.** Both `schema-spine.test.ts` stage 10 cases that expect a repair handoff fail at the real `batch-lane.ts repair` boundary with `SCHEMA_FACTS_MISSING:drain-cleaning`. The cases are “a failing planned route emits a repair handoff carrying that route facts” and “a real gate failure on drain-cleaning feeds emit and repair with schema_facts.” Their gate receipt selects the assembly site root, and the second case sends findings emitted by the real schema-conformance gate. The base joins the assembly manifest at that root. The leaf removed that join and only handles an explicit manifest reference or the writer-specific derivation. The production render contract still accepts an assembly handoff carrying only `output_path` (`render-coverage.md:63`), and the `build-verify` route declares that shape. Preserve assembly's manifest resolution while extraction continues to require its explicit lane reference.
- **F4. The shared repair CLI's gate input is checked against the wrong owner.** The `validate-handoff-schema.test.ts` case “live runner scripts carry no unlisted undeclared input reads” reports `.claude/skills/_shared/scripts/batch-lane.ts:phase_handoff_path`. The leaf added the direct read at line 528. The scan attributes shared runner reads to skills that mention the command. Here the CLI reads a referenced gate handoff, and `test-verify` declares the key on that gate. Wire the read through the owning gate contract and keep the vocabulary check active.

Both causes are in the leaf diff. The rebase introduced no patch changes. The assembly failures require a behavior repair and the vocabulary failure requires the gate input ownership to be reconciled. The narrow reproducer for A is `bun test --timeout=30000 --isolate ./.claude/hooks/tests/schema-spine.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts`.

## 2026-11-21 re-check after red merge

Verdict `ready`. Base `c4f6bf7a4d31e78d8066216f172e7c0377104856`. Rejected head `e22bc17aa6de97b45823717a933a6c248a2619f0`. Reviewed head `99a6e565252f59a1ce0357ddf3f9043cdb8805c3`. The base is unchanged. Reviewed the two repair commits.

- **F3 closed.** `af61a6717d` restores the output-directory manifest join for non-extraction repairs when the gate chain yields no manifest path. This restores the existing render repair contract in `render-coverage.md`. Both schema-spine stage 10 dispatches now carry the correct route facts, and the missing-facts refusal still passes. Extraction keeps its explicit manifest reference and the writer gate retains its existing verified-writer-directory binding.
- **F4 closed.** The `99a6e56525` `Test-Change` trailer cites the gate handoff contract for `.claude/hooks/tests/validate-handoff-schema.test.ts`. The CLI obtains the separate gate handoff from its last positional argument as documented in `parallel.md`. `test-verify/SKILL.md` declares `phase_handoff_path` on that handoff. The static scan attributes the read to invoking skills, so the exact file-and-key exception is warranted. Other undeclared reads still fail the check.
- The report records the failed `bun run framework:verify` command, diagnostics and rejected base/head. I read back the exact reproducer's logs. `bun test --timeout=30000 --isolate ./.claude/hooks/tests/schema-spine.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts` had three named failures on the rejected head and 334 passes with zero failures on the repaired head. [Red](implementation/check-fix-round-2-reproducer-1795266761011-3480037.log), [green](implementation/check-fix-round-2-reproducer-1795266782836-3504034.log).
- The planned batch-lane proof passed all 24 tests. I reran the planned offer-scoping script on the reviewed head and all cases passed. The extraction coverage doc still resolves from the verified finalize handoff's explicit manifest path. No documented behavior changed in this repair. The configured `cheap` check ran through `akrogon verify` and exited 0 on the reviewed head. `git diff --check` passed. Paid session count remained zero. [Batch-lane](implementation/check-criterion-tests-1795266793546-3515787.log), [offer-scoping](implementation/check-review-b-recheck-offer-scoping-1795266920641-3670201.log), [configured check](implementation/check-cheap-1795266852482-3526830.log).
