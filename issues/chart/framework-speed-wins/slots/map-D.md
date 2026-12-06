# D: measured speed wins

## Where the time goes

Week ending 2026-12-06 08:30 UTC. In `issues/log.jsonl`, group by slug, pair consecutive transitions where the first `to` equals the second `from`, and count intervals entirely inside the window. These are elapsed **leaf-hours**, not CPU or hours a person waits. Parallel leaves overlap. The five largest active phases:

| ID | Phase | Completed visits | Leaf-hours |
|---|---|---:|---:|
| F1 | Implement | 70 | 128.2 |
| F2 | Merge | 92 | 35.9 |
| F3 | Check repair | 107 | 29.4 |
| F4 | Check fix | 69 | 27.8 |
| F5 | Check review | 140 | 15.8 |

Merge is not all compute. `timings.jsonl`: 151 completed merge checks named `verify`, 22.8 check-hours. `merge-attempts.jsonl`: 24 red attempts consumed 16.1 elapsed hours, but **one** took 11h49; do not forecast that as recurring test runtime.

Client comparison: from `~/.claude/projects/*Work-personal-*/*/subagents/*.forked-skill.marker.json`, group by skill and take first-to-last user/assistant timestamp of the matching transcript. In the same week, technical SEO was 289 minutes across 11 forks, Workers deploy 75 across 13. One pre-speedup PageSpeed fork accounts for 254 of the 289 minutes. The six-at-once lab pass and overlapping field pass already landed under `issues/closed/pagespeed-concurrency/pagespeed-lab-pool`. Don't sell those four hours twice.

## Candidates

**D1. Retry the readiness check, not the public deployment (small).** On a matching authoritative record but insufficient working public resolvers, let the existing confirmed go-live invocation wait a bounded time and rerun **only** the read-only readiness check. Change the call beside `assertReadyCustomDomain` in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`. Leave `libraries/domain-readiness.ts`'s success predicate intact. No retry for wrong authoritative DNS, invalid certificate, bad HTTP response or other causes.

Evidence: Dec 3 fork `agent-a06d221fda99efa49`: the agent reran all of go-live at 20:39:23, 21:00:57 and 21:11:26. The first two ended in `CUSTOM_DOMAIN_DNS_FAILED` after 81s each. It also spent 28m32s in two manually authored waiting loops, the second asking for **40** straight Google answers. The product requires two working nonlocal resolvers, not a Google streak. **Estimate: 1–3 minutes/week** at this week's one incident, from replacing most of those two unsuccessful 81s pipeline runs. Zero in a week without one. Earlier success during the 28 minutes is possible but unproven and not budgeted. No new model or paid call. Fewer repeated public operations. A permanent failure must return the original DNS halt with fresh evidence, not wait indefinitely. Replay early success, persistent DNS failure and wrong authority with the existing injected dependencies in `test/deploy-core.test.ts`; count mutation calls as well as verdicts.

**D2. Give the technical SEO reviewer facts it currently computes by hand (small).** Extend `.claude/skills/test-audit-technical-seo/scripts/ingest-spider-findings.ts` to emit a compact factual summary alongside its existing findings. Start with category counts, counts by response status, and PageSpeed metric/band counts **from the existing ranked rows**. The triage subroutine reads that summary, then raw findings by ID for exceptions. No new severity rules, thresholds, or automated remediation judgments. This is the narrow, data-only part of #955's *deferred*, not delivered, P5.

Two actual analysis forks, `agent-a4337de16731ae977` and `agent-af869180ee7c5f2f4`, took 436s and 263s with 39 and 32 shell calls. In the second, 22:25:15–22:26:29 went from hand-built category summaries through PageSpeed aggregation to source inspection. The first also corrected counts after drafting. **Estimate: 1–2 minutes/week** at two audits, removing 30–60s of counting per audit, not the whole analysis interval. Fewer calls and tokens. Keep raw rows, ranker and model review. Compare the summary to raw counts on both saved crawls and run a paired analysis with a rare defect present. Drop the change if it obscures the defect or doesn't save time.

## Fork

O1: Put effort into the existing L leaves first; my recommendation. O2: Take D1 if reducing repeated public mutations matters as well as speed. O3: Take D2 only if technical SEO audit volume justifies it. Neither W change explains an additional active framework leaf.

## For the akrogon door

When reporting slow merges, separate inactive elapsed time from actual verify subprocess time; compare attempt `1698f34a` with its `check_start/check_end` rows before attributing 11h49 to tests.

## Rejected

- Faster TypeScript: in **49/49** retained green `check-cheap-*.log` files linked by this week's timings, `test:stop-census` was the slowest parallel member (median 39.03s). Faster types wouldn't shorten those checks. Its nested consumer cheap proof is already owned by `shared-workflow-trim-area`.
- Repairing named reruns: the 91ms failed rerun in `satellite-content-test-audit/implementation/check-verify-1796499031145-2612058.log` ran **zero tests** on a suite-level setup failure. Already owned: #1015, `verify-area-collapse/design.md`. Prioritize it, don't chart it again.
- Largest batch first: simulated actual fork durations with the observed slot cap, same immutable handoffs, ordered by bytes instead of start time. Gains ranged from **−0.9 to +2.5 min/round**. The conspicuous 51-minute gap in `ext-mb-r8` was a blocked effort hook (#822), not scheduling.
- Fewer PageSpeed samples or skipping URL measurements from an origin result changes evidence. More capture parallelism also looks smaller than presumed: nine saved 134-route review manifests contain only 13.55 total minutes of timed core + evidence work across 2,412 measurements, before later review-by-template reductions. That excludes navigation and cannot support an hours/week claim.
