# Merged notes: bash-route

Sources: bash-route-A.md, -B.md, -C.md, written blind, 2026-12-03, main 7277b65be1. Slot tags show who holds each line.

## Agreed

- #856 does not close on the landed read scope. Bash is a free read route today: `pretool-bash-lease.ts` `main` refuses only the two selection writers (A,B,C).
- A lexical path check over free shell never completes and is locked out (unit-outputs.md Q3: `../` tripwire, Bash write parser; 79465165dc deleted a 2,571-line Bash classifier) (A,B,C). B withdraws its map M3b form.
- Settings sandbox, `blockReadsOutsideWorkingDirectories`, build-pools provenance and prose stay rejected (A,B,C).
- The bound-worker test and `scopeAllows` move from `pretool-read.ts` to one shared module both hooks import (A,C; B reuses the same test).
- The scope is the consumer repo. Other networks of the same client stay readable, named in the close (A,B,C).

## Options

- O1 (A,B) Per-skill command allowlist for a bound worker, enforced in the Bash hook, default deny for a skill that opts in. `arch-discover-providers` opts in first and alone; the other fork skills keep a full shell (Off route).
  - A's form: the skill declares its command prefixes in frontmatter; one simple command (no `;`, `&&`, `|`, `&`, `$`, backtick, `<`, `>` outside single quotes); every file operand passes `scopeAllows`; URL operands only `http:`/`https:`.
  - B's form: a script-only marker; only `bun .claude/skills/<skill>/scripts/<name>.ts <args>`; the scripts themselves refuse outside paths (`path-args.ts` `resolveRepoPathArg` returns absolute paths unchanged today) and non-https URLs (`topic-facts.ts` `runCapture`, `probe-source.ts`).
  - Cost: one refusal path, a quote-aware split, a declaration that must cover every command the skill's text runs. Leaves 78 fork skills with a full shell.
- O2 (C) A `bwrap` mount namespace around every bound worker's Bash, through `PreToolUse` `updatedInput`, masking the client-repo container and session store, re-binding the allowed roots; Linux only, fail closed elsewhere.
  - Reason (C): zero shell parsing; covers every fork skill at once (3a "once for every skill").
  - Cost: depends on Claude Code applying `updatedInput.command` with `permissions.deny` still matching, proven by a nested `claude -p` and a headed blepsis run in `bwrap`; mask rules guess where client repos sit (two levels under home, or the repo's parent); blepsis's package must be re-bound; every bound worker on a non-Linux host is refused (settings.json carries `C:/Users/ijura/...` allow rules, so a Windows host exists).
- O3 (none) Close on the landed read scope. Rejected by all.
- O4 (B) Take Bash from the skill; the main session runs the scripts. Rejected (B): rewrites the skill's routing on exit codes for the same result.
- O5 (B) Script-only Bash for every bound worker, no opt-in. Rejected (B): breaks at least 18 of 52 fork skills with Bash.

## Evidence

- E1 (A,B,C) `pretool-bash-lease.ts` `main`; `pretool-read.ts` `main`, `scopeAllows`; `running-dispatches.ts` returns `SkillDispatch` with `skill`.
- E2 (A,C) `arch-discover-providers` runs five scripts and blepsis `launch --headed`, `list_tabs`, `navigate <target> <url>`, `stop`, `quit` (`subroutines/discovery/search-providers.md`). B listed the scripts only.
- E3 (B, measured) bun 1.4.5 `fetch("file://...")` returns the file. `topic-facts.ts --capture --url file:///...` would save a sibling file into `captures/`.
- E4 (B) `path-args.ts` `resolveRepoPathArg` returns any absolute path unchanged, so `build-pools.ts --observations /sibling/.../pool-observations.json` freezes a sibling's pools.
- E5 (C) Forked workers receive and call the deferred `Monitor` tool, which runs a shell `command`; no matcher covers it (`.claude/hooks/tests/fixtures/effort-from-transcript/buffalo-taskstop.jsonl`). 0 of 91 fork skills declare `Monitor`.
- E6 (A) `validate-orchestrator-work.ts` `validateWritePath`: a path that is not orchestrator-owned, business or a skill output falls through; `.claude/skills/...` appears not covered, so a bound worker may Write a script under the skill's `scripts/` (B X1 unverified, A read the function head only).
- E7 (C) host has `bwrap`; `--tmpfs <parent> --bind <repo>` hid a sibling; headless chromium ran inside it.
- E8 (C) `pretool-agent.ts` already reads declared tools (`getSkillDeclaredTools`, union of `tools:` and `allowed-tools:`). C: `allowed-tools` grants only and cannot deny what settings allow; enforcement must be the hook.

## Pitfalls and what removes each

- P1 (A,B) a sanctioned script reads a sibling path argument: refused at the operand (A) or inside `path-args.ts` (B); red test on `build-pools.ts --observations <sibling>`.
- P2 (A,B) `file:` URLs through `probe-source.ts`, `topic-facts.ts` or `blepsis navigate`: refused; red tests.
- P3 (A,B) chaining and expansion: one simple command, `$` and backtick refused outside single quotes; backslash-newline reads as a space (B X2) so the skill's own multi-line commands pass.
- P4 (A,B) the allowlist misses a command the skill's text runs: done-criterion that every command in the skill's SKILL.md and subroutines passes.
- P5 (C) `Monitor` bypasses any Bash-only guard: the matcher becomes `Bash|Monitor` and the same rule applies to its `command`.
- P6 (B) the worker writes its own script under `scripts/` or overwrites one, then runs it: a red test first; if allowed, bound-worker Write/Edit under `<root>/.claude/` is refused.
- P7 (B) dispatch lookup failure: refuse only when `agentId` is set, as the read hook does; main session and unbound callers unchanged.
- P8 (C) several unbound running fork dispatches: which skill's declaration applies. A: the command must pass every candidate's declaration; a skill with bare Bash passes all.
- P9 (C) O2 only: Linux-only, mask heuristics, blepsis rebinds, `updatedInput` versus `permissions.deny` ordering.

## Open questions

- U1 (B) The other fork skills with Bash keep a full shell. Off route, or marked over time?
- U2 (A) Where the declaration lives: a framework-only frontmatter key (no outside setting) or `allowed-tools` entries `Bash(<prefix>:*)` (Claude Code reads that field too, so a proof of its reading).
- U3 (B) The r1 handoff's citation pressure is the motive. Who writes that text?
- U4 (B) Should the scripts refuse outside paths for the main session too?
- U5 (C) Narrow the scope from the repo to the network folder?

## Where slots differ

- Mechanism: A,B per-skill allowlist; C kernel namespace for all bound workers.
- Operand rule location: A in the hook (main session unchanged); B in the scripts (also changes the main session).
- Coverage: C counts a one-skill fix against 3a; A,B count 3a as met by a shared mechanism adopted per skill and 1a as limiting the leaf to what #856 names.
