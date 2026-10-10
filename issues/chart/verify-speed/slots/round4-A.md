# Fork notes · verify-speed · round 4 · slot A

Own view, written while B and C work blind. Evidence from the two complete 2026-10-07 merge logs (point-fixes, family-membership-resolver).

## Q1 · Hot suites inside themselves
Pick: later, not this handoff. Decide from the lanes leaf's recorded run.
Reason: with five lanes, done time ≈ fast 109 s + longest lane. Today's longest is variant-review 469 s (13 cases, about 35 s each, sequential); render-satellite is 409 s, of which site-nav is 371 s (one test). Concurrent variant cases cut that lane to about 150 s, so the critical path moves to render-satellite 409 s (saves 60 s). `bun test --parallel` on render-satellite then floors at site-nav 371 s (saves 38 s more). Total about 1.6 min of about 9.6 min. Both add browser load beside site-nav's 10 Chromes (B map rebuttal F1). Cost of waiting: about 1.6 min per verify until a later leaf.
Rejected: now, as a third leaf. Unmeasured under lane load, and it delays a handoff the operator wants immediately.

## Q2 · Done time
Pick: recorded number only, compared against the 9.6 min projection; no pass/fail ceiling.
Reason: a ceiling is a clock gate that fails on a loaded host (12 agents) without a code defect; round 3 4a already refused size/time bookkeeping. The leaf records per-script times and host load; a result above 15 min is reported for the next round, not failed.
Rejected: fail above N minutes (flaky by host load).

## Q3 · Duplicate checks at merge
Pick: leave. Off route as an akrogon seed.
Reason: merge runs `checks` then `merge_checks` (`merge-issue/SKILL.md:35-47`); config `checks` hold parity, contracts (three times) and selftest (`issues/config.yaml:1-7`). The repeat costs selftest 100 s + parity/contracts about 4 s per merge run, and batching makes it per batch, not per leaf. Removing it needs either dropping selftest from `checks` (reopens gate-composition 1a) or an akrogon rule "merge runs only merge_checks when they cover checks", which changes every repo's merge contract.
Rejected: config edit on main (reopens a lock); akrogon change in this chart (other repo, other destination).

## Q4 · Timing ranking
Pick: none. Lanes already label each line `lane | script | Done in` (probe P1); a ranking is a sort over the log the merge driver keeps.
Rejected: ranked table printed by `framework:verify` (a wrapper over output, new moving part).

## Evidence
- better-than-training · merge-verify.log point-fixes, 2026-10-07: core 1771.5 s, fast 108.8 s, selftest 101.5 s, variant-review 468.8 s, render-satellite 409.2 s (site-nav 371.4 s), cf-workers-deploy 336.2 s, audit-satellite-network 126.1 s.
- better-than-training · family-membership-resolver merge-verify.log, 2026-10-07: same order within 2%.

## Pitfalls and what removes each
- Lanes land and the critical path is not the suite expected → the leaf's recorded run names the longest lane; Q1 is decided from it.
- The 9.6 min projection read as a promise → the leaf reports measured against projected.
- selftest repeat forgotten → seed in akrogon's issues when this chart hands off.

## Questions the fork does not ask
- Should `framework:verify:fast` (109 s, mostly selftest) run as a sixth lane beside core instead of before it? That saves about 1.8 min but runs selftest under load, and bun-spawnsync-stall says `hooks:selftest` is not changed here.
