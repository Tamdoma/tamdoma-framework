# Brief: recorded-fit-pages

## What

Dilutor fit and every fit consumer bind one page selection. Before a network is planned it is the draw preview, as today. Once the ledger records a completed `network-plan` run it is the recorded `03-ia/sitemap.json` pages of every configured site, with each page's dilutor count from the existing digest formula over the recorded sitemap seed. `dilutor-fit.ts` (`--preview`, `--freeze`, `--check`), `topic-facts.ts`, `dilutor-opener.ts` `loadSwapContext`, the `network-plan.ts` fresh-plan fit gate and the `build-pools.ts` fit evidence verdict all use it.

## Why

`boundFitInput` always redraws pages from the pools under today's draw rules, while the swap and rebalance openers check fit against the recorded sitemaps. On a network planned before #462 the redraw fails (`QA_TOPIC_POOL_TOO_SMALL`) or produces different QA pages (`STALE pages`), so the runbook's "widen fit" step cannot run and both dilutor remedies dead-end (#523, #524, and #510's rebalance case).

## Done-criteria

1. On a recorded network whose frozen QA pools are below today's need and whose local_qa sites share QA slugs, `dilutor-fit.ts --preview` writes a fit input listing exactly the recorded sitemap pages of every configured site in config order, each with the digest count for its recorded seed; `--freeze` then `--check` prints `OK`; no pool, sitemap or config byte changes.
2. The eligibility frozen in criterion 1 passes `loadSwapContext`'s fit assertion: `predeploy-dilutor-swap.ts` and `rebalance-dilutors.ts` on that network get past `PLAN_FIT_STALE`.
3. A ledger with a completed `network-plan` entry where one configured site's sitemap is missing or fails to load halts naming that site and file, for fit and for the openers; a ledger with no completed `network-plan` entry previews the draw as today, and a failed replan entry after a completed one leaves the network recorded.
4. `topic-facts.ts --preview` on the network of criterion 1 binds the same recorded pages instead of failing on the redraw.
5. A fresh plan still refuses a fit bound to other pages (`PLAN_FIT_STALE`), and `checkDrift` results for recorded networks are unchanged.
