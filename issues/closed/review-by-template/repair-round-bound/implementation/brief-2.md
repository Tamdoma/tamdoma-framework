# Sub-brief 2: repair-round-bound docs (plan U2, D5)

Worktree: /home/ivan/.akrogon/worktrees/framework/repair-round-bound-u2 (created at lane commit aae11a7619).

## 1. Goal

Plan unit U2 / decision D5: make the orchestrator docs name the new gate-counted repair exit. `gate-repairs.ts emit` now (already landed on the lane) counts consecutive same-gate envelopes staging one `unit_id` for one `kind` and, on a third consecutive failing run, still writes its envelope and exits 1 printing `HALT: INCOMPLETE:<unit_id>:<kind>:<items>` on stderr. The docs must record this without adding any plan or state field.

## 2. Numbered acceptance criteria

1. `.claude/workflow/orchestrator/parallel.md` Repair Lane "Exits by cause" paragraph names this exit together with the HALT Protocol's bound: a third consecutive failing run of the same gate on one `unit_id`+`kind` exits non-zero `HALT: INCOMPLETE` from `gate-repairs.ts emit`, which stops that unit's repair lane until a run does not stage it. The bound citation points at `/.claude/skills/_shared/common-boilerplate.md#halt-protocol` or restates `2 repair rounds`.
2. `.claude/workflow/orchestrator/mini-blueprint-plan.md` gains one pointer line (best fit: under "## Plan Walking") saying Repair Lane exits in `parallel.md` apply to this walk, including the round-bound `HALT: INCOMPLETE` exit.
3. `.claude/skills/test-verify/SKILL.md` Repairs epilogue exit-1 sentence gains the new case: exit 1 can also print `HALT: INCOMPLETE` lines after the envelope was written, when a third consecutive failing run of the same gate stages a unit for the same kind. Its current text claims exit 1 writes no `repairs.json`, which is false now.
4. No new plan field, state field, gate type or schema field anywhere; prose only.

## 3. Read-first

- `.claude/workflow/orchestrator/parallel.md` — "### Repair Lane", the "Exits by cause." paragraph.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — "## Plan Walking".
- `.claude/skills/test-verify/SKILL.md` — "#### Repairs epilogue (every route)", the paragraph beginning "Exit 0 prints `WRITTEN`".
- `.claude/skills/_shared/common-boilerplate.md` — "## HALT Protocol {#halt-protocol}" for the bound's exact name.
- `.claude/skills/_shared/scripts/gate-repairs.ts` — the landed `emitRepairs` for what the exit does (read-only).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `parallel.md`: add the exit to the "Exits by cause." paragraph — a gate rerun that stages a unit already staged by the two immediately preceding envelopes of the same gate is the third round; `gate-repairs.ts emit` then writes its envelope and exits non-zero `HALT: INCOMPLETE`, and that unit leaves the lane for the operator until a run does not stage it. Cite the HALT Protocol's at-most-2-rounds bound (`common-boilerplate.md#halt-protocol`).
- `mini-blueprint-plan.md`: one line under Plan Walking pointing at the parallel.md Repair Lane exits.
- `test-verify/SKILL.md`: extend the sentence "Exit 1 prints `UNMAPPABLE_FINDING:<route>:<code>:<unit>` or a `gate-repairs:` schema error: the FAIL verdict stands, no `repairs.json` is written, and the emit error is recorded in the log." so a `HALT: INCOMPLETE` exit-1 is described as writing the envelope first, distinct from the no-write errors. Keep it to the sentence(s) needed.
- Owned paths: the three files above. No shared test resource. No prerequisite chunks; U1 (emit) already landed on the lane at aae11a7619.
- Worktree created at lane commit aae11a7619.

## 5. Do-not, reasons and exceptions

- Do not add fields to the YAML plan block in mini-blueprint-plan.md, state frontmatter, or any schema — brief criterion 5 forbids plan/state fields; exception: none.
- Do not restate the counting mechanics beyond one sentence; the source of truth is gate-repairs.ts; exception: the bound number itself (`2 repair rounds` / `HALT: INCOMPLETE`) may be named since parallel.md must name the exit and its bound.
- Do not edit `composition-slot-audit.md`, `rendered-variant-review.md`, `halt.md` or `common-boilerplate.md` — the plan records them as unchanged (their run dirs are never the `<id>` form, so the exit cannot occur there, and halt.md already covers exhaustion); exception: a revised brief from A.
- Do not touch code or tests — this is a docs unit; a test that is wrong returns a mismatch.
- Return a mismatch with evidence instead of changing scope or wording beyond this brief; the exception is a revised brief from A authorizing it.
- Standing exclusion: never run any `git stash` subcommand — every worktree shares one stash and a pop can lift a sibling's edit; to check base behavior use a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft aae11a7619` and make the unit's returned commit once, so the cherry-pick of that one commit carries all the work.

These exclusions stand for the reasons given; the only exception to each is the named one.

## 6. Ordered steps

1. Read the four Read-first doc sections and the landed `emitRepairs` halt block (criteria 1–3).
2. Edit `parallel.md` "Exits by cause." (criterion 1), `mini-blueprint-plan.md` Plan Walking (criterion 2), `test-verify/SKILL.md` epilogue exit line (criterion 3).
3. Run the commands in section 7 (criterion 4).
4. Commit the three files as one commit, message `docs(framework): name the emit round-bound HALT: INCOMPLETE exit in repair lane docs`, then run the Done-when report.

Advisory size: 3 files, under 15 turns.

## 7. Commands

In the worker worktree, keep output through run-check:

```bash
akrogon run-check --name rrb-docs -- sh -c 'grep -n "HALT: INCOMPLETE" .claude/workflow/orchestrator/parallel.md && grep -n "halt-protocol\|2 repair rounds" .claude/workflow/orchestrator/parallel.md && grep -n "Repair Lane\|halt-protocol" .claude/workflow/orchestrator/mini-blueprint-plan.md && grep -n "HALT: INCOMPLETE" .claude/skills/test-verify/SKILL.md'
```

Cite the printed `check rrb-docs: <exit> <path>` line; `akrogon log <path>` reads it back.

## 8. Done-when, evidence and report

All three files edited per criteria 1–3, the section-7 command exits 0, one commit exists on top of aae11a7619 carrying only these doc edits, and the report below is filled with the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
