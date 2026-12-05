# Brief: step-bench

## What

A bench in `.claude/scoreboard/` that runs three fixed jobs headless through `akrogon run-check` on a pinned Claude Code binary and records one tally row per trial: (a) a page brief as one write-content step, (b) the SEO plan on the `seo-planning-national` case, (c) a parallel job writing 3 pages, one per agent, from a committed prep input. It reuses the existing capture launcher (`.claude/workflow/scripts/lib/session-trace.ts` `launchSkillSession`) and the capture scripts `capture-seo-planning.ts` and `capture-website.ts`, given two flags (a recording directory outside the committed fixtures, and a per-session spending limit passed to `launchSkillSession`'s `maxBudgetUsd`) (C 11), and the stop-census reader. The leaf records the session baseline: one proof trial of (c), then 5 runs of each job.

It consumes from stop-census the transcript reader (minutes, tokens, recorded cost, stops by class), and from block-ledger-codes the standard `[tamdoma][BLOCK][<code>]` prefix on every refusal message, since bench stops are counted from transcripts: each trial's ledger sits in a temporary consumer that is deleted when the capture ends (B L12).

## Why

Signposts 1a: every later chart that changes what a model reads, or how dispatch loads context or splits batches, reports minutes with fan-out and tokens against a fair before. Identical runs swing widely, so jobs, inputs and setup must stay fixed.

## Done-criteria

1. Every bench session runs the pinned binary on the default logged-in account: each trial's transcript `version` equals the pinned version, and the bench wrapper appended its marker to a file whose path the bench passes in an environment variable, one line per launched session (B L13, C 10).
2. One command runs k trials of a named job, each through `akrogon run-check` with a per-session spending limit, one after another because trials share this machine and this account and their minutes are measured, and appends one tally row per trial to a committed results file: job, model, effort, Claude Code version, commit, minutes (first to last timestamp across main and subagent files), output, cache-read and cache-creation tokens, recorded cost (summed over every top-level session and resume), stops by class; session total shown against 70.
3. A trial that would make the session total exceed 100 is refused before it launches, naming the count (operator's limit, A's reading of "a bit more", forks/bench.md).
4. Job (c) starts from a committed prep input holding pre-dispatch inputs only (manifest, batch assignments of 1 page each, unit specs, business inputs, brief, `state.md` and the 3 batch handoffs; no `.hook-state.json` or agent ledger) (C 12); in a trial all three agents run at once (each agent's first assistant row is earlier than every other agent's last), with fan-out (summed agent time over wall time) recorded; the run fails loudly when they do not.
5. No bench run writes a committed fixture or recording outside `.claude/scoreboard/`, and the worktree stays clean between trials of one run (C 11).
6. The baseline is committed from fresh trials on the pinned version (no recording shows its minutes and tokens: the existing captures ran 2.1.331/2.1.332): the proof trial of (c) first, then for each job the trials bench 2a sets, with per job and measure the median and full range, and the stated limits: (c) measures dispatch, context load and side-by-side time, not prep-side splitting or context growth inside one agent; this machine only.
