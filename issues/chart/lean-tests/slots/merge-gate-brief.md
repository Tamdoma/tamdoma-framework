# Fork notes brief: lean-tests, fork merge-gate (slots B, C, D)

You are a consultant seat for the chart-issues door (A) on chart `lean-tests` in `/home/ivan/Work/infra/tamdoma/framework`. Fresh session. Work alone; do not read other slots' `merge-gate-*.md`. Edit no file except your return file. Under 900 words.

## Task

Blind notes on `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/forks/merge-gate.md` (`## Question`, `### Carries`, `## Findings`). The operator's intent (relayed by the watch, 2026-12-05): "would rather not run `framework:verify` at all, if possible ... If it is necessary, find how to run it only once per batch of merges **without changing akrogon at all**", plus a CPU cap. Full relay: `/home/ivan/.akrogon/watch/framework/verify-gate-relay.md`. The operator answers this fork (No autopilot on this chart); A brings a recommendation.

Facts to check rather than trust: the `## Findings` numbers come from a Haiku fact pass over `issues/verify-runs.jsonl`, `issues/timings.jsonl`, `issues/log.jsonl`, `issues/merge-attempts.jsonl` and akrogon source (`/home/ivan/Work/infra/akrogon/src/land.ts`, `next.ts`, `batch.ts`, `verify.ts`, `config.ts`, `scope.ts`, `systemd/*.slice`). Verify what your pick rests on. Open points: what `merge-attempts.jsonl` `members` means (does akrogon already stack several ready leaves into one candidate and verify once?); whether a framework-side wrapper in `merge_checks` can decide "full or affected only" by itself (for example from the candidate's diff against main) without akrogon changes, and what that loses; how `merge_covers` and `rerun` interact; the bare `bun run --parallel` default concurrency; `TAMDOMA_VERIFY_JOBS` in `.claude/hooks/scripts/run-verify-stages.ts`.

Locks: lean-tests `forks/*.md` `## Taken` (signposts 4a with the eleventh-message correction: a few fast headless end-to-end tests, deterministic tests only where objective; akrogon-review 2a, which this fork reopens at the operator's request; cut-rule 2026-12-05). Do not propose akrogon changes; you may name what an akrogon change would add, labelled out of scope. Research: practitioner sources from August to December 2026 on merge queues, batching, affected-test selection and nightly full runs (name who, why, date, finding).

## Note definition

For each of the three questions: (1) your pick with reason and cost; (2) each rejected option with reason; (3) evidence with tier, source and date; (4) pitfalls with what removes each; (5) any question the fork should ask and does not.

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/merge-gate-<your slot letter>.md`.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report step

After writing the return file, run: `hc send t4vv "done <your slot letter>: <absolute return path>"`.
