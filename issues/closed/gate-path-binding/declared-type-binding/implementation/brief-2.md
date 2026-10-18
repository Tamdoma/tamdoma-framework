# Brief U2: real declarations for the five gate-owning skills

Worktree: `/home/ivan/.akrogon/worktrees/framework/declared-type-binding-u2`

## 1. Goal

Declare every `${key}` placeholder used by the five real `verification-gates.json` files with its real type, per plan decision D3. Input-carried keys get `optional` `type: path` entries in SKILL.md `inputs:`; output-carried `deliverable_dir` keeps its subroutine `outputs` home; the mis-typed `type: string` `deliverable_dir` declarations in `arch-create-analytics-config/subroutines/apply/*.md` are corrected to `type: path`.

## 2. Acceptance criteria

1. `.claude/skills/dev-build-astro/SKILL.md` `inputs.optional` gains `project_path` `type: path` with a one-line description (used by post-build gates and `dist_root` resolution).
2. `.claude/skills/dev-create-pitch/SKILL.md` `inputs.optional` gains `project_path` `type: path`.
3. `.claude/skills/design-create-design-system/SKILL.md` `inputs.optional` gains `design_system_path` `type: path`.
4. `deliverable_dir` in `arch-create-analytics-config/subroutines/apply/declined-import.md`, `apply/offer-import.md`, `apply/offer-import-preflight.md`, `apply/offer-import-verify.md` reads `type: path` (each currently `type: string` in `inputs.required` or `inputs.optional`).
5. No other declaration changes: `deliverable_dir` output declarations in `prep/load-handoff.md` and `design-create-design-system/subroutines/finalize/{brand-tokens,satellite-tokens}.md` already carry `type: path` and stay untouched.

## 3. Read-first list

- `.claude/skills/dev-build-astro/SKILL.md` (`inputs.optional` block, entries for `dist_root`/`analytics_config_path` as the pattern)
- `.claude/skills/dev-create-pitch/SKILL.md` (`inputs` block)
- `.claude/skills/design-create-design-system/SKILL.md` (`inputs.optional` block)
- `.claude/skills/arch-create-analytics-config/subroutines/apply/{declined-import,offer-import,offer-import-preflight,offer-import-verify}.md`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: the three SKILL.md files and the four subroutine `.md` files above. No shared test resource. No prerequisite.

`project_path` descriptions, matching sibling style:
- dev-build-astro: `Path to the built Astro project root; bound by post-build gates and dist_root resolution.` — place it inside `optional:` near `mockup_path`/`site_url`.
- dev-create-pitch: `Path to the built pitch project root; bound by the assemble-phase gates.` — in `optional:`.
- design-create-design-system `design_system_path`: `Path to the design-system token directory consumed by the token-contrast gate.` — in `optional:`.

## 5. Do-not, reasons and exceptions

- Do not add `deliverable_dir` to SKILL.md `inputs` — it is output-carried and already declared `type: path` in subroutine `outputs`; adding an input declaration would make handoff validation demand an input that is never sent.
- Do not declare `log_path` — the binder binds it from `handoff.outputs` where declared, and no real gate file uses it (plan D4).
- Do not edit tests, hooks, gate files or other skills — all are out of this unit's owned paths.
- Do not touch `required:` lists — the gate keys are optional at skill level (`dev-build-emdash` `project_path` is `required` there, but these skills take it per-phase; optional matches the existing `project_path` subroutine declarations).
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing that change. Restated: exclusions above stand unless A revises this brief.

## 6. Ordered steps

1. Edit the three SKILL.md files (criteria 1-3). Advisory: 3 files.
2. Correct the four `type: string` → `type: path` entries (criterion 4). Advisory: 4 files, one-line edits.
3. Run the commands in section 7.

## 7. Commands

Keep outputs with `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line:

- `akrogon run-check --name u2-frontmatter -- bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts` — expected: green (reads the touched arch-config subroutine files).
- `akrogon run-check --name u2-verify-apply-selftest -- node .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js --self-test` — expected: green (the real gate script's own fixtures).
- Optionally `bun run skills:scan` if quick; report result.

## 8. Done-when, evidence and report

Commit only your chunk on the detached HEAD with a `fix(declared-type-binding):` style message, and return the commit ID plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results, with check log lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
