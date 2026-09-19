# Implementation report: batch-startup-permissions

Base: `819b4bc6f29fd3080161a20baa854c0e7fc02811` · Head: `e2f8bfe942e8273711cc2d0d5c186ab1d9646cb5` on `batch-startup-permissions`

## Changed files and reasons

- `.claude/skills/write-batch/SKILL.md` line 9: `allowed-tools: [Read, Write]` → `[Read, Write, Bash]` — the `!` startup line runs `bun … inject-context.ts`; without Bash the fork's startup command needs approval and never runs (seed 27).
- `.claude/skills/arch-template-build-batch/SKILL.md` line 9: same change, same reason.
- `.claude/skills/design-compose-batch/SKILL.md` line 9: same change, same reason.

No other lines touched; `meta-batch-slot-*` unchanged (already declare Bash). Matches the pooled-slot declaration exactly.

## Harness verification (criterion 3)

Harness: Claude Code `2.1.276` (`/home/ivan/.local/bin/claude`). Method: scratch consumer at `/tmp/batch-startup-permissions/scratch/` (verbatim `.claude/` copy + `git init`, bare `"Bash"` stripped from the copied `settings.json` allow-list) run under isolated `CLAUDE_CONFIG_DIR=/tmp/batch-startup-permissions/config` (credentials + onboarding keys copied). Isolation is required because the operator's global `~/.claude/settings.json` allows bare `Bash`, which masks the defect — confirmed during planning: the same pre-change invocation passes under the real config and fails under the isolated one.

- **Pre-change direct invocation (the prompt):** `claude -p '/write-batch /.spec/orchestrator/handoffs/probe.json' --model haiku --output-format stream-json --verbose` produced, verbatim:

  ```
  Shell command permission check failed for pattern "!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-batch "/.spec/orchestrator/handoffs/probe.json"`": This Bash command contains multiple operations. The following part requires approval: bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-batch "/.spec/orchestrator/handoffs/probe.json"
  ```

  No `task_started` event — the fork never started. Evidence: `/tmp/batch-startup-permissions/evidence/pre-change-direct.jsonl`. (Interactive mode shows the identical message inline; verified on 2.1.276 during planning.)

- **Post-change direct invocation:** same command after the edit produced `task_started` (`task_id a7d0c53f7d63cc9a4`, `/write-batch`) whose prompt contains the injected context (`<persisted-output>` with `## Handoff` and `## Principles`); `Shell command permission check failed` count: 0. Started without a permission prompt. Evidence: `/tmp/batch-startup-permissions/evidence/post-change-direct.jsonl`.

- **Post-change pooled invocation:** `claude -p '/meta-batch-slot-1 /.spec/orchestrator/handoffs/probe.json' ...` produced `task_started` (`task_id aaf1f78c649897bd0`) whose prompt contains the rendered worker (`# Write Batch (forked)`); denial count: 0. Evidence: `/tmp/batch-startup-permissions/evidence/post-change-pooled.jsonl`.

## Commands run

- `bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings only).
- `bun run skills:scan` — `compliant=84 failures=0`; all three edited skills COMPLIANT.
- `bun run hooks:selftest` — 1498 pass, 0 fail (full suite, run by B).
- `git status` — only the three SKILL.md files modified; no `issues/` files on the branch.

## Known limitations

- `.claude/skills/_template/SKILL.md` (comment lines 133-135) and `.claude/workflow/orchestrator/parallel.md` (:294) still teach `allowed-tools: [Read, Write]` for writer/composition batch skills — the stale guidance that produced this defect. Out of scope per the locked design (three frontmatter lines only); flagged for a follow-up.
- Evidence files begin with the expected untrusted-workspace warning (`Ignoring 8 permissions.allow entries`), which makes the check stricter, not looser.
- Worker completion after startup is not asserted — the criterion is startup without a prompt; the probe handoff's unit writes are irrelevant.

## Unverified criteria

None. Criterion 1 (three lines), criterion 2 (three checks green, no new rule), criterion 3 (version, pre-change prompt, post-change direct and pooled starts) all verified above.
