# Brief 1b: repair inputs carry source_paths (U1 remainder)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/website-writing-brief-u1b` (detached at lane HEAD `48acd3307`). Edit only there. Run `bun install --frozen-lockfile` there first.

## 1. Goal

Plan D7: write-batch reads `source_paths` in every mode, repair included. Lane commit `48acd3307` made `batch-lane.ts` copy `source_paths` from the dispatch manifest row onto repair units (next to the `schema_facts` join) and added `source_paths` to `batch.reads.repair` in `.claude/skills/write-batch/SKILL.md`. Eight existing tests now fail because their manifests, envelopes or inline handoffs predate the field. Make them pass without weakening what they test.

## 2. Acceptance criteria

1. These pass with `bun test --isolate ./<file>`:
   - `apply-change-routes.test.ts`: "repair kind resolves subroutine and handoff validates: write-batch missing_sections" and "… write-batch violations".
   - `batch-scripts.test.ts` or the file holding "write-batch repair handoff validates", "repair refuses a stale envelope against a newer gate handoff even though the old log is valid", "an extra top-level envelope key survives repair with raw byte-identical (failed envelope)", "repair entry preserves spec_path and extra fields with repo-rooted path".
   - `inject-context.test.ts`: "batch mode emits repair subroutine for repair.kind present".
   - `finished-site-review.test.ts` (or the file holding it): "replay: unacceptable findings -> emit -> per-producer repair > per-producer batch-lane repair stages producer-correct units; operator dispositions never stage".
   Full failing log: `/tmp/akrogon-1000/website-writing-brie-6a3a3a40dec6/repair-run.log` if present, else rerun the command in section 7.
2. Every other test in those 14 files still passes.
3. Each fix gives the input the field a real manifest now has: `init-manifest.md` writes `source_paths` (ordered voice sources, may be `[]`) on every manifest unit, so a test manifest row or inline write-batch work item gains `source_paths: []` or a real listed path. No assertion is loosened. No test is deleted.
4. If a case shows that a repair unit whose manifest row lacks `source_paths` should still work (for example, a non-write-content producer routed to another batch skill), stop and return a mismatch with evidence instead of changing `batch-lane.ts`.

## 3. Read first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/writing-briefs/website-writing-brief/plan.md` (D7, Implementation notes).
- `.claude/skills/_shared/scripts/batch-lane.ts` (the repair path near the schema-facts join), `.claude/skills/_shared/scripts/context-build.ts:330-345` (`batch-missing-read`).
- `.claude/skills/write-content/subroutines/prep/init-manifest.md` (manifest unit shape with `source_paths`).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths: the test files named in criterion 1 and fixtures they read under `.claude/hooks/tests/fixtures/` or `.claude/hooks/tests/harness/fixtures/` that hold dispatch manifests or write-batch repair inputs. Prerequisite: lane commit `48acd3307`. No shared test resource. Runs beside U4 (owns only `website-writer-context.test.ts` and `fixtures/client-voice-spine/replay.ts`).

## 5. Do-not, reasons and exceptions

- Do not edit `batch-lane.ts`, `context-build.ts` or write-batch SKILL.md. The join and the read rule are plan decisions. Exception: none. Return a mismatch.
- Do not touch `fixtures/client-voice-spine/**` or any recording directory. U4 and U5 own them, and recordings are never hand-patched.
- Do not loosen or delete an assertion. The fix is adding the field real manifests now carry.
- A conflict returns a mismatch with evidence. Exception: a revised brief from A.

Reasons restated: plan-owned code, other units' paths, history recordings, and the tests guard real behavior.

## 6. Ordered steps

1. Run the 14-file command, confirm the 8 failures.
2. For each, find the manifest or inline handoff and add `source_paths`.
3. Rerun until green.

Advisory size: about 6 files, under 30 turns.

## 7. Commands

`bun test --isolate ./.claude/hooks/tests/apply-change-routes.test.ts ./.claude/hooks/tests/blueprint-phase-split.test.ts ./.claude/hooks/tests/batch-lane-fixtures.test.ts ./.claude/hooks/tests/batch-size-fit.test.ts ./.claude/hooks/tests/check-batch-lane-trace.test.ts ./.claude/hooks/tests/gate-repairs-adapter.test.ts ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/family-resolver.test.ts ./.claude/hooks/tests/foundation-split-acceptance.test.ts ./.claude/hooks/tests/skill-registry.test.ts ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/finished-site-review.test.ts ./.claude/hooks/tests/schema-spine.test.ts ./.claude/hooks/tests/writer-proof.test.ts`, then `AKROGON_BASE=08a6c3a0de7de59c3dccbacaabbee0e68f7523a0 bun run hooks:parity && bun run contracts:verify`.

## 8. Done-when, evidence and report

Commit in the worktree (no co-author line). Every commit changing an existing test or fixture file ends with one trailer per changed file: `Test-Change: <exact path> init-manifest.md now writes source_paths on every manifest unit and write-batch repair reads require it; input gains the field, no expectation changed`. Return the commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
