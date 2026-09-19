# Brief 1: scratch consumer + pre-change permission probe

## 1. Goal

Build the isolated scratch consumer and capture the pre-change denial evidence for criterion 3 (plan D2, D3, D4a). No repo files change in this unit.

## 2. Numbered acceptance criteria

1. `/tmp/batch-startup-permissions/scratch/` exists with a verbatim copy of the worktree's `.claude/`, a `git init` inside it, and the bare `"Bash"` entry removed from the copied `.claude/settings.json` `permissions.allow` list.
2. `/tmp/batch-startup-permissions/config/` exists containing `.credentials.json` (copied from `~/.claude/`) and `.claude.json` carrying `userID`, `oauthAccount`, `hasCompletedOnboarding`, `lastOnboardingVersion` copied from `~/.claude.json`.
3. A valid handoff exists at `<scratch>/.spec/orchestrator/handoffs/probe.json` (shape copied from `.claude/hooks/tests/fixtures/inject-context/write-batch-single-type.json`, `skill: "write-batch"`, `mode: "direct"`) plus the input files its `work.items` name.
4. The pre-change run `CLAUDE_CONFIG_DIR=/tmp/batch-startup-permissions/config claude -p '/write-batch /.spec/orchestrator/handoffs/probe.json' --model haiku --output-format stream-json --verbose` from `<scratch>` produces the verbatim line `Shell command permission check failed for pattern "!`bun ... inject-context.ts write-batch ...`": ... requires approval`, saved to `/tmp/batch-startup-permissions/evidence/pre-change-direct.jsonl`.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-dispatch-lane/batch-startup-permissions/plan.md` — D2, D3, D4a
- `.claude/hooks/tests/fixtures/inject-context/write-batch-single-type.json` — handoff shape to copy
- `.claude/skills/write-batch/SKILL.md` — line 9 (currently `[Read, Write]`), line 50 `!` line
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

No repo changes. Create only under `/tmp/batch-startup-permissions/`:

- `scratch/` = `cp -a <worktree>/.claude scratch/` then `git init` in `scratch/` (the `!` line runs `git rev-parse --show-toplevel`).
- Strip the bare `"Bash"` element from `scratch/.claude/settings.json` `permissions.allow` (keep every other entry; hooks are unaffected).
- `config/` = `mkdir -p`; `cp ~/.claude/.credentials.json config/`; write `config/.claude.json` with keys `userID`, `oauthAccount`, `hasCompletedOnboarding`, `lastOnboardingVersion` copied verbatim from `~/.claude.json` (python3 json load/dump is fine).
- `scratch/.spec/orchestrator/handoffs/probe.json` — copy the fixture shape; keep `unit_type: "service-page"` and the `/.spec/fixture/...` paths; create `scratch/.spec/fixture/u1.yaml`, `a.md`, `u2.yaml`, `b.md` (one-line contents) and `scratch/.spec/fixture/out/`.
- `evidence/` directory for captures.

The `claude` binary is `/home/ivan/.local/bin/claude` (2.1.276). Run it with `timeout 120`. The workspace will print an "Ignoring N permissions.allow entries ... not been trusted" warning — expected and correct; do not accept trust.

## 5. Do-not, reasons and exceptions

- Do not edit anything in the worktree — this unit is evidence capture only; edits are unit 2.
- Do not run `claude` without `CLAUDE_CONFIG_DIR` — the operator's global settings allow bare `Bash` and would mask the denial, producing false-pass evidence.
- Do not accept the workspace trust dialog or set `hasTrustDialogAccepted` — untrusted is what neutralizes the copied settings' allow-list.
- Do not use `--dangerously-skip-permissions` — it bypasses the check under test.
- Return a mismatch with evidence to the plan author instead of changing scope; the exception is a revised brief from B.

Restated: read-only on the repo, isolated config mandatory, no skip-permissions, no trust acceptance; conflicts come back as a mismatch.

## 6. Ordered steps

1. `mkdir -p /tmp/batch-startup-permissions/{scratch,config,evidence}`; `cp -a <worktree>/.claude /tmp/batch-startup-permissions/scratch/`; `git -C /tmp/batch-startup-permissions/scratch init` → criterion 1.
2. Remove bare `"Bash"` from `scratch/.claude/settings.json` allow-list → criterion 1.
3. Seed `config/` per section 4 → criterion 2.
4. Write `probe.json` and the four input files → criterion 3.
5. `cd /tmp/batch-startup-permissions/scratch && CLAUDE_CONFIG_DIR=/tmp/batch-startup-permissions/config timeout 120 claude -p '/write-batch /.spec/orchestrator/handoffs/probe.json' --model haiku --output-format stream-json --verbose > /tmp/batch-startup-permissions/evidence/pre-change-direct.jsonl 2>&1` → criterion 4.
6. `grep -c "Shell command permission check failed" evidence file` ≥ 1 and `grep -c "task_started"` = 0 → criterion 4.

Advisory size: ~6 files under /tmp, under 15 turns.

## 7. Commands

No repo files change; no changed-test run. The probe command in step 5 is the unit's check.

## 8. Done-when, evidence and report

Done when the evidence file contains the verbatim denial line and no `task_started` event. Paste the denial line and the grep counts into the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
