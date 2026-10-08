# Brief U4: worker unit-result instructions (three SKILL.md edits)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator-u4`

## 1. Goal

Plan.md D4: make the three existing-file-kind batch workers state their per-unit result in log frontmatter `units[]` per the injected `## Log facts` contract, replacing the old body result line in dev-extract-batch. These files feed live re-recordings later, so wording must be exactly what the reader contract accepts.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-extract-batch/SKILL.md` Turn 2: the `reviewed <unit_id>: PASS | CORRECTED | FAIL <reason>` body-line instruction is deleted and replaced by a `units[]` instruction. PASS and CORRECTED map to `result: done` (CORRECTED lists each correction under `findings[]`), FAIL maps to `result: failed` with `findings[]` naming the reason, an unattempted unit is `result: not_run`. The instruction names `outputs.log_path` frontmatter, not the body.
2. `.claude/skills/write-satellite-batch/SKILL.md` Log block: one sentence stating every `work.items` unit appears exactly once in the log frontmatter `units[]` list with `result: done | failed | not_run`, its `outputs`, and `findings` where it carries any — no new body format.
3. `.claude/skills/test-rendered-satellite-batch/SKILL.md`: same `units[]` sentence in its Log block; the over-cap refusal paragraph is updated so the refused log lists every unit `result: failed` in `units[]` (replacing the `Failed: handoff over the 10-site review cap` body enumeration).
4. `bun run hooks:selftest` and `bun run hooks:parity` pass (no contract test should reference the old `reviewed` line — verify by grep first; if one exists report it instead of editing).
5. `git diff` touches exactly the three SKILL.md files.

## 3. Read-first list

- `.claude/hooks/infrastructure/log-facts.ts` → `renderLogFactsContract()` at the bottom — the exact vocabulary (`done`, `failed`, `not_run`, `outputs?`, `findings?`).
- The three SKILL.md files, the blocks named in §2.
- `.claude/skills/_shared/scripts/context-build.ts:325` — where `## Log facts` is injected.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Line-level edits only. Keep each file's voice (imperative, terse). Keep the existing `Reply with exactly:` blocks untouched — the reply contract is separate from the log contract.

## 5. Do-not, reasons and exceptions

- Do not edit `renderLogFactsContract()` or any file in `hooks/` — log-facts-reader owns the contract; changing it is another leaf's scope. Exception: a committed contract test asserting the removed `reviewed` line — report as mismatch.
- Do not add schema keys, subroutines, or examples beyond the `units[]` sentence.
- Do not run or re-record workers — A owns recordings.
- A conflicting requirement returns a mismatch with evidence, not a scope change; exception: revised brief from A.

## 6. Ordered steps

1. `grep -rn "reviewed <unit_id>\|reviewed.*PASS" .claude/hooks/ .claude/skills/` — list every reference before editing; tests referencing it are a mismatch return.
2. Make the three edits.
3. `bun run hooks:selftest` and `bun run hooks:parity`; paste tails.
4. Commit.

Advisory size: 3 files, under 25 turns.

## 7. Commands

`cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator-u4 && AKROGON_BASE=90b1701f7b0f3c46e2dcb9b060424bf42c877716 bun run hooks:selftest` (plus `bun run hooks:parity`).

## 8. Done-when, evidence and report

Three-file diff; green output pasted; commit `feat: unit results in worker log instructions (U4)`; report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
