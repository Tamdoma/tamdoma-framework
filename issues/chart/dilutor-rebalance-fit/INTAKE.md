# Intake: dilutor-rebalance-fit

## Scope

Destination: framework. rebalance-dilutors halts REBALANCE_NO_CANDIDATES when one over-cap dilutor URL is cited by unrelated pages on a site, because the replacement must fit every citing page; and check-review-edit rejects the requested link swaps with link_targets_changed (#543).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#543
- Operator: door pane t3k (herdr-app session infra), 2026-11-04T11:59Z

## Source: Tamdoma/tamdoma-framework#543

# rebalance-dilutors halts REBALANCE_NO_CANDIDATES when one over-cap dilutor URL is cited by unrelated pages on a site: the replacement must fit every citing page, so the intersection is empty however wide the fit

Source: Tamdoma/tamdoma-framework#543
URL: https://github.com/Tamdoma/tamdoma-framework/issues/543

Origin repo: MDConsultingNY/albert-yang-facial-plastic-surgery

Unverified intake.

## Observation

Network ayang-pbn-2026-q4 (10 sites, never deployed) is in content-verify. verify-network halted `DILUTOR_SITE_OVERLAP` (77 dilutor URLs on more than 3 sites). After #510 landed (release 9acb2a19904f5550a8ed85705dbccb38757db0a6), `rebalance-dilutors.ts ayang-pbn-2026-q4` ran past `PLAN_FIT_STALE` and halted `REBALANCE_NO_CANDIDATES` with 100+ pairs.

The runbook remedy was then run: recorded-network citation refresh (citations 233 -> 327), `finalize/dilutor-fit` re-judged all 284 pages (eligible links 905 -> 11,757, every page above its `count`), `finalize/topic-facts`. Rebalance still halted `REBALANCE_NO_CANDIDATES` on 13 (site, URL) pairs, each reporting `eligible_on_citing_pages=0`, for example:

- `site-10 replace https://pmc.ncbi.nlm.nih.gov/articles/PMC5553462/`: cited by `how-long-will-facelift-results-last` (35 eligible) and `what-does-a-lip-lift-do` (11 eligible). No URL is eligible on both.
- `site-7 replace https://www.fda.gov/consumers/consumer-updates/dermal-filler-dos-and-donts-wrinkles-lips-and-more`: cited by `initial-consultation` (66), `is-a-lip-lift-permanent` (11), `what-happens-after-a-lip-lift` (11). Intersection empty.
- The other 11 pairs on site-8, site-9 and site-10: eyelid-surgery URLs cited by both eyelid pages and generic credential question pages (board certification, training years, hospital privileges).

In several of these pairs the replaced URL is not eligible on its own citing pages under the new fit (`self-eligible false`), so the original plan already placed it across unrelated topics.

## Location

`.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts` (the `eligible` intersection over `citingSlugs`, around lines 94-116), `dilutor-opener.ts` `SwapCandidateIdea` / `selectSwapCandidates`, `subroutines/units/dilutor-choice.md` ("Choose the one `candidate_urls` entry that fits as the replacement link in every source page"). `predeploy-dilutor-swap.ts` uses the same intersection.

## Reproduction

1. A never-deployed network where one over-cap dilutor URL sits on two or more pages of one non-keeper site, and those pages have disjoint eligibility sets in `dilutor-eligibility.json` (e.g. a facelift page and a lip-lift page).
2. Run `bun .claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts <network_id>`.
3. Halts `REBALANCE_NO_CANDIDATES ... eligible_on_citing_pages=0`. Widening citations and re-running dilutor-fit does not change it, as the runbook's widen-fit remedy assumes.

Frequency: every run on this network, 13 of 77 over-cap URLs.

## Expected behavior

An over-cap URL with eligible replacements on each citing page individually can be rebalanced. Not provided: whether that should be one idea per (site, page, URL) or per (site, URL) with per-page choices.

## Urgency

Blocks content-verify and the walk to network-human-gate and deploy. The runbook's widen-fit remedy cannot clear it.

Workaround used: for each of the 13 pairs, the operator picked a replacement per citing page (38 pages). Each pick was eligible on that page in `dilutor-eligibility.json`, not already used on the site, and held under 3 carriers network-wide. The operator then:

- edited `04-content/dilutors.json` and the page briefs (`briefs/<slug>.json`, `briefs/repairs/<slug>.json`),
- reran `rebalance-dilutors.ts`, which then opened the cycle for the remaining over-cap URLs,
- re-entered `--at content-review`, where write-review-copy rewrote each swapped link sentence, re-judged anchors and assembled to `ASSEMBLY_OK`,
- ran `finalize-network.ts` and then content-verify.

`check-review-edit.ts check satellite` exits 1 with `link_targets_changed` on every swapped page. Those findings are the requested swap, which that check has no way to accept.

## Suspected cause

Supported hypothesis (agent): the remedy models a replacement as one URL per (site, replace_url), and `dilutor-choice` picks one candidate for all source pages. rebalance-dilutors builds `eligible` as the intersection of every citing page's eligibility set. The main condition is the per-site granularity. The contributing condition is a network plan that placed one dilutor URL on topically unrelated pages of the same site. Then the intersection is empty regardless of pool size. `dilutor-fit` judges per page, so widening fit grows each set but not their intersection.

Files read: rebalance-dilutors.ts, dilutor-opener.ts (selector types and comments), predeploy-dilutor-swap.ts header and the citing-page loop, subroutines/units/dilutor-choice.md, subroutines/targeted/repair-links.md, runbook.md `rebalance_dilutors` and `predeploy_dilutor_swap`. These are installed consumer copies of the framework release above.

Not inspected: `selectSwapCandidates` matching internals beyond its comments, how finalize applies a choice to the pages, and the network-plan allocation that placed one URL on unrelated pages.

Related reports: Tamdoma/tamdoma-framework#510 and #524 (fit too narrow on pre-#462 networks, now fixed; this halt appears after that fix with wide fit), #523 (predeploy swap no candidates from unwidenable fit; same intersection code path, different trigger). Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-11-01 (limit 20), "rebalance-dilutors" (limit 10), "REBALANCE_NO_CANDIDATES" (limit 10), "dilutor_refresh citing pages" (limit 10).

## Source: operator door pane t3k 2026-11-04T11:59Z

I just pulled the latest issues. We're gonna do autopilot mode with auto signposts. Use slot b (codex) and slot c (claude code fable 5.1 high reasoning) consultants. This is the new herdr-app that I'm going to be updating. Please look at the herdr-app issue, and also Read ~/.config/herdr-app/AGENTS.md. We'll be moving to this architecture soon, but not right now.

Operator answers in the same pane, 2026-11-04: pane mode "Chart door (Recommended)"; handed work "All 19 seeds" (framework issues/seeds #506-#550).

## Agent findings

none yet
