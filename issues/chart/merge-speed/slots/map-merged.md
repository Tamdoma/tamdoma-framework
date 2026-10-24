# Merged map: merge-speed

Sources: slots/map-A.md, map-B.md, map-C.md. Framework origin/main 7f3874862; merge logs 2026-10-19 15:55-22:58 UTC; A's idle-host timed run 2026-10-20 06:05 UTC.

## What sets the wall

- A merge attempt is the verify run plus about 4 s; setup (`bun install`) about 2-3 s; the gates and push about 2 s (B,C). Queue wait is separate: the last leaf waited 321 s before its attempt (B). With one leaf per verify, queue wait is queue length times the verify (C).
- Verify = fast (cheap 26 s, then hooks:selftest 32-77 s) then core (A,B,C). A red fast skips core (`run-verify-stages.ts`); 1 of 7 recent reds stopped in fast, and it was hooks:selftest red after cheap passed (C, rebut-C D3).
- Core's wall is rest-a's wall: merge logs rest-a 200-209 s vs core 200-209 s (B,C); idle host 192.2 vs 192.3 s (A). rest-b 145-154 / 132 s, rest-c 126-137 / 89 s; cf-workers 97-115 s, playback 99-100 s, meta 77-98 s (A,B,C).
- Per-script wall is already in every merge log as bun's `Done in` lines (B,C; A's intake claim corrected).
- rest-a is 80 sequential items; its 7 largest are about 136 s (A), led by audit-design-impeccable 33.5 s, factory-update 22-30 s, satellite-network 25 s, satellite-network-plan 19 s, index-urls-runner 13 s (A,B,C).
- Reds cost a full run and usually a second one: 7 of 22 current-shape merge verifies were red, about 32 min of turns that landed nothing (C); site-client-target's red and green ran on the identical tree (B), one 629 s attempt holding two verifies (C).
- One leaf per verify is the current policy: akrogon merge-stacks (2026-10-19) deleted member stacking, superseding verify-speed's batching destination (A,B). C withdrew its batching rank after reading that decision (rebut-C D4).

## Forks

### lanes: how rest work is laid out

- Bounded pool over one list at today's width, longest first (A; C as O2 "if a load probe shows the item set tolerates it"). Removes hand balancing permanently. Cost: a small runner replacing nested `bun run --sequential` inside `--parallel`; order-dependent pairs (emdash-kit unit then e2e, B) declared as one item.
- Move whole scripts between the existing three lists (B, after F3). Cheapest, list edit only. B's arithmetic: factory-update to rest-c gives about 175/151/161 s. Invites a fourth rebalance chart (A,C).
- Four lists: split rest-a into two and move test:variant-parity out of rest-b, core about 115-130 s (C O1). List edit only, one more concurrent lane.
- Split rest-a's heaviest items into direct core members (C O3, rejected by C and A: same drift, more concurrent browser items).
- Unbounded: every item in core's `--parallel` (rejected A: bun 1.4.3 has no width flag, 124 processes).

### stages: fast before core

- Keep (B; current lock, verify-speed Off route). Costs 58-103 s on every green merge.
- Move hooks:selftest into core, cheap stays the gate (A,C). Saves most of selftest's 32-77 s. Reopens the verify-speed note "selftest under browser load"; one probe measures it (C).
- Whole fast beside core (C O3, not recommended by anyone): loses the cheap gate.

### waits: real time inside tests

- index-urls-runner: five mocked retry cases sleep a real 1-3 s each, 13 s on rest-a; the test file already replaces `Bun.sleep` for one case (B). Removable without removing an assertion (B; A agrees).
- audit-design-impeccable's 20 s leak-observation window is part of its proof; keep (B). playback-probe's 68 s case and meta's 47 s spaced-checkout case matter only once rest-a is not the pole (C).

### next floor (after lanes)

- cf-workers-deploy 97-115 s runs 539 tests with no `--parallel`; deploy-core.test.ts is 11,569 lines (C). playback 99 s, meta 77-98 s. Separate leaves later (C); not this round.

### reds

- Fix demonstrated causes; no retries or relaxed checks (B,C). A pool keeps every-failure-shown: all items run after a red (A).

## Pitfalls

- Optimising a non-pole (capture-session's lesson): read `Done in` before choosing; keep a change only if merge verify is green and shorter (A,B,C).
- Former lane neighbours sharing scratch or order: invocation-set diff (every item once), red seen only under the change drops or fixes that item at source (A,B,C).
- Host-load noise: compare several real merges' `Done in` lines, not one run (C).
- Small duplicates (backlink-promotion-map twice, backlink-audit-spine in cheap and selftest): seconds only; suite-reshape kept the first under the every-check lock (B,C).

## Where slots differ

- Lanes: A and C prefer replacing the lists with a pool; B prefers moving scripts between lists and adding no scheduler.
- Stages: A and C move selftest into core; B keeps fast before core.

## After rebuttals

- One load basis: merge logs. Rest lists sum to about 487 s (205.5 + 151.3 + 130.9, declined-guide log), so any width-3 layout, lists or pool, has a floor near 162 s; A's 138 s came from an idle run with three red items and is withdrawn (B F1, C D1).
- The longest rest work is not 33.5 s: the emdash-kit unit then e2e pair is about 88.5 s of ordered work and test:variant-parity 54.3 s (B F1; package.json rest-c keeps the pair in order).
- At equal width a pool beats balanced lists only by scheduling slack; its gain is no hand balancing (C D1). The wall lever is width: width 4 puts rest near 122 s, and cf-workers-deploy (111-115 s) then sets core (C D1).
- Width 3 does not mean the same load: a different schedule changes which heavy items overlap (B F2).
- B holds lists over a pool: suite-reshape left rest-a as a possible next pole, so today's pole is unfinished balancing, not shown drift (B F3, suite-reshape/forks/lanes.md Taken).
- Selftest placement: B holds fast before core; one green probe does not show an unchanged flake rate, and the move must not ship together with a lane change (B F4). C holds the move: on the 22-run sample it saves 45-77 s on 15 greens and costs about 205 s on the one selftest red (C D3).
- Missing forks added: let a first red stop core members not yet started (C K4 O2; conflicts with every-failure-shown); move test:browser-owner (13.8 s of cheap's 26 s, a browser suite) out of cheap into core (C D5).
