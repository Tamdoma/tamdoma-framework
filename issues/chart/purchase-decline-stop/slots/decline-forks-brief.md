# Brief: fork notes, purchase-decline-stop (decline-stop Q2, decline-report Q1 and Q2)

You are a consultant slot (your letter is in the prompt). You write blind notes, your own position, not a review of anyone else. Do not edit any file except your return file.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. Choose your own evidence beyond what is cited here.

## Context you may use

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/purchase-decline-stop/INTAKE.md (whole file).
- Opening map, merged from four blind maps: /home/ivan/Work/infra/tamdoma/framework/issues/chart/purchase-decline-stop/slots/map-merged.md (whole file).
- Live code: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts (functions `settleOutcome`, `runPurchase`: the `RUN_SCOPED_HALTS` set, the stale `failed` log branch, the catch block, the `NETWORK_INCOMPLETE` aggregate) and its tests under /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-domain-purchase/test/. Route docs: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md and per-site.md.
- Locks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/domain-lane/forks/purchase-command.md section `## Taken`, entries Q2, Q4 and C2.
- Session signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/purchase-decline-stop/forks/signposts.md section `## Taken` (1a, 3a, 4a, 5a, 7a apply).
- Do not read the fork files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/purchase-decline-stop/forks/ other than signposts.md, nor any other file under this chart's slots/ except map-merged.md.

## Settled, binding (operator answer)

Operator, 2026-11-14T08:38:23Z, door t3k, verbatim: "D1 yes any failure". D1 was: "when a fresh Cloudflare registration ends `failed` (#628: card declined, `billing_auth_failed`), the purchase run stops: the remaining sites are recorded `not_run` and get no further domain-check or POST; the rerun after you review continues them, and the declined site still waits for its failed log to be moved aside by hand, as today. A change to what blocks." Resolved: any fresh registration workflow `failed` stops the run, not only the code `billing_auth_failed`.

## Questions

decline-stop Q2. Does the stop survive a rerun?
- 2a Only the run that sees the fresh failure stops. The stale `failed` log stays site-scoped as today (lock Q4), so the rerun continues the other sites and each run sends at most one declined charge. Not a further change to what blocks.
- 2b A failed log holds every run of the network, targeted runs included, until superseded. A further change to what blocks (would need a new operator answer).

decline-report Q1. What do the halt texts carry after a failed registration?
- 1a Cloudflare's `error.code` next to the halt code in the fresh site message and in `site_halts` (for example `site-1: CF_REGISTRATION_REJECTED (billing_auth_failed)`); the stale-log halt reads code and message back from the log's last attempt and names the step (review the cause, move the log to `08-domain/superseded-<domain>-<utc>.json`, rerun); Cloudflare's code and message relayed verbatim, no bank advice the code cannot know.
- 1b Fresh message and `site_halts` only.

decline-report Q2. Does a non-2xx registration POST reply tagged billing count as the same stop signal?
- 2a No. It stays on the C2 pending path (`CF_REGISTRATION_PENDING`, log `registering`), named unproven in the leaf.
- 2b Yes, via `classifyCloudflareError`. No recorded reply shows this shape.

Also answer, as part of decline-stop Q2's notes: how the code tells a fresh failure from a stale `failed` log (both throw `CF_REGISTRATION_REJECTED` today), choosing the option with the fewest parts, and whether `action_required` belongs to the stop under D1's words.

## Return

For each question, five parts: your pick with its reason and cost; each rejected option with its reason; evidence with tier (operator, practitioner, better-than-training, model-knowledge), source and date; pitfalls with what removes each; any question you would ask that is not asked here. Keep it compact.

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/purchase-decline-stop/slots/decline-forks-<your letter>.md (for example decline-forks-B.md), then run `hc send t3k "done <your letter>: <return path>"`.
