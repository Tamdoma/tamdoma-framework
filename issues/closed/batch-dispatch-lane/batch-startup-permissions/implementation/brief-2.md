# Brief 2: three frontmatter edits + post-change probes + checks

## 1. Goal

Apply the leaf's only code change and capture post-change harness evidence (plan D1, D4b–d, D5). Depends on brief 1's scratch consumer at `/tmp/batch-startup-permissions/`.

## 2. Numbered acceptance criteria

1. Line 9 of `.claude/skills/write-batch/SKILL.md`, `.claude/skills/arch-template-build-batch/SKILL.md` and `.claude/skills/design-compose-batch/SKILL.md` in the worktree reads exactly `allowed-tools: [Read, Write, Bash]`; no other line in those files changes; `meta-batch-slot-*` untouched.
2. The same three files under `/tmp/batch-startup-permissions/scratch/.claude/skills/` carry the identical edit (re-copy the three files from the worktree after editing).
3. Post-change direct run: `CLAUDE_CONFIG_DIR=/tmp/batch-startup-permissions/config claude -p '/write-batch /.spec/orchestrator/handoffs/probe.json' --model haiku --output-format stream-json --verbose` from the scratch dir shows a `task_started` event whose prompt contains injected context (`<persisted-output>` with `## Handoff` and `## Principles`) and zero `Shell command permission check failed` lines; saved to `evidence/post-change-direct.jsonl`.
4. Post-change pooled run: same command with `/meta-batch-slot-1` shows `task_started` whose prompt contains the rendered worker (`# Write Batch (forked)` inside persisted output) and zero permission-check-failed lines; saved to `evidence/post-change-pooled.jsonl`.
5. `bun run contracts:verify`, `bun run hooks:parity` and `bun run skills:scan` pass in the worktree.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-dispatch-lane/batch-startup-permissions/plan.md` — D1, D4, D5
- `.claude/skills/meta-batch-slot-1/SKILL.md` — the target declaration `[Read, Write, Bash]` to match
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Worktree edits (the leaf's entire code diff):

- `.claude/skills/write-batch/SKILL.md` line 9: `allowed-tools: [Read, Write]` → `allowed-tools: [Read, Write, Bash]`
- `.claude/skills/arch-template-build-batch/SKILL.md` line 9: same
- `.claude/skills/design-compose-batch/SKILL.md` line 9: same

Then `cp` those three files over `scratch/.claude/skills/<name>/SKILL.md`.

Success signal is startup only (plan D5): `task_started` with injected context = pass; the worker's later writes are irrelevant. Fail signature: `Shell command permission check failed ... requires approval`.

## 5. Do-not, reasons and exceptions

- Do not touch any other line of the three SKILL.md files — the `!` line, body prohibitions ("Never use Bash", reads limited to `work.items`) stay verbatim per the locked design.
- Do not edit `meta-batch-slot-*`, `_template/SKILL.md`, `parallel.md` or add any test — the design forecloses a repo-wide startup-line rule and scopes this leaf to the three lines.
- Do not run `claude` without `CLAUDE_CONFIG_DIR` or with `--dangerously-skip-permissions` — either masks or bypasses the check under test.
- Do not reuse a `claude` session across the edit — frontmatter is cached per session; every probe is a fresh `claude -p` invocation.
- Return a mismatch with evidence to the plan author instead of changing scope; the exception is a revised brief from B.

Restated: three lines only, no new tests or docs, isolated config mandatory, fresh invocation per probe; conflicts come back as a mismatch.

## 6. Ordered steps

1. Edit the three worktree SKILL.md line-9 values → criterion 1.
2. Copy the three files into the scratch tree → criterion 2.
3. `cd /tmp/batch-startup-permissions/scratch && CLAUDE_CONFIG_DIR=/tmp/batch-startup-permissions/config timeout 120 claude -p '/write-batch /.spec/orchestrator/handoffs/probe.json' --model haiku --output-format stream-json --verbose > /tmp/batch-startup-permissions/evidence/post-change-direct.jsonl 2>&1`; verify `task_started` present with `## Principles` in its prompt and no denial line → criterion 3.
4. Same for `/meta-batch-slot-1` → `evidence/post-change-pooled.jsonl`; verify `task_started` prompt contains `# Write Batch (forked)` → criterion 4.
5. In the worktree: `bun run contracts:verify`, `bun run hooks:parity`, `bun run skills:scan` → criterion 5.
6. `git status --short` in the worktree shows only the three SKILL.md files modified.

Advisory size: 3 files, under 15 turns.

## 7. Commands

`AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811` — changed-test command: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` (run in the worktree). Plus `bun run skills:scan` per criterion 5.

## 8. Done-when, evidence and report

Done when all five criteria hold with pasted evidence: the three edited lines, both probes' pass signals (quote the `task_started` subtype line and the absence-of-denial grep count), and the three green check outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
