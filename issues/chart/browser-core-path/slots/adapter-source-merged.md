# adapter-source, merged (A,B) 2026-10-01, main 1d690f22e

## Mechanism
- M1 (A,B). Stale personal copies at `~/.claude/skills/browser-core/` and `~/.codex/skills/browser-core/` are real directories, dated 2026-07-22, identical to each other and different from the repo. Their SKILL.md teaches the global path and the retired installer.
- M2 (A,B). The repo adapter has no discovery entry (`.claude/skills/browser-core`, `.agents/skills/browser-core` absent). So the only loadable `browser-core` skill is the stale one. The hook allows the name (`browser-policy.ts:108,680`) and blocks the command it teaches (`:603-624`). Classifier probe confirms (B).
- M3 (A,B). The block message names `connectors/browser-automation or browser_packs:` (`browser-policy.ts:5`, `browser-path-policy.ts:47`), not a command.
- M4 (A,B). Consumers already receive `.claude/browser-core` through the release (`release-branch.yml:30`, `run-factory-update.ts:210,270,852`). Stopsol has it (A).
- M5 (A,B). The global copy scans ordinary browser profiles (`~/.claude/skills/browser-core/scripts/cdp-core.mjs:246`), removed by L4 (`dedicated-profile/design.md:10`). Allowing it as-is breaks L4.
- M6 (A,B). Claude Code: "personal over project" for same-name skills (code.claude.com/docs/en/skills). Codex: repo skills in `.agents/skills`, duplicates both shown (learn.chatgpt.com/docs/build-skills). A repo entry named `browser-core` is shadowed until the personal copy is gone.

## Questions
Q1 (A,B): keep the checkout adapter (L1), recommended, vs reverse to one global source with its own updater.
Q2: discovery.
- (B) keep the name `browser-core`, add project entries in both harnesses that point to the checkout copy. Recommended by B.
- (A) a non-colliding name or the connector only, with the block message naming the exact command.
- Merged recommendation: keep the name (callers and the hook allowlist already use it), add entries for both harnesses, and the block message names the exact command (A,B). The A concern about collision is handled by Q3.
Q3 (A): who retires the stale personal copies. Operator deletes once, or the framework also warns when it finds them. B lists retirement as needed (G3) but not as a question.

## Fog
- G1 (B). A fresh-session discovery check in Claude Code and Codex before handoff, including symlink behavior.
- G2 (A). Whether any other machine has a global install.
- Indirection stays in its own fork (A,B).
