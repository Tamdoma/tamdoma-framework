# Brief U3: docs — held-list surfaces named where outputs are read

Worktree: `/home/ivan/.akrogon/worktrees/framework/held-file-list-u3` (detached at the lane HEAD). Commit your chunk there; return the commit ID.

## 1. Goal

Implement plan.md decision D8's two doc lines for leaf `held-file-list`: the restart check names the reader command, and the orchestrator contract names where the held list surfaces.

## 2. Acceptance criteria

- `.claude/skills/admin-project-status/SKILL.md` `## Process` names `bun .claude/hooks/scripts/held-files.ts` as the check for open held files after a restart — one line or numbered step, matching the file's style.
- `.claude/workflow/orchestrator/invoke-contract.md` names the held list's relay points — advance-phase stdout after an advance, the completion notice at drain, the checkpoint resolution output — and the reader command `bun .claude/hooks/scripts/held-files.ts`. One line, appended where the completion notice/advance usage is already described (~line 127, the paragraph naming `posttool-skill` delivery and `advance-phase.ts` close).

No criterion test gates these files; the check is the diff itself and that both lines are accurate to the landed code (`readLiveHeldFiles` prints `held: <reason> — <path> ...`, silent when empty).

## 3. Read-first list

- `.claude/skills/admin-project-status/SKILL.md` — whole file (short; `## Process` is steps 1–4).
- `.claude/workflow/orchestrator/invoke-contract.md` — the paragraph around line 127 that names `posttool-skill` notice delivery and `advance-phase.ts`.
- `.claude/hooks/tests/held-files.test.ts` — the `C6` tests show what the reader command and notices actually emit, for wording accuracy.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Two files, one line each (or one numbered step inside `## Process` for the skill file). No code.

## 5. Do-not, reasons and exceptions

- Do not add sections, restate the mechanism, or document internals — one line each; the leaf's design limits docs to naming the surface; exception: a revised brief.
- Do not touch any other doc, code or test file — out of scope; exception: none.
- A contradiction between this brief and the real files returns as a mismatch with evidence; the exception is a revised brief from A.

Reasons restated: docs record surfaces, not mechanism; scope limits keep the diff minimal. The only exception is a revised brief from A.

## 6. Ordered steps

Advisory: 2 files, under 6 turns.

1. `admin-project-status/SKILL.md`: add the restart-check line in `## Process`.
2. `invoke-contract.md`: add the relay-points line where advance-phase/notice delivery is described.
3. Commit.

## 7. Commands

No test commands. Run `akrogon run-check --name u3-diff -- git --no-pager diff` once to keep the final diff, and cite the `check u3-diff:` line.

## 8. Done-when, evidence and report

Both lines landed, commit on the worktree HEAD. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
