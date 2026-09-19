# Plan: batch-startup-permissions

Debate off (`debate: "no"`); synthesized directly from brief + locked design. The verification recipe below was probed end-to-end on the installed harness (Claude Code 2.1.276) during planning: pre-change denial, post-change direct start, and pooled start all reproduced in a scratch consumer.

## Decisions

- **D1 — The only repo change is three frontmatter lines.** Line 9 of `.claude/skills/write-batch/SKILL.md`, `.claude/skills/arch-template-build-batch/SKILL.md` and `.claude/skills/design-compose-batch/SKILL.md` becomes `allowed-tools: [Read, Write, Bash]` (currently `[Read, Write]`). Nothing else in those files changes: the `!` startup line, the body instruction forbidding reads outside `work.items`, and "Never use Bash" all stay verbatim. `meta-batch-slot-*` are untouched (they already declare Bash).
- **D2 — Harness evidence runs in a scratch consumer, never the live worktree.** Build `/tmp/batch-startup-permissions/scratch/` as `cp -a <worktree>/.claude <scratch>/` plus `git init` inside the scratch (the `!` line runs `git rev-parse --show-toplevel`). Write one valid handoff at `<scratch>/.spec/orchestrator/handoffs/probe.json` — copy the shape of `.claude/hooks/tests/fixtures/inject-context/write-batch-single-type.json` (`mode: "direct"`, `skill: "write-batch"`, `outputs.log_path`, one `work.items` entry) — plus the input files it names. The worker's own writes are irrelevant; only startup matters.
- **D3 — Isolate ambient permissions or the defect is masked.** The operator's `~/.claude/settings.json` allows bare `Bash`, which approves the `!` line regardless of `allowed-tools` — probes under the real config pass pre-change and prove nothing. Every harness run uses `CLAUDE_CONFIG_DIR=/tmp/batch-startup-permissions/config` seeded with `~/.claude/.credentials.json` and a `.claude.json` carrying `userID`, `oauthAccount`, `hasCompletedOnboarding`, `lastOnboardingVersion` copied from the real one. Additionally strip the bare `"Bash"` entry from the copied `<scratch>/.claude/settings.json` allow-list, so the run stays valid even if workspace trust is accepted interactively. Hooks still run untrusted, so the copied hook tree is exercised.
- **D4 — Evidence order: pre-change first, then edit, then post-change.** (a) Run the scratch consumer as copied (pre-change): `CLAUDE_CONFIG_DIR=<config> claude -p '/write-batch /.spec/orchestrator/handoffs/probe.json' --model haiku --output-format stream-json --verbose` — capture the verbatim `Shell command permission check failed for pattern "!`bun ...`": ... requires approval` line; this is the prompt's content (interactive mode shows the same message inline, confirmed on 2.1.276). (b) Apply the three edits to the worktree, then apply the same edit to the scratch copy (or re-copy the three files). (c) Post-change direct: same `claude -p` command — pass when the stream shows `task_started` whose prompt contains the injected context (`<persisted-output>` with `## Handoff` and `## Principles`) and no `permission check failed` line. (d) Post-change pooled: `claude -p '/meta-batch-slot-1 /.spec/orchestrator/handoffs/probe.json' ...` — pass when `task_started` shows the rendered worker (`# Write Batch (forked)` inside persisted output). Frontmatter is cached per session: each run must be a fresh `claude` invocation, and an interactive session must be restarted after editing.
- **D5 — Success signal is startup, not worker completion.** The criterion is "starting without a permission prompt". A `task_started` event carrying injected context is the pass; whether the fork then writes units depends on fixture completeness and is out of scope. The fail signature is exactly the `Shell command permission check failed ... requires approval` line.
- **D6 — Report records.** The implementation report records: `claude --version` output; the verbatim pre-change denial line; the post-change direct run's evidence (injected context present, no denial); the pooled run's evidence. Evidence files (stream-json captures) may live under the leaf's `implementation/` directory in the authoritative checkout or `/tmp` — the report quotes the key lines verbatim either way.

## Read-first

- `.claude/skills/write-batch/SKILL.md` — line 9 `allowed-tools`, line 50 `!` line, body prohibitions that stay
- `.claude/skills/arch-template-build-batch/SKILL.md` and `.claude/skills/design-compose-batch/SKILL.md` — line 9, `!` line at :33
- `.claude/skills/meta-batch-slot-1/SKILL.md` — the already-working declaration `[Read, Write, Bash]` to match
- `.claude/skills/_shared/scripts/inject-context.ts` — what the `!` line runs; `--render <slot>` path for pooled invocation
- `.claude/hooks/tests/fixtures/inject-context/write-batch-single-type.json` — valid handoff shape for the probe
- `issues/chart/batch-dispatch-lane/forks/startup-permissions.md` — fork findings: `allowed-tools` preapproves the injected command; no repo-wide shape test
- `learnings/LESSONS.md` — leaf artifacts go to the authoritative checkout's `issues/` tree, not the worktree's

## Interfaces

No code interfaces change. The contract surface is the three `allowed-tools` frontmatter values and the harness behavior they gate.

## Ordered checklist

1. Build the scratch consumer and isolated config (D2, D3); write the handoff fixture and its input files.
2. Pre-change probe: `claude -p '/write-batch <handoff>'` under the isolated config; capture the verbatim denial line → criterion 3 (pre-change prompt).
3. Edit line 9 in the three worktree SKILL.md files to `allowed-tools: [Read, Write, Bash]`; mirror the same edit into the scratch copy → criterion 1.
4. Post-change probes: direct `/write-batch` and pooled `/meta-batch-slot-1` under the isolated config; capture `task_started` with injected context and no denial → criterion 3.
5. `bun run contracts:verify`, `bun run hooks:parity`, `bun run skills:scan` all green; no new test or rule added → criterion 2.
6. Write the implementation report in the authoritative checkout's `issues/open/batch-dispatch-lane/batch-startup-permissions/implementation/` with the D6 records.

## Verification

- `grep -n 'allowed-tools' .claude/skills/{write-batch,arch-template-build-batch,design-compose-batch}/SKILL.md` → all three read `[Read, Write, Bash]` at line 9; `meta-batch-slot-*/SKILL.md` unchanged.
- `git status` in the worktree shows only the three SKILL.md files modified.
- `bun run contracts:verify && bun run hooks:parity && bun run skills:scan` green.
- Report contains the four D6 records verbatim.

## Open limitation

`.claude/skills/_template/SKILL.md` (comment lines 133-135) and `.claude/workflow/orchestrator/parallel.md` (:294) still teach "writer and composition batch skills: `allowed-tools: [Read, Write]`" — stale guidance that produced this defect. The design scopes this leaf to the three frontmatter lines only; correcting the docs is left to a sibling or follow-up.

## Operator actions

None — no credentials or `.env` keys (design: agent-owned, no secrets).
