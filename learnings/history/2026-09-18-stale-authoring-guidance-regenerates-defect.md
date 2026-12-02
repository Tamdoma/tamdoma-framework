# 2026-09-18: stale authoring guidance regenerates a fixed defect

## Case

`batch-startup-permissions` fixed three batch worker skills whose `allowed-tools: [Read, Write]` blocked the `!` startup line (`bun … inject-context.ts`) with a permission prompt, so directly invoked forks never started. The leaf corrected the three frontmatter lines only; `_template/SKILL.md` (comment lines 133-135) and `.claude/workflow/orchestrator/parallel.md` (:294) still teach `allowed-tools: [Read, Write]` for writer/composition batch skills.

## Evidence

- Pre-change probe under isolated `CLAUDE_CONFIG_DIR`: `Shell command permission check failed for pattern "!`bun … inject-context.ts" write-batch …": … requires approval`, no `task_started` (`/tmp/batch-startup-permissions/evidence/pre-change-direct.jsonl`).
- Post-change direct and pooled probes: `task_started` with injected context, zero denials.
- Review B nit 1: the stale guidance "will regenerate it for the next batch skill."

## Learning

When a defect traces to guidance that authors copy (templates, orchestrator docs), fixing the instances without the source leaves the generator live. Either scope a sibling leaf to the doc, or the next skill written from the template reintroduces the defect. A done-criterion that greps the teaching sites for the stale shape would have caught this at authoring time.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/985

Applied 2026-12-02 by .claude/settings.json:13: the `Bash(bun:*)` allow entry (pinned by .claude/hooks/tests/page-line-contract.test.ts) runs the `!` inject-context startup line on every path, so no batch skill's allowed-tools can reintroduce the startup permission prompt; the stale teaching is removed from `_template/SKILL.md` and `parallel.md`, which now name the settings entry as the permission source.
