# Rebuttal D: satellite-build-blockers

Slot D, 2026-11-18. Disagreements only. Line numbers refer to map-merged.md.

## Tags that cite lines my map did not write

- T1 Line 10 tags D on "audit halts `DILUTOR_LIVENESS_FAILED dead status-500 attempts 2`". My map ran only `probe-source.ts` against the loopback server (map-D F5: `http_status: 500`). I did not run the audit check. Drop D from that clause.
- T2 Line 16 tags D on the connector claim at `:223`. My map did not cite `:223`. It said the connector "never says a control op starts a hidden browser" (map-D M4), which is weaker than the truth. I checked today: `.claude/skills/_shared/subroutines/connectors/browser-automation.md:223` reads "blepsis does not auto-spawn Chrome on attach", which is false against `blepsis:scripts/cdp-core.mjs:496-527`. The merged line is correct and stronger than mine. Tag it B,C,E, or keep D as confirmed on 2026-11-18.
- T3 Line 8 tags D on "QA half is real". My map marked M3 as inspection only. I ran no QA draw. Keep D on the geo-scope ownership gap (`generate-sitemap.ts:590-592`), not on a reproduction.
- T4 Line 30 lists D as rejecting 1c. My map kept it as the fallback for D1 if the leaf design finds a consumer that needs the fresh draw (map-D D1 O3, last sentence). It is ranked second, not rejected.

## Misstatements

- none beyond the tags above.

## Picks I would challenge

- C1 Q3, C's addition "pre-pass URL dedup in `render-sites.ts`" does not belong in 3a. A probe-once cache across sites was put off route because it "changes per-site evidence ownership" (`issues/chart/dilutor-liveness/CHART.md:25`). It is a second mechanism (how often a URL is probed), not the request shape, so 7a makes it a separate item. Record it outside the intake.
- C2 Q3, C's addition `application/xml;q=0.9` adds nothing the `*/*;q=0.8` term does not already accept. Leave it out unless C has a server that needs it.
- C3 Q2, 2b and 2c. Auto-launch on any control op is a recorded blepsis design (`blepsis:issues/closed/hidden-tabs/headless-default/design.md:26`), and the merge itself counts 7 list-first callers that 2b would have to repoint in the same change. 2c adds an op and a cross-repo order for a trap that the framework text created (`browser-automation.md:223` plus the Typical flow). The `:223` finding makes 2a stronger: the framework doc states the opposite of blepsis behavior, so correcting it is a root fix, not a workaround.
- C4 Q1, 1b. The prefix is not the plan-time history for a site added by a later plan run, and `brief-6f.md:5` requires all-peers exclusion for fresh draws, so 1b needs two exclusion rules in one function plus a way to tell which history applies. B's objection that 1a makes the sitemap check compare a page with itself is correct and is the point: per 2a the check cannot prove anything a deployed page set does not already settle. The leaf must still name what catches a pool change after deploy (map-D D1 O3).

## What I would defend if A picked against me

- Q1: 1a. If A picks 1b, I would ask for the later-added-site case as a required proof case.
- Q2: 2a. If A picks 2b or 2c, I would ask that the framework doc fix (`:223`, Typical flow, `search-providers.md:16`) lands first with no blocked-by on blepsis, because it removes the halt alone.
- Q3: 3a without C's two additions.
