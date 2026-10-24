# Map A (written before reading map-B and map-C)

## Time budget (measured, kept logs)

- Three green merge runs: 1258.7 s (audit-ledger-seed 0c89655e), 532.9 s (update-cycle-seed 038d71d9), 375.5 s (network-variety-review 0a119fb5). Cheap stage 26-30 s, core stage 345-496 s.
- The 1258.7 s run spent ~872 s outside both stage timers. That run queued in akrogon's one-at-a-time full-suite line (framework `full: [verify]`, removed 22bd7438b; akrogon feature removed 20455420). The operator's "20 minutes" is mostly that wait plus host load; the suite itself is 6-9 minutes.
- Core critical path: `framework:verify:rest-d` (345-496 s, sequential 37 scripts). Next rest-c (217-306 s).
- Longest members (run A): meta-content-coverage 226 s (B 286, C 201), cf-workers-deploy 194, render-satellite 180, lighthouse-floor 168 (inside rest-d), hooks:selftest 166, e2e:emdash-kit 138 (rest-c), audit-satellite-network 116, playback-probe 100, factory-update 75, offer-tracking 68, emdash-kit 66, version-migration 63, motion-probe 52, variant-parity 48, sb-hero-first-paint 43.
- Duplicate: `test:backlink-promotion-map` runs in both cheap and rest-b (cheap, 0.04 s).

## Structural view

- Core is a 14-way `--parallel` whose members are themselves long sequential chains (rest-a 47, rest-b 23, rest-c 20, rest-d 37 scripts). Wall time = longest chain. Rebalancing chains (or one scheduler over every script, longest first) bounds wall time near the single longest script (~4-5 min) without cutting anything. Gain estimate: rest-d 6-8 min -> ~4-5 min.
- Load sensitivity: 533 s vs 375 s for similar code shows the suite is CPU bound under contention. Fewer browser launches, astro builds and nested `bun test --parallel` reduce both wall time and host heat.
- Cutting: the five biggest members are 30-50% of the CPU. Each needs a per-test look: which tests within them are slow, and whether the defect class is caught by a cheaper test.

## Proposed forks

1. Goal and baseline: target the suite's own time (6-9 min, critical path rest-d) measured alone on this host; the queue wait is already gone.
2. Cut policy: what licenses deleting a test (obsolete code, duplicate defect class, never failed in N months), and who confirms.
3. Flaky policy: fix vs delete per flaky test.
4. Scheduling: rebalance chains / longest-first scheduler vs leave layout.
5. Heavy members: per-member trim (meta-content-coverage, cf-workers-deploy, render-satellite, lighthouse-floor, hooks:selftest, e2e:emdash-kit).
6. Merge gate vs other trigger: do slow live/browser checks need to block every merge.

## Pitfalls

- Earlier charts (suite-reshape 10-19) kept "same assertions"; cutting needs a stated defect-class map or quality drops silently.
- Rebalancing shared-resource tests in parallel brings back port and scratch collisions (LESSONS: file order, CLAUDE_PROJECT_DIR races).
- Baselines under contention vary 40%: compare before/after on the same host, same load, several runs.

Last operation: wrote A's blind map.
Next: merge with B and C.
