# Lanes notes, seat A (blind, written before reading lanes-B.md or lanes-C.md)

Evidence base: map-merged.md critical path (A,B,C), pool-parity log (A), package.json:174-179 and run-verify-stages.ts (A,B,C), read 2026-10-19. The counted core run started 2026-10-19 13:34 and is not yet read.

## Q1 meta-content-coverage

Pick: its own core member. It is one script, so moving it is a one-name move from the rest-b list into the core list. After capture-cost it is about 150 s, and less after the session. Leaving it in rest-b adds it to the slowest lane. Splitting by file adds script names for no gain once it is shorter than the remnant. Cost: one more parallel browser-heavy process during core, today's 420 s worst case if capture-cost has not landed yet. Pitfall: exact-once reachability (verify-aliases.test.ts:255-295) is kept by moving, not copying.

## Q2 rest-b remnant (about 235 s)

After Q1 the remnant is core's slowest member. Next are rest-a 189 s, playback-probe 105 s and cf-workers-deploy 104 s. The most any remnant change can save is about 46 s (235 → 189).

Pick: move the three heaviest members (e2e:emdash-kit 60 s, variant-parity 49 s, offer-tracking 37.5 s) out as direct core members. The remnant drops to about 88 s and the pole becomes rest-a. This follows the motion-probe precedent (merge-flow core-speed 2a): a named member moves, no list is hand-balanced. It stays only if the probe in Q4 shows no member slowed past the gain. Cost: three more browser processes during core. The alias-test rule that emdash-kit unit runs before e2e in one lane (verify-aliases.test.ts:524-545, B) needs either moving both together as one sequential core member or changing that rule. A moves the pair together.

Rejected: two duration-balanced lists, which drift as members are added, need a re-balance rule, and give the same 46 s at best. Keep as one list: leaves 46 s on the table.

## Q3 fast before core

Pick: keep it. A cheap red never pays for core, and verify-speed rejected overlap because selftest slows under browser load. Running fast beside core saves at most 77 s on green runs and costs a full core run on every cheap red. Off route unless a measured selftest-under-load run shows no slowdown.

## Q4 probes

Pick: one probe of the proposed core layout itself, run once on an idle host before handoff, compared member by member with the sequential baselines in the pool-parity log. This measures the real shape instead of proxies. Keep rule: a moved member stays only if core wall drops and no member's time grows past its timeout margin. Exit codes must all be 0. Cost: about 8-11 min of host time, no model cost.

Rejected: no probe (load inflation is real: rest-a went 235 s → 327 s inside parallel core, 2026-10-11, C).

## Q5 regrowth

Pick: record, never block. Stage and per-script Done times are already in every merge log. Add nothing new. verify-speed round 4 took "recorded time no ceiling" (2026-10-08). A ceiling turns host load into false reds.

## Q6 leaves

Pick, three leaves:
1. blepsis `session` (blepsis repo): dispatch extraction and session entry.
2. framework `capture-lanes`: storefront capture sharing plus the core layout from Q1-Q2. This touches only test files and package.json and lands first.
3. framework `session-transport`: the bc() transport and lifecycle, `blocked-by` the blepsis leaf.

Each framework leaf pays one full merge verify. Leaves 2 and 3 do not depend on each other. Leaf 2 records capture-sharing time in its targeted checks, so each gain is attributed.

## Questions the fork does not ask

- After this chart the pole is rest-a at 189 s. Is reshaping rest-a in scope, or a later chart? A says a later chart, which keeps this destination bounded.
