# Brief 3: unit text and operator docs name the redesign (U3)

## 1. Goal

The site-design worker is told what `redesign` means, and operators are told how to request one. Plan decisions D8, D9.

## 2. Numbered acceptance criteria

1. (Criterion 6) `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` tells the worker that whenever the spec carries `redesign`, the new package resolves every listed reason (`operator_reason` and each `gate_reasons` entry), and that when `redesign.replaced_revision` is present the saved package in `output_dir` is being replaced and is read only to see what failed. The Inputs field list names `redesign` carrying `{replaced_revision?, operator_reason?, gate_reasons}`. The existing line that a create or operator-redesign unit writes `repairs_used: 0` stays. `bun .claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts --check-subroutines` exits 0.
2. (Criterion 7) `.claude/skills/design-satellite-homepage/SKILL.md` and the homepage-design row of `.claude/workspaces/seo/satellite-network/runbook.md` (line 74, "Homepage design or variety defects; exhausted design repair ...") name `00-network/homepage-design-request.json` with `operator_named_sites` (the site ids to redesign) and `operator_reasons` (one non-blank reason per named site, keyed by site id, required until the request is consumed for that site; prep refuses `DESIGN_REQUEST_INVALID` otherwise).

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` (Inputs :24, Output contract :69)
- `.claude/skills/design-satellite-homepage/SKILL.md` :45-62 (prep steps and the unit table row at :60)
- `.claude/workspaces/seo/satellite-network/runbook.md` :70-76
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` (`FORBIDDEN_TOKENS`: `style_hints:`, `section_list:`, `layout_catalog:`, `layout:` must never appear in the subroutine text)

## 4. Change list and needed interfaces

Owned paths: `subroutines/units/site-design.md`, `SKILL.md` (both under `.claude/skills/design-satellite-homepage/`), `.claude/workspaces/seo/satellite-network/runbook.md`. No prerequisite, no shared test resource. Worktree created at `f3d434c8ba63ccd2be8df442ed3b71ba50037f8e`.

Spec shape the text describes: `redesign: { replaced_revision?: number, operator_reason?: string, gate_reasons: string[] }`. Present on an operator-named unit and on a fresh unit over a saved package whose plan inputs moved; absent on unnamed creates and repairs. Objective of a package-replacing unit: "Redesign the homepage for site <s> of network <n>, replacing saved revision <r>; spec.redesign lists the reasons the new package resolves."

Keep each addition to a few plain sentences. Edit the existing runbook row in place; add to SKILL.md where prep or the request is described (one or two sentences).

## 5. Do-not, reasons and exceptions

- Do not touch scripts or tests (U1/U2 own scripts; tests are locked).
- Do not add steering content (style hints, section lists, layouts) to site-design.md: the steering-only contract forbids it.
- Do not rewrite unrelated text.

Standing exclusions: never run any `git stash` subcommand (all worktrees share one stash; a pop can lift a sibling worker's edit); to check base behaviour use a second worktree of the base. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft f3d434c8ba63ccd2be8df442ed3b71ba50037f8e` and make the unit's one returned commit. Never stop a process by command-line pattern (`pkill -f`, `killall`); use `akrogon stop-run <run-id>`. Write and edit no test file: a planned test that is wrong or stays red once your code is correct is a mismatch returned to A with evidence. Do not change scope or interfaces outside this brief; return a mismatch naming the conflicting requirement, the evidence and the smallest brief correction. No commit co-author lines.

Reasons and exceptions restated: the stash ban protects sibling workers (no exception); tests are locked after planning (exception: none for workers); scope changes need a revised brief from A.

## 6. Ordered steps

1. site-design.md Inputs list + one short redesign paragraph (criterion 1).
2. SKILL.md and runbook row (criterion 2).
3. Run section 7.

Advisory size: 3 files, under 12 turns.

## 7. Commands

Run `bun install --frozen-lockfile --backend=copyfile` once in the worktree first.

- `akrogon run-check --name u3-subroutines -- bun .claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts --check-subroutines`
- `akrogon run-check --name u3-instructions -- bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts -t '^(?!.*redesign.carries.reason).*'`

## 8. Done-when, evidence and report

Done when both commands pass; quote the added sentences in the report.

Keep command output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line; read logs back with `akrogon log <path>`. Paste at most a short excerpt.

End your return with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <id>
