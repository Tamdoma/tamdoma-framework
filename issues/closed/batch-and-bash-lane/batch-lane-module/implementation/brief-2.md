# Brief 2: inject-context boundary halts + boundary tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-lane-module`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-and-bash-lane/batch-lane-module/plan.md` (steps 3 and 19)

## 1. Goal

Check the batch handoff shape once at the injection boundary: a malformed batch handoff halts with a named code and the offending unit instead of silently loading no procedure. Plan D3, D7, acceptance criterion 6. Brief 1 has landed, so `deriveUnitMode` is importable from `check-batch-reads.ts`.

## 2. Numbered acceptance criteria

1. A `batch:` worker handoff with no `work.items` halts non-zero with a named code on stderr.
2. A unit with a `unit_type` not in the worker's `batch.units` map halts non-zero naming the code and the offending unit id.
3. A repair unit with a kind missing from the worker's `batch.repairs` map halts non-zero naming the code and the offending unit id.
4. A unit missing its per-mode reads (per the worker's `batch.reads` map and the D3 mode order) halts non-zero naming the code, unit id, mode, and key.
5. Mode derivation order is repair first, then `review_only`, otherwise create, shared with `check-batch-reads.ts` (import, not a copy).
6. Existing `inject-context.test.ts` cases still pass; create-brief injection and the non-batch route path are unchanged.

## 3. Read-first list

- `.claude/skills/_shared/scripts/inject-context.ts` (batch selection loop ~152-164, create-brief injection ~208-225)
- `.claude/skills/_shared/scripts/check-batch-reads.ts` (brief-1 exports to import)
- `.claude/skills/write-batch/SKILL.md` (batch.units / batch.repairs / batch.reads maps)
- `.claude/hooks/tests/inject-context.test.ts` (harness pattern: temp spec root, `writeHandoff`, `run`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit `.claude/skills/_shared/scripts/inject-context.ts`:
  - Import `deriveUnitMode` from `./check-batch-reads.ts`.
  - In the batch branch only: if `handoff.work?.items` is missing or not an array, `fail` with a named code (e.g. `batch-missing-work-items`).
  - Per item: when the item is not repair-mode and its `unit_type` has no entry in `batch.units`, fail naming code + unit id. When the item is repair-mode and `item.repair.kind` has no entry in `batch.repairs`, fail naming code + unit id.
  - Per item per-mode reads: look up `batch.reads[mode]` where mode is `create` | `review` | `repair` from `deriveUnitMode`; a missing key fails naming code + unit id + mode + key. Only key presence is checked here (existence-on-disk stays in check-batch-reads preflight).
  - Keep the existing `fail()` helper and message prefix style (`inject-context: ...`). Keep the subroutine-selection loop behavior for valid handoffs byte-identical.
- Edit or extend `.claude/hooks/tests/inject-context.test.ts` (or add one new test file beside it if cleaner): one test per criterion 1-4 driving the real script with a `batch:` worker handoff, asserting exit code and stderr naming the code and unit id, plus one test pinning the mode order.

## 5. Do-not, reasons and exceptions

- Do not add a new `mode` field to units or handoffs; derivation from existing fields is the locked design. Exception: none.
- Do not change the non-batch route path, section order, or `--render` behavior. Exception: a revised brief from B.
- Do not touch `batch-lane.ts`, `batch-scripts.test.ts`, or skill docs; other briefs own them. Exception: a revised brief from B.
- Do not duplicate the mode derivation; import it. Exception: a mismatch return with evidence if the brief-1 export is missing or unusable.
- On any conflict between this brief and the plan or live code, return a mismatch with evidence instead of changing scope or an interface; the only way forward on a mismatch is a revised brief from B.
- Reasons restated: the locked design forbids a mode field and non-batch changes; file ownership prevents edit collisions; one derivation removes the whole drift class.

## 6. Ordered steps

1. Tests first for criteria 1-4: add the boundary tests, run them against the unmodified script to show red (silent pass-through), paste the red output (file: `.claude/hooks/tests/inject-context.test.ts` or the new file).
2. `inject-context.ts` for criteria 1-5: implement the halts, rerun to green (file: `.claude/skills/_shared/scripts/inject-context.ts`).
3. Rerun the full existing `inject-context.test.ts` for criterion 6.

Advisory size: 2 files, under 10 turns.

## 7. Commands

Configured changed-test command (run as work lands):

```bash
export AKROGON_BASE=e1239972329b38c00aa8e99f4e6366e7cafcad5c
bun run hooks:parity && bun run contracts:verify
```

Targeted evidence for this brief:

```bash
bun test ./.claude/hooks/tests/inject-context.test.ts
```

Do not run the full suite; B runs it. Do not regenerate checksums; B does that last.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted red-then-green output, the configured command above passes, and no other file is touched. Report limitations and anything unverified explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
