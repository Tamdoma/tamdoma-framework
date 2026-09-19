# Brief 3: guarantee docs and checksum regeneration

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/bash-output-allowlist`

## 1. Goal

Land the doc guarantee (plan D9, leaf criterion 5) and regenerate hook checksums as the last write to the hook tree (plan D10).

## 2. Acceptance criteria

1. `.claude/workflow/orchestrator.md` states, in the Runtime Model section, that skill output trees (`deliverables/`, `logs/`, `qa/`, `browser-automation/` under `.spec/`) accept only listed read-only commands and trusted `.claude/` runners through Bash; all other writes go through Write or a Skill.
2. `.claude/docs/architecture.md` states the same guarantee in its Hooks section.
3. `bun .claude/hooks/scripts/generate-checksums.ts` runs after all hook edits and `checksums.json` diffs only on the files this leaf touched (`types/index.ts`, `infrastructure/hook-logger.ts`, `pretool/pretool-bash-astro-init.ts`, `validation/classify-spec-bash-mutation.ts`).
4. `bun run hooks:parity && bun run contracts:verify` green.

## 3. Read-first list

- `.claude/workflow/orchestrator.md` — Runtime Model section (~:7-40); match its terse style
- `.claude/docs/architecture.md` — Hooks section (~:84-91)
- `.claude/hooks/scripts/generate-checksums.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Two doc sentences, one per file. No new sections, no headings.
- `checksums.json` regenerated, not hand-edited.

## 5. Do-not, reasons and exceptions

- Do not edit code — brief 2 owns it; exception: none.
- Do not touch `.claude/hooks/AREA.md` — it has no Bash-guard line and stays accurate; exception: none.
- Do not regenerate checksums before confirming the hook files are final — stale checksums are a known failure mode; exception: none.
- Restated: docs plus checksums only, checksums last.

## 6. Ordered steps

1. Add the guarantee sentence to `orchestrator.md` (criterion 1).
2. Add the guarantee sentence to `architecture.md` Hooks section (criterion 2).
3. Run `bun .claude/hooks/scripts/generate-checksums.ts`; verify the diff touches only the four hook files (criterion 3).
4. Run the changed-test command (criterion 4).

Advisory size: 3 files, under 12 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/bash-output-allowlist
: "${AKROGON_BASE:?AKROGON_BASE is required}" && AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when both docs carry the guarantee, `checksums.json` is regenerated with a clean diff, and the command passes. Paste the checksum diff summary and command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
