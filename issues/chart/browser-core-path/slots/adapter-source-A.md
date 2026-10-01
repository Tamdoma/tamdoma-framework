# adapter-source, slot A (2026-10-01, main 1d690f22e)

## Live mechanism
- M1. Stopsol already ships the sanctioned adapter: `/home/ivan/Work/personal/Stopsol/.claude/browser-core/scripts/browser-core.mjs` exists (HEAD ec6fdf455, 2026-09-30). The release carries 46 files under `.claude/browser-core/`. The agent did not lack the adapter.
- M2. Stale personal copies exist at `~/.claude/skills/browser-core/` and `~/.codex/skills/browser-core/`. Both `browser-core.mjs` are dated 2026-07-22 and differ from the repo copy. They predate repo commits e8a5925c7 (launch), acf6fb15b (dedicated profile) and 940e37600. Their SKILL.md says "parallel installed copies at ~/.claude/skills/browser-core/" (29 operations, repo says 33).
- M3. The repo adapter is not a registered skill: no `.claude/skills/browser-core/` in the repo or the release. So the only skill named `browser-core` an agent can load is the stale personal one. The hook allows loading it by name (`.claude/hooks/infrastructure/browser-policy.ts:108,680`), then blocks the command it teaches (`:603-624`).
- M4. The block message names `connectors/browser-automation or browser_packs:` (`browser-policy.ts:5,127`), not a runnable command. The runnable form lives only in the connector (`.claude/skills/_shared/subroutines/connectors/browser-automation.md:93-101`).

## Questions

### 1. Keep the in-repo adapter as the only path (L1), or switch to the global install as the seed asks?
- 1a (recommended): keep L1. The repo adapter ships with every release, so it matches the framework version. M2 shows the global copy is two months stale and lacks the dedicated-profile change that L4 requires.
- 1b: reverse L1. The policy allows the global path only. Needs one canonical global source, an installer and an updater, all deleted in e054e3017, and a way to keep `~/.codex` and `~/.claude` copies in sync.
- Pitfalls: 1b brings back version drift between consumers and the framework and silently skips L4. The seed's "Operator's requirement" line was written in a consumer session and contradicts operator answer 4a.
- Research: better-than-training. In-repo code and locks above. Claude Code docs (https://code.claude.com/docs/en/skills, read 2026-10-01): "Enterprise over personal, and personal over project." A same-name project skill loses to the personal one. This is why M3 cannot be fixed by just adding a repo skill.

### 2. How do agents stop finding the stale global copy? (only if 1a)
- 2a (recommended): the block message names the exact allowed command, plus a repo-registered skill under a name that cannot collide with the personal copy (for example the connector itself). The operator deletes `~/.claude/skills/browser-core` and `~/.codex/skills/browser-core` once.
- 2b: also make the framework detect the personal copies (session start or hook) and warn with the delete command, so other machines are covered.
- 2c: block the `browser-core` skill name in the Skill tool. Cheapest, but it also blocks the name if a repo skill is ever registered under it.
- Pitfalls: a repo skill named `browser-core` is shadowed by the personal one in Claude Code (docs above). Codex shows both duplicates (https://learn.chatgpt.com/docs/build-skills, read 2026-10-01: "both can appear in skill selectors"), and Codex repo skills live in `.agents/skills`, not `.claude/skills`. Deleting home-directory files is an operator action on this PC.
- Research: better-than-training, the same two docs plus `browser-policy.ts:5,108,680`.

## Fog
- F1. Whether any other machine or person uses a global install. Unknown, operator knowledge.
