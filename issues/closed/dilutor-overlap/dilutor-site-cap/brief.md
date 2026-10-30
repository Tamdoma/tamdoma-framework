# Brief: dilutor-site-cap

## What

One shared dilutor admission rule in `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts`, and a fresh plan's dilutor draw that obeys it:

- An exported constant `DILUTOR_MAX_SITES_PER_URL = 3`. No config field.
- A projected tally: for each dilutor URL, the set of site ids that carry it in saved `04-content/dilutors.json` files, plus every site holding it among `candidate_urls` of a pending `dilutor_refresh` idea in an open update cycle, plus admissions made earlier in the same run. A site may always reuse a URL it already carries. A site may newly take a URL only while the URL's projected site count is below 3.
- A keeper function: given a URL's carriers, the deployed site set and config order, it returns the carriers that keep the URL (deployed carriers first, then config order, the first 3).
- A deployed-set helper moved out of `predeploy-dilutor-swap.ts` `main` into the satellite-network workspace lib: a site is deployed when the ledger has a completed `09-deploy` entry for it or `currentSnapshot` returns a snapshot. `predeploy-dilutor-swap.ts` calls the helper and behaves as before.
- `network-plan.ts`: a fresh plan seeds the tally from every unaffected peer's saved `dilutors.json` and adds affected sites in config order. `allocateEligibleDilutors` keeps today's `hashOrder(eligible, '', seed)` order and skips only URLs the site may not newly take. An update run seeds the tally from every site's preserved file, affected sites included, before any appended draw. Appended-page draws (`allocateDilutors`) exclude URLs the site may not newly take. An appended page with a recorded cadence fit (`state.fitBySlug`) keeps that fit verbatim, and its URLs join the tally before later draws, because cadence validated it when the proposal was recorded (A,B,C). A configured site with no saved `dilutors.json` carries nothing, while an unreadable file halts through the existing loader (A,C). A short page refuses `INSUFFICIENT_AUTHORITIES` with the existing fields plus the at-cap URLs it skipped.

## Why

#502: a 10-site network shipped 5 dilutor URLs on all 10 sites and about 10 more on 7 or 8, because each page draws from its own eligible set with no knowledge of sibling sites. A shared outbound set across sibling sites is a network footprint. The leaves `dilutor-rebalance` and `dilutor-cadence-admission` consume this leaf's rule, keeper function and deployed-set helper.

## Done-criteria

1. A fresh plan whose judged eligible sets would put one URL on more than 3 sites draws that URL on at most 3 sites, every page still receives its seeded count from its own eligible set, and one site still repeats a URL across its own pages.
2. When no URL reaches 3 sites, a fresh plan's `dilutors.json` entries are identical to the entries today's code draws for the same inputs.
3. Drawing over the judged eligible sets in `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/files/seo/satellite-network/fixture-network-2026-q1/00-network/dilutor-eligibility.json` at 2 dilutors per page fills every page with no URL on more than 3 sites. A pool where one page's eligible URLs all sit on 3 other sites refuses `INSUFFICIENT_AUTHORITIES` naming the site, page, need, candidates and the at-cap URLs, and writes no `dilutors.json`.
4. A fresh plan of one affected site does not draw a URL already carried by 3 unaffected peers. An update run's appended page drawn by the plan does not newly take a URL that 3 sites' preserved files carry, when one of those 3 is an affected site. A page with a recorded fit keeps that fit verbatim, and a later drawn page counts its URLs (A,B,C).
5. A URL listed among the pending `dilutor_refresh` candidates of 3 sites in an open cycle counts as taken by those 3 sites, so a fourth site cannot newly take it.
6. The keeper function returns deployed carriers first, then config order, capped at 3, for carriers that mix deployed and never-deployed sites.
7. `predeploy-dilutor-swap.ts` still splits never-deployed and deployed sites as before for a site with a completed `09-deploy` entry, a site with a snapshot only, and a site with neither.
