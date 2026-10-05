# Brief 5 — evidence pass on true rows

Read this whole brief before editing. Follow sections 5 and 6. Reread section 8 and fill its report before returning.

## 1. Goal

For every `true` row in `<LEAF>/implementation/scan.md`, find the deciding evidence and the side it selects (plan D4; leaf `write-content-contradictions`). Finder only: no code edits.

## 2. Numbered acceptance criteria

1. `<LEAF>/implementation/evidence.md` exists with one section per `true` row id: `chosen_side` (A/B/none), `evidence_class` (code / test / consumer / dated-source / computation / none), `evidence` (exact `file:line` or URL plus verbatim quote/output proving the side), and `notes` (why losing side is wrong, any partial-validity caveat).
2. Evidence order enforced: code that reads/enforces the value → a test asserting it → a confirmed same-field consumer → dated outside source (stale facts only: re-read the source, quote it; no quote = `evidence_class: none`) → computation with formula source plus exact inputs (wrong-fact). Lower classes apply only when no higher class exists.
3. Rows with no usable evidence are marked `evidence_class: none`, `chosen_side: none` — do not pick a side. Exception: a stale fact whose primary source quote the second agent can re-read counts only with the dated source attached.
4. Rows with `provenance: excluded-surface` or `outside-skill-side` get evidence collected the same way but are marked `fix-owner: sibling/seed` (they are recorded, not fixed here).
5. You write nothing under `issues/` inside the worktree and commit nothing.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `<LEAF>/brief.md`, `<LEAF>/design.md`, `<LEAF>/plan.md`, `<LEAF>/implementation/scan.md`, `<LEAF>/implementation/pins.md`
- Evidence surfaces (grep/read as needed):
  - `.claude/skills/_shared/scripts/repairs-envelope.ts`, `batch-lane.ts`, `inject-context.ts`, `context-build.ts`
  - `.claude/hooks/` including `tests/` (e.g. `parallel-execution-mandate.test.ts`, `inject-context.test.ts`, `validate-paragraph-rhythm.test.ts`)
  - `.claude/skills/_shared/subroutines/`, `_shared/libraries/`, `.claude/workflow/` consumers of write-content output
  - Other skills' references: `grep -rln "write-content" .claude/skills/` minus the skill itself
  - `git log -S` / `git blame` for intent when both sides are prose
- Worktree for reading: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/write-content-contradictions-u1`

## 4. Change list and needed interfaces

Writes only: `<LEAF>/implementation/evidence.md`. `<LEAF>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/write-content-contradictions`. Prerequisite: scan.md + pins.md. No shared test resource. Judge worker runs concurrently — never read `implementation/judge.md` if it appears.

## 5. Do-not, reasons and exceptions

- Do not edit or commit worktree files. Exception: none.
- Do not read `implementation/judge*.md` — the judge must stay blind to your evidence; reading it would break the score calibration. Exception: none.
- Do not invent evidence: if no code/test/consumer/source/computation decides, the row is `none`. Exception: none.
- Do not treat a model's memory as a source for stale facts; a dated primary source must be re-read and quoted (fetch or local doc). Exception: none.
- Restated: evidence only; `none` is a valid, required answer when evidence is absent; never look at judge artifacts.

## 6. Ordered steps

1. Read scan.md true rows and pins.md. ~1 artifact + greps; under 80 turns.
2. For each true row: grep the live surfaces in section 3 for code/test/consumer evidence; use `git log -S` when prose-only intent is checkable; write the row section.
3. Mark every row's `chosen_side` or `none` per D4 order.

## 7. Commands

No code changes: `test_changed` does not apply. `grep`, `git log -S`, `git blame`, `sed -n` freely.

## 8. Done-when, evidence and report

`evidence.md` covers every `true` row in scan.md; each row states class and side or `none`. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
