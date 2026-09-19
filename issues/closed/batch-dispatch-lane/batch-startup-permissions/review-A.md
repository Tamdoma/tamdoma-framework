# Review A: batch-startup-permissions

- Base: `819b4bc6f29fd3080161a20baa854c0e7fc02811` (AKROGON_BASE)
- Reviewed head: `e2f8bfe942e8273711cc2d0d5c186ab1d9646cb5` (single commit, 3 files, clean worktree)
- Debate artifacts: none (`debate: no`; none expected)

## Verification evidence

- `git diff 819b4bc6..e2f8bfe9` — exactly three lines: `allowed-tools: [Read, Write]` → `[Read, Write, Bash]` at line 9 of `write-batch`, `arch-template-build-batch`, `design-compose-batch` SKILL.md. `git status` clean; nothing else on the branch.
- `grep -n allowed-tools` — all three at line 9 read `[Read, Write, Bash]`; `meta-batch-slot-1..5` unchanged at `[Read, Write, Bash]` line 7 (criterion 1).
- `!` startup lines intact: `write-batch:50`, `arch-template-build-batch:33`, `design-compose-batch:33` — unchanged, still run `inject-context.ts`.
- `bun run contracts:verify` — `contracts: ok`, pre-existing `test-audit-backlink-portfolio` warnings only (rerun).
- `bun run hooks:parity` — 17 pass, 0 fail (rerun).
- `bun run skills:scan` — `compliant=84 failures=0`; all three edited skills COMPLIANT (rerun). No new repo-wide rule added (criterion 2).
- AREA.md check: no AREA.md in the diff; vacuous.
- Harness evidence under `/tmp/batch-startup-permissions/evidence/` inspected (criterion 3):
  - `pre-change-direct.jsonl` — contains the verbatim `Shell command permission check failed for pattern "!`bun … inject-context.ts" write-batch …`": … requires approval` line; `task_started` count 0. The fork never started.
  - `post-change-direct.jsonl` — `task_started` present, prompt contains `<persisted-output>` with `## Handoff` and `## Principles`; `permission check failed` count 0.
  - `post-change-pooled.jsonl` — `task_started` present, prompt contains `# Write Batch (forked)`; denial count 0.
  - Init events record `claude_code_version: 2.1.276` and `cwd: /tmp/batch-startup-permissions/scratch` — isolated config and scratch consumer per D2/D3.

## Judgment against plan/design

- D1 — three frontmatter lines only; body prohibitions and `!` lines verbatim; `meta-batch-slot-*` untouched. Matches diff exactly.
- D2/D3 — scratch consumer + isolated `CLAUDE_CONFIG_DIR` used; evidence init lines confirm `cwd` scratch and no ambient `Bash` allow masking (pre-change run failed, proving isolation worked).
- D4 — evidence order pre → edit → post direct → post pooled, each a fresh `claude` invocation (distinct session_ids).
- D5 — pass signal is `task_started` with injected context, not worker completion; correctly scoped.
- D6 — report records version, verbatim pre-change denial, post-change direct and pooled evidence. All four present.
- Design exclusions respected: no test infrastructure, no `inject-context.ts` change, no pooled-slot change. Stale `_template`/`parallel.md` guidance is a declared open limitation, out of scope by the locked design — not a finding.
- Ponytail: smallest possible diff (three tokens), no new code, no new dependency, harness-verified on the real surface. Nothing to remove.

## Findings

### Fix

None.

### Nits

None.

## Verdict

`ready` — implementation matches the locked design exactly; all three done-criteria verified with rerun checks and inspected harness evidence.

## Merge rebase (slot A)

- Rebase target: `origin/main` `e16ec65c69eef9e1c3e19e0675f242ef97f2defd` (`content-quality-report-dir` merge).
- Prior reviewed head: `e2f8bfe942e8273711cc2d0d5c186ab1d9646cb5`.
- Resolved head: `682eb1846` — clean rebase, no conflicts (three-line frontmatter diff touched nothing upstream).
- Post-rebase checks (`AKROGON_BASE=e16ec65c6`): `hooks:parity` 17/0, `contracts:verify` ok (pre-existing `test-audit-backlink-portfolio` warns), `test` ok, `test_changed` ok, `hooks:selftest` 1498/0 across 101 files.
- Lesson recorded from B's nit: `learnings/LESSONS.md` + `learnings/history/2026-09-18-stale-authoring-guidance-regenerates-defect.md` (left for operator commit).
