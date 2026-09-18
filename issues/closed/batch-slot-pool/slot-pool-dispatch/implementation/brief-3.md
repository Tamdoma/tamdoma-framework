# Brief 3: parallel_max bound, scripts, docs, probe removal, lesson

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/slot-pool-dispatch`

## 1. Goal

Bind `parallel_max` to the pool size everywhere it is declared or emitted, replace the probe protocol in `parallel.md` with the pool contract, delete the dead probe, and record the measured lesson. Plan decisions D6, D7, D8; brief done-criteria 5 and 6.

## 2. Numbered acceptance criteria

1. `.claude/hooks/types/contracts.ts` `work` gains `parallel_max?: number`.
2. `validate-handoff-schema.ts` errors when `work.parallel_max` is a number greater than the pool size. Read the size from `.claude/skills/_shared/constants/batch-slot-pool.json` via `resolveInRepo` (already imported) inside the existing `work` check (`validateBatchOutputs`, :1261-1268); an unreadable or invalid constant disables the bound. New cases in `.claude/hooks/tests/validate-handoff-schema.test.ts`: `parallel_max: 6` errors, `5` and absent pass.
3. `make-batch-handoffs.sh` emits `parallel_max: <pool size>` instead of the hardcoded `2` (:109): `pool=$(jq -r '.size' "$repo/.claude/skills/_shared/constants/batch-slot-pool.json")` then `--argjson pool "$pool"` → `parallel_max: $pool`. Extend `.claude/hooks/tests/batch-scripts.test.ts` to assert the emitted value is 5.
4. The eight parent declarations become `parallel_max: 5`: `arch-create-wireframe/SKILL.md:126`, `design-create-components/SKILL.md:78`, `design-create-mockup/SKILL.md:152`, `design-create-compositions/SKILL.md:32`, `write-content/SKILL.md:183` (also replace its stale `measured 2026-09-09` comment with a pool-contract comment), `dev-build-astro/SKILL.md:317`, `test-audit-technical-seo/SKILL.md:260`, `test-audit-deliverable/SKILL.md:77`. After: `grep -rn "parallel_max: 2" .claude/skills/` is empty.
5. `parallel.md` rewrite: :65 and :88 drop the probe placeholder for the pool contract (`parallel_max` equals the slot pool size in `batch-slot-pool.json`; it is concurrency only, never a batch size); :97 removes the `probe-fork-concurrency.sh` bullet; the Round Dispatch Protocol (:100-108) gains: handoffs keep `skill: <worker>`; the orchestrator invokes `Skill(skill="meta-batch-slot-<n>", args=<handoff path>)` picking the lowest-numbered slot not recorded `running` in `parallel_execution.batches[].slot` (new optional field shown in the state block :113-135); a hook block naming an occupied slot means pick the next slot; `parallel_max` above the pool is a prep error — no overflow, no same-name fallback; `max_concurrent: 5` in the state block; onboarding example :311 `parallel_max: 5`. `handoff-schema.md:303` gains one sentence: `parallel_max` must not exceed the batch slot pool size.
6. Deleted: `.claude/skills/_shared/scripts/probe-fork-concurrency.sh`, `.claude/skills/_shared/test-fork-probe/` (whole dir), `.claude/hooks/tests/fork-probe.test.ts`. `.claude/skills/AREA.md:18` updated to drop the probe mention. `.claude/hooks/tests/context-loading-coverage.md` regenerated via `bun run hooks:verify-libraries` (or `bun .claude/hooks/tests/scan-context-loading.ts`) so the `test-fork-probe` row is gone. `grep -rn "probe-fork-concurrency\|test-fork-probe" .claude/` returns nothing.
7. `learnings/LESSONS.md` gains the line `- 2026-09-18: fork-concurrency 2026-09-18 2.1.276 flat=2 — same-name Skill calls serialize into pairs while distinct names launch together; see learnings/history/2026-09-18-fork-concurrency.md.` (match the file's entry style) and `learnings/history/2026-09-18-fork-concurrency.md` records the case: six same-name calls ran as pairs (flat=2), five distinct-name slot skills all backgrounded with five-way overlap, evidence `issues/chart/skill-fork-lifecycle/forks/batch-concurrency.md`, learning: distinct registered names are the only in-primitives way to concurrent Skill forks.

## 3. Read-first list

- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateBatchOutputs` :1261-1268, `resolveInRepo` import :19.
- `.claude/hooks/types/contracts.ts` — `work` :125-128.
- `.claude/skills/_shared/scripts/make-batch-handoffs.sh` — :51-56 (jq setup), :109 (hardcode).
- `.claude/workflow/orchestrator/parallel.md` — :65, :82-135, :311.
- `.claude/workflow/orchestrator/handoff-schema.md` — :295-305.
- `.claude/hooks/tests/batch-scripts.test.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts` — test styles.
- `issues/chart/skill-fork-lifecycle/forks/batch-concurrency.md` — measured evidence for the history file.
- `learnings/LESSONS.md` + one history file — entry style.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Files: `contracts.ts`, `validate-handoff-schema.ts`, `validate-handoff-schema.test.ts`, `make-batch-handoffs.sh`, `batch-scripts.test.ts`, the eight SKILL.md files, `parallel.md`, `handoff-schema.md`, `AREA.md`, `context-loading-coverage.md` (regenerated), `LESSONS.md`, `history/2026-09-18-fork-concurrency.md`; deletions in criterion 6. Pool constant path: `.claude/skills/_shared/constants/batch-slot-pool.json` (`{"size": 5}`, created by brief-1 — verify it exists first).

## 5. Do-not, reasons and exceptions

- Do not change `units_per_agent_per_round` or batch-size semantics — `parallel_max` is concurrency only.
- Do not add slot skills to `parallel_execution.skill` docs as the worker — the state block keeps the worker name; `slot` is a new per-batch field.
- Do not keep any `parallel_max: 2` in skill frontmatter or the probe's "until a recorded probe says otherwise" phrasing — the placeholder is replaced by the pool contract.
- Do not edit the ten batch skills' SKILL.md files.
- Do not hand-edit `context-loading-coverage.md` — regenerate it.
- Do not edit files under `issues/`.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. These exclusions exist because the brief locks the pool-bound contract wording, the worker-name invariant in handoffs/state, and generated-file regeneration.

## 6. Ordered steps

1. Verify `batch-slot-pool.json` exists (brief-1 output); if missing, return a mismatch.
2. `contracts.ts` + `validate-handoff-schema.ts` bound + validator tests (criteria 1-2); run `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts`.
3. `make-batch-handoffs.sh` + `batch-scripts.test.ts` (criterion 3); run `bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts`.
4. Eight SKILL.md edits (criterion 4); grep verify.
5. `parallel.md` + `handoff-schema.md` (criterion 5).
6. Deletions + `AREA.md` + regenerate coverage doc (criterion 6); grep verify.
7. `LESSONS.md` + history file (criterion 7).
8. Run the changed-test command.

Advisory size: about 18 files, under 60 turns.

## 7. Commands

Changed-test command (from the worktree root):

```bash
AKROGON_BASE=8284ddabb129923a551c79e477beb897c2d8ad6d bun run hooks:parity && bun run contracts:verify
```

Plus the unit's own tests: `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/batch-scripts.test.ts` (`./` prefix required).

## 8. Done-when, evidence and report

All seven criteria pass with pasted output: the two test runs, both greps (`parallel_max: 2` empty, probe references empty), the coverage regeneration diff, and the changed-test command result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
