# Brief: verify-load correction check and replay-consumer-cost notes (slots B and C)

You are a consultant to chart door A (terminal t1xr). Two parts, two return files. Do part 1 first.

## Part 1. Focused check of one correction

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-suite-truth/forks/verify-load.md`, sections `## Charting proofs` (entry P-851-fix) and `## Taken` (bullet "Correction 2026-11-23 after the final-shape checks"). Name only defects in that correction, with evidence (at most 300 words), or `none`. Return: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-suite-truth/slots/verify-load-correction-check-<your slot letter>.md`.

## Part 2. Blind fork notes: replay-consumer-cost

A and the other consultant work this fork independently. Read no other slot's `replay-cost-*` file.

Permitted context: `INTAKE.md` section `## Source: operator 2026-11-23 /chart-issues`; `forks/signposts.md` sections `## Taken` and `## Needs`; `CHART.md` sections `## Destination`, `## Off route`, `## Open forks`; `forks/verify-load.md` `## Taken` (all under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-suite-truth/`). Live surface: the repo at HEAD, `issues/verify-runs.jsonl`, `issues/merge-attempts.jsonl`, kept merge logs (closed issues' `evidence.tar.zst`, `~/.akrogon/watch/framework/`).

Question: after verify-load's leaf, which tests in the merge verify still pay for a real replay consumer (`createReplayConsumer` in `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`: `git archive`, `tar`, `git init`, `bun install --frozen-lockfile`), and what is the smallest removal that ends their load reds? Start from `capture-review.test.ts` "satellite record keeps the prior fixture when the verifier exits nonzero" (19 kept red logs, 104 s median at merge, about 4 s alone on HEAD) and every other test that reaches a real install directly or through a spawned driver. Say whether the real install is the property under test or incidental, and what it could break to remove or share it.

Note format, per question: pick with reason and cost; each rejected option with reason; evidence with tier (`operator`, `practitioner`, `better-than-training`, `model-knowledge`), source and date; pitfalls with what removes each (a part of the option, a charting probe, a leaf done-criterion, or a named operator step); any question the fork does not ask. Removal before addition. No test as a fix beyond a done-criterion proof, no limit raise, no count proxy. At most 1500 words. Return: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-suite-truth/slots/replay-cost-<your slot letter>.md`.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

Do not edit any file except your two return files. No paid launches, live outside calls or full verify. Single focused test files are allowed.

## Report step

Write both return files, then run `hc send t1xr "done <your slot letter>: <part 2 return path>"`.
