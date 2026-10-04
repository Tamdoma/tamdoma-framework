# Slot A: scope (Q18, Q19)

2026-10-04, framework HEAD 89714d0ae, Claude Code 2.1.289. Changelog: `~/.claude/cache/changelog.md` (local copy, top entry 2.1.289).

## Q18 Harness scope

Evidence:
- E1 No framework code targets Codex or Pi. `grep -i codex` under `.claude` (non-test) finds only `llm-context.md:119`, which names `codex.md` as an akrogon implementation-peer artifact, not a skill runtime. No adapter, no AGENTS.md generator, nothing in admin-factory-update.
- E2 Consumers: under `~/Work`, the only consumer-like AGENTS.md is `Dnd Energy/AGENTS.md`, and it is empty. The `.pi` and `.codex` folders belong to herdr, pi itself and a migration archive, not framework consumers.
- E3 The failure mechanism (`!` output, per-command 30K ceiling, persisted output) is Claude Code only (map M2, M16).

Options:
- 18a Claude Code only. Record the exclusion in the chart and in the skill-shape contract: framework skills deliver context only under Claude Code. Recommended. Nothing runs them elsewhere today.
- 18b Build Codex and Pi adapters now. No consumer, no failure to fix, no way to test acceptance.

## Q19 Minimum Claude Code version

Behaviours the paged design relies on:

| Behaviour | First version | Source |
|-----------|---------------|--------|
| `context: fork` skills | 2.1.2 era | changelog :6912 |
| Large output persisted, not truncated | 2.1.2 | :6903 |
| Per-command inline ceiling (10 pages of 29K arrive whole) | unknown | not in changelog. Proven only on 2.1.289 (C p9) |
| Non-zero `!` exit cancels the whole Skill call, no fork starts | unknown | not in changelog. Proven only on 2.1.289 (C p10, p11) |
| PostToolUseFailure fires on that cancel | unknown | proven only on 2.1.289 |
| `!` lines under auto mode follow default-mode permission rules | 2.1.271 | :1494. Changes how the 10 page commands are approved |
| `bashOutputMaxChars` | 2.1.261 | :1852. Not needed by the paged design |
| `disableSkillShellExecution` setting | 2.1.91 | :5487. If a consumer sets it, no `!` line runs and every fork starts empty |

The framework declares and checks no Claude Code version anywhere (`grep` of `.claude`, `package.json`, `settings.json`).

Options:
- 19a Minimum = the version the acceptance run proves (2.1.289 today). Record it in one place. Check it at admission: the injector or handoff validation compares the running Claude Code version and fails loudly below it. Recommended. Three behaviours have no changelog entry, so only a tested version is safe.
- 19b Record the minimum in docs only. Consumers on older versions fail silently, which is the #122 failure again.
- 19c No minimum. Same risk as 19b.

Open for 19a: how the check reads the version. Hook inputs carry no version field that I found. `claude --version` from a SessionStart hook works but costs one process per session.

## Pitfalls

- R1 `disableSkillShellExecution: true` in any settings layer turns every injection off. The check should catch it too, or the static gate should assert it is unset in framework settings.
- R2 Pinning to 2.1.289 blocks consumers on older versions until they update. Consumers seen: 2.1.263-2.1.289.
- R3 A later Claude Code release can change the ceiling or the cancel behaviour without a changelog line (server flag, map M4). Only the live check in fork "checks and acceptance" catches that.

## Missing forks

- N1 Where the version check runs (SessionStart hook, injector, handoff validation).
