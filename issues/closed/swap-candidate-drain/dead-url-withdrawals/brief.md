# Brief: dead-url-withdrawals

## What

A satellite network records the dilutor URLs it withdrew as dead in one ledger list. `predeploy-dilutor-swap` is the only writer, and it appends its `failed_url` as its first ledger write, before choosing candidates. Both swap openers subtract that list once, where they build page eligibility, so grouping and candidate selection never offer a withdrawn URL. On every opener run, open swap ideas whose candidates hold a withdrawn URL are rewritten without it, which invalidates their old choices. Never-deployed pages that still link a withdrawn URL are covered by a repair idea when predeploy runs for that URL. The callers' redundant post-selection tally loops are removed.

## Why

On network apollo-house-nyc-2026-q4, rebalance offered a URL that a predeploy swap was removing as dead in 6 ideas, and one site took it. On site-10, a rebalance swap chose an endocrine.org page an earlier predeploy swap had removed for a 503. The link went full circle, four pages took the dead link, and two could not assemble (Tamdoma/tamdoma-framework#551). Withdrawals have no record, so draining a dead link lowers its count and the eligibility list offers it again.

## Done-criteria

1. After `predeploy-dilutor-swap <network> <url>` on any site, no later predeploy or rebalance run, on any site or cycle, offers that URL as a candidate. The withdrawal is recorded once, even when that run halts for exhausted candidates or opens no idea, and a rerun of predeploy for an already withdrawn URL is not refused as unbound.
2. Two citing pages whose only shared eligible URL is withdrawn are grouped separately, each on its own remaining candidates, instead of halting exhausted.
3. A healthy URL replaced by rebalance for over-cap reasons stays a candidate wherever the site cap allows.
4. On a network whose open pending ideas already list a withdrawn URL, the next opener run rewrites them without it, even when it opens no new idea, without duplicating ideas, and their old choice files are no longer accepted. An idea drained to no candidate is replanned on the remaining eligibility, or the run halts with the caller's existing exhaustion code naming the withdrawn URLs it lost. After `predeploy-dilutor-swap` runs for a withdrawn URL, every never-deployed page whose body links it is covered by a repair idea.
5. Rerunning an opener with no new withdrawal or taint changes no idea, and the eligibility file, its hash and `dilutors.json` are untouched by the openers.
