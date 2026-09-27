# Brief 6: caller docs (commands + paths) and parallel.md #55 wording

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-lane-module`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-and-bash-lane/batch-lane-module/plan.md` (steps 8-17)

## 1. Goal

Point every documented caller at the new module and apply the two `parallel.md` #55 wording fixes. Plan D9, acceptance criteria 2 and 9 (last two items). Briefs 1-5 have landed; the `.sh` names must survive nowhere outside history notes after this brief.

## 2. Numbered acceptance criteria

1. `parallel.md`: the three Batch Scripts contract bullets, the round-dispatch step, the handoff-shape intro line, the repair-lane step, the finalize bullet, and the finalize-subroutine bullet use `bun .claude/skills/_shared/scripts/batch-lane.ts <create|repair|sync>` forms with the same arguments; the `inputs.units` example in Batch Handoff Shape is replaced by the real `work.items` shape (units carry `unit_id`, `unit_type`, `path`, per-unit keys); the prep-subroutine bullet states `manifest-enforcement.ts` checks only unit_id handoffs. No coverage/outcome/acceptance wording changes.
2. `write-content/subroutines/finalize/sync-manifest.md`: command block uses the module sync form; nothing else changes.
3. `.claude/skills/AREA.md`: the batch-dispatch helper paragraph names `batch-lane.ts` (create/repair/sync) instead of the three `.sh` files. Stays at most 40 lines with exactly Commands, Key files, Non-obvious patterns, See also as second-level sections.
4. Each prep subroutine names the module where it named a `.sh` helper, same meaning: arch-create-wireframe `compute-template-batches.md`, design-create-components `compute-batch-assignments.md`, design-create-compositions `page-planner.md`, design-create-mockup `variant-planner.md`, dev-build-astro `compute-batch-assignments.md`, test-audit-deliverable `compute-check-batches.md`, test-audit-technical-seo `compute-audit-batches.md`. (`compute-content-batch-assignments.md` was handled in brief 4; still grep it.)
5. `git grep -n -E "make-batch-handoffs|make-repair-handoffs|sync-manifest\.sh" -- .claude package.json` returns no match outside history notes (the `.sh` files themselves still exist; B deletes them).
6. `bun run contracts:verify` passes.
7. `write-content/subroutines/prep/extract-unit-specs.md` sections 8.5-8.6 examples match the fixed 8.2 formula (batches from units and batch size only, contiguous assignment): update the stale `total_batches`, `batch_ids`, and modulo-distribution example text so the doc is internally consistent. Keep the edit to the example blocks.

## 3. Read-first list

- `.claude/workflow/orchestrator/parallel.md` (Batch Scripts ~94-96, dispatch ~102, handoff shape ~139-170, repair lane ~173, finalize ~300)
- `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts` (~88-106: only `inputs.unit_id` handoffs are validated; use for exact scope wording)
- `.claude/skills/AREA.md`
- `.claude/skills/write-content/subroutines/finalize/sync-manifest.md`
- Any one prep file from criterion 4 for the replacement pattern
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit the 10 files in criteria 1-4. Replacement forms: `bun .claude/skills/_shared/scripts/batch-lane.ts create <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>`, `... repair <repairs> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>`, `... sync <manifest>`. In prose where a bare script name appeared, use `batch-lane.ts create|repair|sync`.
- `parallel.md` handoff-shape example: replace the `inputs.units[]` block with `inputs: {batch_id, manifest_path, batch_assignments_path, output_path}` plus `work: {batchId, parallel_max, items: [{unit_id, unit_type, path, ...}]}` matching what the module actually writes.
- `extract-unit-specs.md` 8.5-8.6: minimal example-block updates for criterion 7 (counts and distribution matching 8.2).
- `parallel.md` prep bullet: append the scope note that containment enforcement in `manifest-enforcement.ts` checks only handoffs carrying `inputs.unit_id`.
- No code or test changes. Verification is the criterion-5 grep plus contracts:verify.

## 5. Do-not, reasons and exceptions

- Do not touch coverage, outcome, or acceptance wording in `parallel.md` or `sync-manifest.md`; gate-repairs owns it. Exception: none.
- Do not touch the repair invocation wording beyond the command form; gate-repairs owns it. Exception: none.
- Do not touch code, tests, or `write-content/SKILL.md` (brief 4 owned it). Exception: a revised brief from B.
- Do not delete the `.sh` files. Exception: none.
- On any conflict between this brief and the plan or live code, return a mismatch with evidence instead of changing scope or an interface; the only way forward on a mismatch is a revised brief from B.
- Reasons restated: the gate-repairs scope split is locked; code and tests have landed; deletion order stays with B.

## 6. Ordered steps

1. `parallel.md` for criterion 1 (command forms, handoff-shape example, scope note).
2. `sync-manifest.md` and `AREA.md` for criteria 2-3.
3. The seven prep subroutines for criterion 4.
4. Run the criterion-5 grep and `bun run contracts:verify` for criteria 5-6; fix the 8.5-8.6 examples for criterion 7; paste all output.

Advisory size: 11 files of small edits, under 18 turns.

## 7. Commands

Configured changed-test command (run as work lands):

```bash
export AKROGON_BASE=e1239972329b38c00aa8e99f4e6366e7cafcad5c
bun run hooks:parity && bun run contracts:verify
```

Targeted evidence: the same `contracts:verify` run plus the criterion-5 grep. Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted grep and verify output. Report limitations and anything unverified explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
