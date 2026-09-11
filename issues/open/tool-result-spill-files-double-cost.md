# Seeded Issue

## Observed Behavior

Documented Bash behavior (code.claude.com/docs/en/tools-reference, "Output limits"): a valid result is "inline up to roughly 30,000 characters by default; past that, the path of a file saved to the session directory and truncated past 64 MiB, plus a short preview from the start, and Claude reads or searches the file when it needs the rest." Claude Code 2.1.263 writes that file to `~/.claude/projects/<slug>/<session>/tool-results/<id>.txt`. Agents in this run read the whole file back every time, so the 30k inline cap never limited anything: the full output entered context through Read, plus the 2 KB preview. The earlier statement in this seed that bytes were counted twice was wrong; the cost is that the cap is bypassed, not doubled.

Numbers for the day, one session: 45 spill files, 36.5 MB total. The single largest is 34.3 MB, produced by the first `content-writing-prep` worker with one Bash call that `wc`'d and `cat`'d the IA, wireframe notes, the architecture manifest, the operator directive and the whole `.spec/shared/business/` tree in one command. The remaining files are 72k to 141k each: the libraries sidecar (five copies), `architecture.md` (three copies, 72k each), the reference IA under `.spec/user/reference/` (127k), and 15-spec `cat`s (95k).

Every worker follows the same pattern: one big `cat` with `echo =====` separators between files, then a Read of the spill file. The `Read` entries at the top of `learnings/analytics/summary.md` "Largest tool results" are all spill files.

Nothing in the skills or hooks discourages multi-file `cat`, and nothing caps a single tool result.

## Expected Behavior

A worker reads a file once, at its real size, and never through the spill path.

## Where It Happened

Consumer project D & R Maintenance, every worker phase of the day. Worst in `content-writing-prep` and `content-writing-execution`.

## Reproduction Context

Any Bash `cat a b c` whose output exceeds the inline limit. Check `tool-results/` in the session folder afterwards.

## Urgency

High. It is a multiplier on `execution-worker-context-load.md` and `libraries-injection-sidecar-size.md`.

## Grounding Anchors

- `~/.claude/projects/<slug>/<session>/tool-results/` — spill directory
- `issues/open/2026-09-08/learnings/analytics/big-results.tsv` — every result over 8 KB, per worker, with the tool and target
- `issues/open/2026-09-08/claude-code-async-agent-model.md` — related Claude Code version notes
