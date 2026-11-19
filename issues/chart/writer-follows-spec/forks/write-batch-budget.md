# Write-batch size after #721

## Question

Q1. How does prep size write-batch batches once writers write every spec section: unit count only, a probe, or section and word caps, and in text or in a script?

### Carries

Lock: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/seed-decision-721.md` (risk section in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/INTAKE.md`). Signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/signposts.md` (3a deterministic parts in scripts, set-level calls recorded).

## Findings

Opening map merged in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/map-merged.md` section K4, with each slot's evidence in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/map-{A,B,C,D}.md`.

Rebuttals: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/map-rebuttal-B.md`, `-C.md`, `-D.md`. Buffalo agent answers: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/buffalo-answers-1.md` (questions `buffalo-questions-1.md`).

- Buffalo Q1: the caps were the Buffalo session's own guess, chosen in advance, not an operator call. No truncated or short late unit was seen in batches of 66-98 sections. Prep 5 now asks for 5 units or fewer, also with no failure seen.
- `batch-lane.ts fit` checks prompt size only (C). `check-writing-pages.ts` already fails missing and blank sections on every written page, and targeted repair rewrites them.
- `units_per_agent_per_round` is already a config value in `write-content/SKILL.md` (`unit_execution.batching`).

## Taken

A's pick under full autopilot, 2026-11-19 (operator values: removing over adding; core rule: name what already catches the failure).

Off route. No measured failure exists, and any cap would be a guessed number. If a worker cuts late units short, `check-writing-pages.ts` fails their missing or blank sections and targeted repair rewrites them, so the failure is caught and repaired by machinery that exists. A consumer that wants smaller batches sets `units_per_agent_per_round`, as Buffalo prep 5 does.

Rejected: a packing leaf with 100 sections and 10,000 summed words (C, B, D; the numbers were a guess, and with no word cap summed ceilings no longer estimate output, D X9); a probe (moot once the run exists).
Standing dissent: B, C and D all prefer a packing leaf.

### Correction 2026-11-19 (A's, after the final-shape check; Final-shape checks: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/final-check-B.md`, `-C.md`, `-D.md` (brief `final-check-brief-<X>.md`).)

The catch claim is narrowed (D D7). A worker that writes no file for a unit makes `check-writing-pages.ts` fail the whole manifest with `file not found`, so the run stops loud and the batch is rerun; an empty section is caught and repaired; a thin section is a quality call the reviewing seat and the write-review-copy lane read. None of the three is silent, so the pick stands. Buffalo's #722 U9 ("longer pages may need fewer units per worker, which is unverified") is the same open question, and the consumer's `units_per_agent_per_round` setting answers it per site.
