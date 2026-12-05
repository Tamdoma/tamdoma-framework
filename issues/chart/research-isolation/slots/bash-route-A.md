# Fork notes: bash-route, slot A

Main 7277b65be1, read 2026-12-03.

## Pick

A per-skill Bash allowlist that the Bash hook enforces for a bound worker, declared in the skill's own frontmatter, read by the same declared-tools path `pretool-agent.ts` already enforces for `Agent`. `arch-discover-providers` is the first and only skill to declare one.

- Shape: a fork skill that declares Bash command prefixes instead of bare `Bash` has its bound worker's Bash refused unless the command is one simple command (no `;`, `&&`, `||`, `|`, `&`, backtick, `$(`, `<`, `>`, newline outside quotes), starts with a declared prefix after the script path is normalized, and every operand that names a file (absolute, `~`, `..`, or any relative path) passes the landed `scopeAllows` check, with URL operands limited to `http:` and `https:`. A skill that keeps bare `Bash` is unchanged.
- `arch-discover-providers` declares `bun .claude/skills/arch-discover-providers/scripts/` and the blepsis subcommands `search-providers.md` runs (`launch`, `list_tabs`, `navigate`, `stop`, `quit`, plus whatever read it uses). Every command its SKILL.md and subroutines tell the worker to run passes.
- `scopeAllows` and its helpers move from `pretool-read.ts` to a shared module both hooks import (one scope, no copy).
- Reason: with Read, Grep and Glob scoped and Bash limited to the skill's own scripts with in-scope operands, the worker holds no tool that reads a sibling folder. WebSearch is remote. It removes the free choice at the step the framework owns (3a) and reuses the declared-tools enforcement that already exists, so the mechanism is shared by every skill and adopted by a declaration (3a "once for every skill").
- Cost: one new refusal path in `pretool-bash-lease.ts`, a shell-word split, and a declaration that must list every command the skill's text runs. A future command added to the skill's prose without its prefix is refused loud on first use.

## Rejected

- Close #856 on the landed read scope (M3a). The transcript that would show Read was the route is not on this host, so the close has no evidence, and Bash stays a free route (1a: half-landed keeps a leaf; 3a).
- Path-token check on every bound worker's free Bash (M3b, B's form). Free shell reads through `cd ..`, variables, globs, `find /`, `bun -e`, and any script. A lexical check never completes; unit-outputs.md Q3 rejected the `../` tripwire for the same reason.
- Bash sandbox, `blockReadsOutsideWorkingDirectories`, provenance in build-pools, prose. Rejected in unit-outputs.md Q3 and still true (shipped settings, `additionalDirectories` covers /home/ivan/Work, copied entries carry live URLs, r2 still shared 2 of 65).
- Allowlist hardcoded in the hook for one skill name (C's form as written). Same effect, but a skill name in hook code is a second home for the skill's contract; the declaration keeps it in the skill.

## Evidence

- better-than-training · `.claude/hooks/pretool/pretool-bash-lease.ts` main · refuses only `select-mockup`/`approve-checkpoint` for forks; no scope.
- better-than-training · `.claude/hooks/pretool/pretool-read.ts` `scopeAllows`, `scopeRefusedTarget`, `main` · bound = `agentId` and `sessionId` with `runningDispatches(...) > 0`; scope is repo root, spec root, lexical `.claude`/`node_modules`, own session folders.
- better-than-training · `.claude/hooks/infrastructure/running-dispatches.ts` · returns `SkillDispatch[]` carrying `skill`, so the Bash hook can find the declaring skill.
- better-than-training · `.claude/hooks/infrastructure/skill-registry.ts` `getSkillDeclaredTools` (union of `tools:` and `allowed-tools:`), consumed by `pretool-agent.ts` to refuse `Agent` when undeclared (hooks/AREA.md).
- better-than-training · `arch-discover-providers/SKILL.md` frontmatter `tools`/`allowed-tools: Read, Write, Bash, WebSearch`; commands in subroutines: `bun .claude/skills/arch-discover-providers/scripts/{build-pools,build-providers,topic-facts,dilutor-fit,probe-source}.ts` and `blepsis launch --headed`, `list_tabs`, `navigate <target> <url>`, `stop`, `quit` (`discovery/search-providers.md`).
- better-than-training · `probe-source.ts` usage `--url <https-url>`.

## Pitfalls

- P1 a sanctioned script reads a sibling path given as an argument (`build-pools.ts --observations /sibling/.../pool-observations.json` freezes the sibling's pools). Removed by the operand scope check, with a red test on exactly this command.
- P2 `blepsis navigate <t> file:///home/...` reads a local file through the browser. Removed by the URL-scheme rule, with a red test.
- P3 chaining (`bun …/build-pools.ts --check; cat ../x`). Removed by the one-simple-command rule, with a red test.
- P4 the declaration misses a command the skill's text runs, so a real run halts. Removed by a done-criterion: every command line the skill's SKILL.md and subroutines tell the worker to run passes the hook.
- P5 Claude Code reads `allowed-tools`. If the declaration lives there, Claude Code's own reading of `Bash(<prefix>:*)` becomes part of the contract and needs a nested-run proof. Open: put the prefixes in `allowed-tools` (one field, Claude Code syntax, proof needed) or in a framework-only key (no outside setting, no proof).
- P6 an unbound caller with several running fork dispatches. Follow `pretool-agent.ts`'s existing rule for which dispatch applies; open for the plan.
- P7 other networks of the same client stay readable (the scope is the consumer repo). Named in the close comment and Off route.

## Questions the fork does not ask

- Q-a Which field holds the declaration (P5)?
- Q-b Do the other 90 fork skills adopt a declaration now? A: no, no report names them (1a); recorded in Off route.
