# Brief 3: retarget batch-scripts.test.ts + partition/sync tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-lane-module`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-and-bash-lane/batch-lane-module/plan.md` (step 18)

## 1. Goal

Run the existing batch-script assertions against the new module and add the partition-rule and sync-interaction tests. Plan D2, D10, acceptance criteria 4, 5, 7. Briefs 1 and 2 have landed.

## 2. Numbered acceptance criteria

1. Every existing `batch-scripts.test.ts` assertion runs against `batch-lane.ts` (create/repair/sync subcommands) with behavior preserved: envelope shape, pass-through keys, `verified_inputs`, log naming, atomicity, lane validity, preflight failures. The only removed case is the `bash -n` parse test, which has no meaning for a TypeScript module.
2. `create` keeps referencing the supplied assignments path in `inputs.batch_assignments_path`; `repair` keeps generating `<repairs>.batches.yaml` and referencing it.
3. New partition tests, each exiting non-zero and naming the offending unit ids on stderr: unassigned unit (now fatal, was warn-only), unit in two batches, batch over the cap, two units with the same output path, batch holding two `group` values. A valid grouped input produces exact coverage in create and repair. Repair chunks entries in file order within each `group`, never mixes groups, and units without `group` form one implicit group.
4. `create` validates the supplied `_batch-assignments.yaml` and never recomputes it (a test with a valid but non-obvious partition passes through unchanged).
5. Sync tests: sync reads disk only, writes only `status:` plus `updated:`, keeps `complete`-iff-file-exists; a unit whose file exists is still emitted by `repair` when an envelope lists it.
6. The full file passes: `bun test ./.claude/hooks/tests/batch-scripts.test.ts`.

## 3. Read-first list

- `.claude/hooks/tests/batch-scripts.test.ts` (the file to retarget)
- `.claude/skills/_shared/scripts/batch-lane.ts` (brief-1 CLI: arg orders, exit codes, stderr text)
- `.claude/skills/write-batch/SKILL.md` (batch.reads maps used by preflight cases)
- `.claude/hooks/tests/inject-context.test.ts` (temp-fixture harness style)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit `.claude/hooks/tests/batch-scripts.test.ts` only:
  - Replace the three script paths with `bun <batch-lane.ts> <create|repair|sync>` invocations; every `run([...])` call gains the subcommand as its first script arg. Keep fixture text, SKILL names, log dir, and all assertions except the `bash -n` test and the warn-only test (rewritten to expect fatal exit + named unit ids).
  - Add partition tests per criterion 3 using small inline fixtures (manifest + assignments with `group` fields, cap via `units_per_batch`).
  - Add the no-recompute test per criterion 4 and the repair-emits-existing-file test per criterion 5.
  - CLI contract (from brief 1): create takes 9 args in the old `make-batch-handoffs.sh` order; repair takes 8 args in the old `make-repair-handoffs.sh` order; sync takes 1 arg; usage errors exit 2, validation errors exit 1.
  - Checksum note: this file is covered by `.claude/hooks/checksums.json`; B regenerates checksums after the last hook-tree edit, so just edit normally.

## 5. Do-not, reasons and exceptions

- Do not weaken any existing assertion to make it pass; a behavior gap in the module is a mismatch with evidence, not a test edit. Exception: the two named rewrites (bash -n removal, warn-to-fatal).
- Do not touch `batch-lane.ts`, `inject-context.ts`, `check-batch-reads.ts`, or any skill doc. Exception: a revised brief from B.
- Do not delete the `.sh` files. Exception: none.
- On any conflict between this brief and the plan or live code, return a mismatch with evidence instead of changing scope or an interface; the only way forward on a mismatch is a revised brief from B.
- Reasons restated: the retarget proves the port, so assertions are the fixed point; module and doc files have other owners; deletion order stays with B.

## 6. Ordered steps

1. Retarget run-calls and paths for criterion 1; run the file to show current state (expect failures only where brief-1 behavior legitimately differs, e.g. the two named rewrites); paste output (file: `.claude/hooks/tests/batch-scripts.test.ts`).
2. Apply the two named rewrites for criteria 1-2; rerun to green.
3. Add partition tests for criteria 3-4; run each new test against a deliberately broken input first where cheap (red), then green.
4. Add sync-interaction tests for criterion 5; rerun the whole file for criterion 6.

Advisory size: 1 file, under 12 turns.

## 7. Commands

Configured changed-test command (run as work lands):

```bash
export AKROGON_BASE=e1239972329b38c00aa8e99f4e6366e7cafcad5c
bun run hooks:parity && bun run contracts:verify
```

Targeted evidence for this brief:

```bash
bun test ./.claude/hooks/tests/batch-scripts.test.ts
```

Do not run the full suite; B runs it. Do not regenerate checksums; B does that last.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted full-file output, the configured command above passes, and no other file is touched. Report limitations and anything unverified explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
