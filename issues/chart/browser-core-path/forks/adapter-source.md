# Browser adapter source

## Question
Q1: Does the framework keep the in-repo adapter as the only browser path (lock L1) and fix how agents find it, or reverse L1 and approve one global browser-core install?

### Carries
- Lock L1 (issues/closed/browser-core-runtime/in-repo-adapter/design.md:6-7,22): operator 4a, in-repo adapter, "Foreclosed: global copy with capability verification", no copies to ~/.claude/skills or ~/.codex/skills.
- Lock L4 (issues/closed/browser-core-runtime/dedicated-profile/design.md:9-10): dedicated profile only, personal-profile scanning deleted.
- Lock L3 (issues/closed/browser-core-runtime/policy-segments/design.md:10): personal profile only on explicit request.
- Split: operator 2026-10-01 "1a, 2a", one chart per seed.

## Findings
Round 1: slots/adapter-source-A.md, slots/adapter-source-B.md, slots/adapter-source-merged.md (M1-M6), slots/adapter-source-rebuttal-B.md.
- better-than-training · repo code and live install, read 2026-10-01 · stale personal copies (2026-07-22) are the only loadable `browser-core` skill, the hook allows the name and blocks the command it teaches, and the block message names no command · Q1 becomes keep L1 plus fix discovery.
- better-than-training · https://code.claude.com/docs/en/skills, read 2026-10-01 · "personal over project" for same-name skills · a repo entry is shadowed in Claude Code until the personal copy is deleted, which adds Q3.
- better-than-training · https://learn.chatgpt.com/docs/build-skills, read 2026-10-01 · Codex repo skills live in `.agents/skills`, and same-name skills both show · Codex needs its own entry and cleanup.
- Rebuttal (B): Q3 must name the cleanup owner and proof separately from any recurring warning.

## Taken
Operator 2026-10-01, Q1 (verbatim): "1 - The thing is I want to make browser core, which by the way we have to rename, so you have to give me a better name, and we can do it here in this chart. I want to make it universally accessible because I will be rebuilding it as its own standalone repo, which I will open source. I want to build the best possible browser for agents. That's why I don't want it to be a part of the framework itself. And we can always do the simlinks in all folders so that all of the agents like Pi, Claude, and Codex use the same source."
- Reverses lock L1 (issues/closed/browser-core-runtime/in-repo-adapter/design.md:6-7,22). The browser tool leaves the framework and becomes a standalone open-source repo, renamed, and is linked into each agent's skills folder (Pi, Claude, Codex) from one source.
- Q2 and Q3 of round 1 are superseded. Discovery and cleanup move to the new forks.
