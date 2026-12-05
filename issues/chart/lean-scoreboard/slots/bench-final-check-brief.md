# Focused check: bench final shape (slots B and C), after operator round 1

Read /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-scoreboard/forks/bench.md (sections `## Question`, `## Taken`). The operator took 1a 2a 3a and added, verbatim: "how much is this gonna cost? I don't want to be blowing my Claude subscription on endless testing of this? Make the tests small but meaningful."

Proposed final shape. Corrections to the taken options are marked [Cn]. Check only: does each correction keep the bench meaningful (able to show a real before/after difference for the charts that use it), does any make it cost more than needed, and does any conflict with the signposts locks (forks/signposts.md `## Taken`: 3a proof levels, 4a deterministic-code rule) or the taken answers. Return disagreements with evidence, or "none".

Measured inputs (A, 2026-12-03): 65 existing run-check single-step captures: median 26k output tokens, 2.3M cache-read tokens, 4.3 minutes; p90 62k output. Models in them: claude-opus-5-5 and claude-sonnet-5-5. Captures ran on Claude Code 2.1.331/332; installed now 2.1.334. For scale, consultant seat B's whole framework-lean charting session used 200k output and 20M cache-read tokens (issues/chart/framework-lean/USAGE.md).

- [C1] Smallest real size per job: the page-brief job and the SEO-plan job each use one existing small run-check case (the cases already captured, e.g. `website-writing-brief` unique-pages, `ia-spine` seo-planning-buffalo); the parallel job writes 3 pages at once, the smallest batch that still runs side by side.
- [C2] Who runs the bench: the baseline runs once (3 jobs x 5 runs = 15 runs). Later, only a leaf whose 3a proof level is "text a model reads" or "plumbing" reruns the bench, only for the jobs its change touches, 5 runs after. Dead-code removals never run it (their proof is the reach check plus full verify).
- [C3] The baseline is the "before" side for every later chart while model, effort, Claude Code version and commit-independent setup are unchanged. When the setup changed, the leaf reruns the before side for its touched jobs only. Open to your challenge: pinning the Claude Code version for bench runs instead, to avoid paying twice.
- [C4] Session cap: the baseline record keeps a running tally of bench runs; at 60 runs for the whole session, the next bench run waits for the operator's OK. The number is the operator's to confirm.
- [C5] Each job runs on the model and effort the real walk uses for that step, never a cheaper stand-in, so the numbers mean something.
- [C6] The walk slice built later by lean-walk-control counts toward the cap.

Reading rule: read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

Read-only; no paid calls. Keep the return short.

Return: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-scoreboard/slots/bench-final-check-<your slot letter>.md
Then run: hc send t4vv "done <your slot letter>: <return path>"
