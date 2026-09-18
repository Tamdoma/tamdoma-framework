# Brief 5: live two-lane acceptance matrix

## 1. Goal

Produce the criterion-5 evidence: real host invocations on both lanes (`/command` and the Skill tool) covering the six required inputs (plan D14, N7). A helper-script test alone does not satisfy this criterion.

## 2. Numbered acceptance criteria

Run each scenario in a scratch consumer project whose `.claude/` tree is a verbatim copy of the worktree's, using the installed `claude` binary (`/home/ivan/.local/bin/claude`, 2.1.276). Record command, lane, and observed result for each:

1. Empty positional input — `/admin-satellite-help` (or `/admin-project-init`) with no args: no `!`-line or inject-context error; the skill body runs.
2. Name positional input — `/admin-activate-workspace <name>`: the name reaches the body (a body-level error such as "package not found" is a PASS — the removed failure was the startup `!`-line failure).
3. Valid repo-relative handoff — a handoff skill invoked with a repo-relative handoff path: inject-context runs, handoff prints, no `Is a directory` cat failure.
4. Marker-rooted handoff — same with a `/.spec/...` path.
5. Missing intended handoff — handoff skill with a nonexistent path: fails naming the path (inject-context `handoff file missing` on `/command`, `handoff-invalid` block on the Skill lane).
6. Malformed existing handoff — handoff skill with a file containing invalid JSON: fails naming the path (`handoff file malformed` on `/command`, `handoff-invalid` on the Skill lane).

Cover both lanes across the matrix: `/command` for at least scenarios 1, 2, 5, 6; the Skill tool for at least scenarios 3, 4, and one of 5/6. Skill-tool dispatch: run `claude -p` (or interactive) in the scratch project with a prompt instructing a `Skill` tool call, e.g. `Use the Skill tool: skill="test-verify" args="<handoff-path>"`. `--dangerously-skip-permissions` may be needed for non-interactive runs.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/argument-kind/argument-kind-frontmatter/plan.md` (D14, N7, open limitation)
- `learnings/history/2026-09-13-arguments-brace-form-not-substituted.md` — the prior scratch-consumer method (verbatim `.claude/` copy, real `claude` dispatches).
- `.claude/skills/admin-satellite-help/SKILL.md` — no-arg positional.
- `.claude/skills/admin-activate-workspace/SKILL.md` — name-arg positional.
- `.claude/skills/test-verify/SKILL.md` — handoff skill for Skill-lane dispatch.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

No repo changes. Scratch project under `/tmp/argument-kind-acceptance/` (or similar outside the worktree):

1. `mkdir` scratch root; `cp -a <worktree>/.claude <scratch>/`; `git init` inside scratch (the `!` line uses `git rev-parse --show-toplevel`).
2. Write handoff fixtures under `<scratch>/.spec/orchestrator/handoffs/`: one valid `handoff-v1` for `test-verify` (shape: `{$schema:"handoff-v1", id, skill:"test-verify", mode:"direct", inputs:{...}, outputs:{log_path:"/.spec/orchestrator/logs/test-verify.md"}, user_confirmation:{proceed:true}}` — copy the shape from `.claude/hooks/tests/harness/fixtures/pretool-skill-baseline.json`), one malformed file (`{ not json`).
3. Run the matrix; capture stdout/stderr per scenario into `evidence/` files.
4. Write the matrix results table into the report; the scratch dir may remain under /tmp (not in the repo).

## 5. Do-not, reasons and exceptions

- Do not modify the worktree or the copied `.claude/` tree — the evidence must be against the leaf's actual code.
- Do not substitute a bun-level inject-context run for a host invocation — the criterion requires the host's substitution behavior.
- Do not commit anything in the worktree for this unit — evidence lives in the report and /tmp artifacts.
- Return a mismatch with evidence to the plan author instead of changing scope; the exception is a revised brief from B.

Restated: read-only on the repo, real host runs only, evidence recorded; conflicts come back as a mismatch.

## 6. Ordered steps

1. Build the scratch project and fixtures.
2. `/command` lane: scenarios 1, 2, 5, 6.
3. Skill lane: scenarios 3, 4, and one of 5/6.
4. Record each result (command + outcome) in `evidence/` and the report table.
5. Run the commands in section 7 (unchanged-code check only).

Advisory size: ~6 scenarios, under 40 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/argument-kind-frontmatter
export AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All six scenarios executed on the required lanes with recorded outcomes; the report names the evidence paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
