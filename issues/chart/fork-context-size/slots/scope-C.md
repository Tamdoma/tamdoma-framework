# Scope: slot C

2026-10-04, HEAD 89714d0ae. Independent view. I did not read scope-A.md or the other peer's answer.

## Q18 Codex and Pi

### Evidence

- F1 The framework repo has no delivery path for Codex or Pi. No `AGENTS.md`. No mention of `codex`, `AGENTS.md` or `.pi/` in `.claude/workflow/` or in the updater skill `admin-factory-update`. Delivery is built from `context: fork`, the `!` line, the Skill tool and Claude Code hooks (pretool, posttool, SubagentStop). All are Claude Code features (map M2, M3, M5, M16).
- F2 The only Codex mentions in the repo are about browser-core, not framework skills: `.gitignore:39` (`~/.claude/skills/ + ~/.codex/skills/`), `.claude/browser-core/README.md:9` ("loaded by Claude Code and Codex on discovery"), `browser-policy.ts:98` (`claude|codex mcp add`), `.claude/docs/llm-context.md:119` (`codex.md` issue files).
- F3 `~/.codex/skills`, `~/.pi/agent/skills` and `~/.agents/skills` hold issue and platform skills (chart-issues, plan-issue, implement-issue, merge-issue, blepsis, herdr, cloudflare). None holds a framework skill (no dev-build-astro, write-content and so on).
- F4 Pi is used on this repo as a development agent. `.pi-command-logs/` has 381 command logs from Sep 11 to 14 2026. 15 mention inject-context, all while editing or testing it. Pi session folders exist for the framework repo and its `issues-worktrees-*`, plus blepsis, lens, portal, issue-lifecycle and Himne. None is a consumer website repo.
- F5 Codex is used the same way. `~/.codex/config.toml` lists the framework, issue-lifecycle and lens as projects. 44 Codex sessions mention `inject-context.ts`. They sit in the framework repo, where the file is source code.
- F6 Codex sessions started in consumer website repos: 3 files (All American Carpet Cleaning twice, D&R once). The two All American sessions are `$imagegen` avatar requests. All three have zero matches for `inject-context`, `context: fork`, `dev-build-astro`, `orchestrator.md` or `SubagentStop`, and no `.claude/skills/` path in the skill list Codex loaded.
- F7 Consumers: one `AGENTS.md` exists (`Net Reach Consulting/Dnd Energy/AGENTS.md`) and it is 0 bytes. No consumer repo has a `.codex` or `.pi` directory.

### Answer

No. Nothing runs framework skills under Codex or Pi today. Both are used to develop the framework and to do one-off tasks, not to run its workflow.

#122's failure does not exist there. The failure is "the `!` output is over the host ceiling, so the fork starts without context". Codex and Pi do not run the `!` line and do not fork a skill, so there is no worker to starve. A framework skill opened there would get the SKILL.md body with the raw `!` line and no context at all. That is a different and larger gap: no delivery, no hooks, no gates.

### Options

- O1 Claude Code only. Record the exclusion in one place (the skill shape contract, next to the page-line rule). No adapter.
- O2 Add Codex and Pi adapters in this chart. Each needs its own dispatch, context delivery, completion signal and gate enforcement. That is a port of the hook layer, not a fix for #122.
- O3 Say nothing. M16 stays an open note.

Recommend O1. Paging is a fix for a Claude Code ceiling. An adapter here would be built for a user who does not exist (F3 to F7) and would have no way to be tested by a real run. O3 leaves the next reader to redo this search.

## Q19 Claude Code behaviours and versions

### Evidence

Observed consumer hosts: 2.1.263 to 2.1.289 (map G3). Probes p9, p10, p11 ran on 2.1.289.

| # | Behaviour paging relies on | First version in changelog | Other proof |
|---|----------------------------|----------------------------|-------------|
| B1 | `context: fork` in a skill | 2.1.0 | used by every framework skill today |
| B2 | `!` line runs before the skill body is sent | no "added" entry. `disableSkillShellExecution` arrives in 2.1.91, so it existed by then | docs, skills page |
| B3 | Output over the ceiling is saved to a file with a 2,000-char preview, per command, default 30,000 | no entry for the ceiling. `bashOutputMaxChars` (4,000 to 128,000) added in 2.1.261 | docs, tools reference. This is the #122 failure itself |
| B4 | Several `!` lines each get their own ceiling and arrive in file order | no entry | p9 only: ten lines, 232,440 chars, in order, 2.1.289 |
| B5 | A `!` line that exits non-zero cancels the Skill call, no fork starts | no entry | p10, p11 only, 2.1.289. Docs describe it |
| B6 | PostToolUseFailure fires on that cancel, with the stderr line in `error` | no "added" entry. `duration_ms` added to it in 2.1.119, so it existed by then | p10, p11: fired after 39 and 48 ms |
| B7 | Forked skills run in background by default | 2.1.218 | p10 background, p11 foreground, same result |
| B8 | Auto mode: `!` commands follow default-mode permission rules | 2.1.271 | not probed with ten page lines |

- F8 `bashOutputMaxChars` is not needed. The taken delivery uses 28,000-char pages under the default 30,000. So 2.1.261 is not a floor for paging.
- F9 The framework already declares a minimum host version: `HOST_VERSION_FLOOR = '2.1.280'` (`.claude/hooks/infrastructure/effort-guard.ts:10`).
- F10 It is checked in one place, after the fact. `effort-evidence.ts:207-208` reads the host version of each assistant message in the worker transcript and returns `host-version-below-floor` if any is under the floor. `effort-guard.ts:149` uses the same constant. `effort-guard.test.ts:55` pins the value.
- F11 `hooks/scripts/effort-preflight.ts` prints `installed_version` and `floor`, always exits 0, and nothing else in the repo calls it. It reports. It does not block.
- F12 The floor is above every version in the table. So every changelog-dated behaviour is already covered by the existing floor. The lowest observed consumer host (2.1.263) is below the floor, which the effort guard already reports for those runs.
- F13 B4 and B5 have no changelog entry. They are proven on 2.1.289 only. A version number cannot promise them, because no version is recorded as adding them and none is promised to keep them.

### Options

- O4 No new version rule. Keep the one existing floor (2.1.280). Let the two checks already taken in the delivery fork prove the behaviour: the commit test proves the pages are built right, the live delivered-prompt check proves the host delivered them. Record in the contract that paging is proven on 2.1.289 and needs nothing newer than the floor.
- O5 Add a second floor for paging, for example 2.1.289. Two floors, two homes, and the number rests on one probe date, not on a changelog entry.
- O6 Raise the shared floor to 2.1.289. One home, but it fails the effort guard for hosts 2.1.280 to 2.1.288 with no evidence that paging breaks there.
- O7 Add a blocking version check at dispatch. New gate, new failure path, and it still cannot detect B4 or B5 changing in a later version.

Recommend O4. A version check answers "is the host new enough". The risk here is "does the host still behave this way", in old and new versions alike. Only the live check answers that, and it is already taken. One floor stays in one file.

## Pitfalls

- P1 Settings can break paging on any version. `disableSkillShellExecution` (2.1.91) stops every `!` line. A `bashOutputMaxChars` set under 28,000 in user or managed settings (minimum 4,000) cuts every page. Neither is a version problem. The live check must catch both, and its failure message should name these two settings.
- P2 A raised `bashOutputMaxChars` is harmless but must not be used by the pager. Page size stays a constant, or a consumer with a different setting gets different pages than the commit test measured.
- P3 Skills synced from claude.ai do not run `!` lines (2.1.228). The framework installs skills as project files, so this does not apply. It would if skills were ever shipped that way.
- P4 B8 is unproven for the framework's real permission mode. Ten `bun ... inject-context.ts` lines must each pass the permission rules. p9 ran with the Skill tool allowed in print mode. Run the live check once in the mode consumers use.
- P5 The floor constant lives in the effort guard and its failure reason is `host-version-below-floor` inside effort evidence. If O4 is taken, do not move or rename it in this chart. That is a refactor with no behaviour change.
- P6 F12: consumers on 2.1.263 to 2.1.279 are already below the floor. Paging does not change that, but a chart note that says "supported from 2.1.280" would be the first place it is written down for consumers.

## Missing forks

- M1 Where the exclusion and the "proven on" version are recorded. I suggest one sentence each in `skill-shape-contract.md`, beside the page-line rule. If the operator wants a consumer-facing place too, that is a separate decision.
- M2 What the live check reports when delivery fails for a host reason (P1, B4, B5), as opposed to a size reason. The overflow fork fixed the size messages only.

## Locks

None new. No code change follows from O1 and O4 beyond two contract sentences.
