# Fork notes: bash-route, slot B

Blind notes, 2026-12-03, main 7277b65be1. My own position, not a review.

## Q1. What stops a `network-research` worker from reading another client's folder through any tool it holds?

### 1. Pick

Nothing stops it today, so #856 does not close on the landed read scope. One leaf closes it: the research worker loses its shell and keeps only its own scripts.

- P1. `pretool-bash-lease.ts` `main` gets the bound-worker test `pretool-read.ts` `main` already uses (`agentId`, `sessionId`, `runningDispatches(...)` not empty). For a bound worker whose dispatch skill is marked script-only, the command must be one call of `bun .claude/skills/<dispatch.skill>/scripts/<name>.ts <args>`. Anything else is refused naming the command. Default is deny, so a shape the matcher does not know costs a retry and never a leak.
- P2. `arch-discover-providers` is the first skill marked. Its worker text names only that shape: every command in `SKILL.md` steps 2 and 5 to 8 and in `subroutines/discovery` and `subroutines/finalize` is `bun .claude/skills/arch-discover-providers/scripts/{build-providers,build-pools,dilutor-fit,topic-facts,probe-source}.ts`, some with `\` line continuations.
- P3. The scripts stop taking outside inputs, or P1 leaks through its own allowed commands:
  - `scripts/path-args.ts` `resolveRepoPathArg` returns any absolute path unchanged. It refuses a path outside `repoRoot()` and `rootSpecDir()`. All four path-taking scripts already call it.
  - `scripts/topic-facts.ts` `runCapture` and `scripts/probe-source.ts` pass `--url` straight to `fetch`. They refuse a non-https URL.

Reason. A shell cannot be bounded by reading its command text, and this worker does not need a shell. It needs five scripts. Removing the shell removes the class for this skill: Read, Grep and Glob are scoped, Bash runs only framework code, framework code refuses outside paths, WebSearch and Write read nothing local. It follows 3a (deterministic, at the hook the framework owns, no model check) and 4a (hook test, red before the fix).

Cost.
- One marker per skill that the registry reads. I did not inspect how `skill-registry.ts` parses frontmatter. The plan picks the spelling.
- A small quote-aware matcher in the hook (see pitfall X2).
- Three script refusals in P3.
- The other 51 forked skills with Bash keep a full shell. See U1.

### 2. Rejected options

- O1. Close on the landed read scope. Bash `cat`, `ls`, `jq`, `find` on a sibling repo all pass today: `pretool-bash-lease.ts` `main` refuses only `select-mockup.ts` and `approve-checkpoint.ts` for forked callers. The report says the worker listed a sibling network's page records by group, which reads more like a shell than like Read. A refused Read also teaches the worker to try `cat` next. 4a counts client isolation as hard safety, so half a scope is not a close.
- O2. Path tokens checked against the allowed roots for every forked worker (my M3b form in the opening map; I withdraw it). It is default-allow over shell text. `cd ..`, variables, globs, `bun -e` and a written script all pass it. The lock already rejected this class twice: the `../` tripwire and the Bash write parser. It would also misfire on real commands.
- O3. Script-only Bash for every bound worker, no marker. Breaks at least 18 of the 52 forked skills with Bash: 11 run other binaries (`npm run build`, `npx astro check`, `node`, `curl`, `mkdir`, `git clone`), 7 use shell syntax around bun (`$(git rev-parse --show-toplevel)`, `cd ... &&`, pipes, a heredoc). Three more use `bun -e`.
- O4. Take Bash away from the skill and let the main session run the scripts. Step 2 of `SKILL.md` routes on script exit codes between search steps, and the probe runs once per citation candidate. This rewrites the skill into phases for the same result P1 gives.
- O5. OS sandbox in settings, `blockReadsOutsideWorkingDirectories`, a provenance rule in `build-pools.ts`, prose. All locked as rejected in unit-outputs Q3. No new fact reopens them. The bun `file:` result below makes the provenance rule weaker still.

### 3. Evidence

| # | Tier | Source | Date | Finding |
|---|---|---|---|---|
| E1 | better-than-training | `.claude/hooks/pretool/pretool-bash-lease.ts` `main` | 2026-12-03 | No path or scope check on Bash. Only the two selection writers are refused for forked callers. |
| E2 | better-than-training | `.claude/hooks/pretool/pretool-read.ts` `main`, `scopeAllows`; `infrastructure/running-dispatches.ts` `runningDispatches` | 2026-12-03 | The bound-worker test and the allowed roots exist and are importable. `runningDispatches` returns the dispatch with its `skill`. |
| E3 | better-than-training | `arch-discover-providers/SKILL.md` frontmatter and steps 2, 5 to 8; subroutines; `kit/quickref.md` | 2026-12-03 | `tools: Read, Write, Bash, WebSearch`. Every worker command is `bun` plus one of five skill scripts. No other binary. |
| E4 | better-than-training | `arch-discover-providers/scripts/path-args.ts` `resolveRepoPathArg` | 2026-12-03 | Refuses a relative leading `..`. Returns an absolute path unchanged, so `--observations /abs/sibling/pool-observations.json` is accepted. |
| E5 | better-than-training, measured | `bun -e` on this host, bun 1.4.5; `topic-facts.ts` `runCapture`; `probe-source.ts` | 2026-12-03 | `fetch("file://...")` returned 200 and the file body. Neither script checks the scheme. `--capture --url file:///...` would save a sibling file into `captures/`. |
| E6 | better-than-training, Haiku scan, low confidence on 13 rows | `SKILL.md`, `subroutines/`, `kit/` of the 52 forked skills with Bash in `tools:` | 2026-12-03 | 30 bun only, 7 bun with shell syntax, 11 other binaries, 4 no command found. I spot-checked only the `arch-discover-providers` row. |
| E7 | operator | `INTAKE.md`, #856 | 2026-12-03 | Seen once. Suspected cause names Bash. r2 with a prose ban still shared 2 of 65 topics. |
| E8 | better-than-training | unit-outputs.md Findings | 2026-11-23 | The operator's `additionalDirectories` lists `/home/ivan/Work`, so the permission layer refuses nothing between client repos. |

Not verified: which tool r1 used (no transcript on this host). Whether a bound worker's Write into `.claude/skills/<skill>/scripts/` is refused. `validate-orchestrator-work.ts` `validateWritePath` appears to fall through to allowed outside skill output paths, but I did not read it in full.

### 4. Pitfalls

- X1. The worker writes its own script into the skill's `scripts/` folder and runs it under P1. Removed by one hook test first: a bound worker's Write to `<root>/.claude/skills/<skill>/scripts/x.ts`. If it is allowed, the leaf refuses bound-worker writes under `<root>/.claude`. That is a second small rule, so the plan should confirm it is needed before adding it.
- X2. Real arguments carry shell-special characters: URLs with `?` and `&`, `--publisher "Name With Spaces"`, `\` line continuations. A naive operator ban refuses them. Removed by a matcher that accepts single-quoted text whole, refuses `$`, backtick, `;`, `|`, `&`, `<`, `>`, `(`, `)` outside single quotes, and treats backslash-newline as a space. Tests take their cases from the skill's own subroutine commands.
- X3. `agent-lookup-failed`: the read hook refuses when the dispatch lookup throws. Bash should do the same for a marked skill only after the lookup succeeds, or every subagent's Bash stops on a state read error. Removed by refusing on lookup failure only when `agentId` is set, matching the read hook, and proving the main session and unbound callers are unchanged.
- X4. A relative script path depends on the cwd. Under P1 the worker cannot `cd`, so the cwd stays the repo root. The test asserts a command with `cd` is refused.
- X5. P3's path refusal can break a caller that passes an absolute path under a test spec root. Removed by allowing `rootSpecDir()` as the read hook does, and keeping `provider-paths.test.ts` and `provider-paths-cwd.test.ts` green.
- X6. No client content in fixtures (5a). The sibling in tests is a temp folder with synthetic JSON.

Outside operations: none. Every proof is a local hook or script test with crafted stdin, as `hooks/tests/worker-read-scope.test.ts` does. Smallest proof, red on main: a bound `arch-discover-providers` worker's Bash `cat <sibling>/pool-observations.json` exits allow today and must refuse.

### 5. Questions the fork does not ask

- U1. The other 51 forked skills with Bash keep a full shell next to sibling client repos. Is that accepted and written into Off route, or does each bun-only skill get marked over time? I would mark none in this leaf.
- U2. 27 more forked skills carry Bash only on `allowed-tools:` and not on `tools:` (the batch slots, `dev-cf-workers-deploy`, `dev-lens-connector`). Which line decides what the worker holds?
- U3. The r1 handoff told the worker that earlier networks halted on `INSUFFICIENT_AUTHORITIES` and asked for enough citations. Who writes that handoff text, and should it name other networks at all? That pressure is the motive. P1 only removes the means.
- U4. Does the main session need the same refusal for these scripts' outside paths? P3 applies to every caller, which I think is right, but it changes main-session behaviour too.
