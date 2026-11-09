# Brief: swap-candidate-reshare

## What

Every dilutor opener run (`predeploy-dilutor-swap.ts` and `rebalance-dilutors.ts`, through the shared opener path in `dilutor-opener.ts`) selects candidates over its new `dilutor_refresh` ideas plus every pending refresh idea, on never-deployed sites with open entries, that holds no currently valid choice after withdrawal subtraction, network-wide. The projected tally is rebuilt from saved carriers plus fixed and unaffected pending reservations, leaving out only the ideas being re-shared. The existing two passes run over that batch: one guaranteed candidate per idea, then leftover capacity round-robin. Changed candidate arrays are replaced and new ideas appended together under the locked ledger. A run that changes no list, adds no idea and needs no drain writes nothing.

## Why

Tamdoma/tamdoma-framework#573: each swap reserved the whole remaining eligible pool for its idea, and later swaps excluded every reserved URL, so a second withdrawal on site-10 halted `PREDEPLOY_NO_CANDIDATES` with 24 eligible URLs. A withdrawn off-topic citation could not be replaced. Fairness held within one run but not across runs.

## Done-criteria

1. For either opener, appending a second same-site refresh group when a joint assignment exists leaves every participating pending group with a nonempty candidate list, same-site lists disjoint and no new carrier admission taking a URL above the three-site cap. Existing saved carriers remain unchanged. This includes sequential predeploy withdrawals. (A,B)
2. When an earlier unchosen idea can use URLs A and B and holds both, and a later idea on the same site can use only A, the later run moves the earlier idea to B and gives the later idea A.
3. A pending idea with a valid choice (positive or null) keeps its candidate list, order and choice file bytes across a later run; when its list alone blocks a new idea, the run halts naming that pending idea and records no new idea and no partial reassignment.
4. The re-share reaches pending ideas on other sites: an unchosen idea on another site that holds a URL's last free cap slot in its extended list gives it up when a later idea needs it, and keeps its own guaranteed candidate.
5. Rerunning an opener with no new idea, withdrawal taint or changed list leaves the ledger bytes and every choice file unchanged and opens no empty cycle.
6. Rebalance keeps its keeper and non-keeper membership and its `REBALANCE_SAME_CANDIDATES` refusal of a repeated rejected list; deployed and closed entries and completed outcomes are never rewritten.
