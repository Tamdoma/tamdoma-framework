# Fork notes · verify-speed · round 4 · slot C

Blind notes, 2026-10-08. Read-only. Timings from `issues/closed/workflow-point-repairs/point-fixes/merge-verify.log` (2026-10-07, "L1") and `issues/open/composition-contract/family-membership-resolver/implementation/merge-verify.log` ("L2"); both complete core runs.

## Baseline that frames every answer
L1: fast 108.8 s, core 1771.5 s over 129 scripts, total about 31 min. Heavy four: variant-review 468.8, render-satellite 409.2, cf-workers-deploy 336.2, audit-satellite-network 126.1. "Rest" (the other 125) sums to 431 s. L2 agrees within 2% (core 1762 s).
Under round 3 lanes the critical path is variant-review 469 s, with rest 431 s and render-satellite 409 s inside 60 s of it. Projected `framework:verify` = fast 109 s + 469 s = about 9.6 min, before contention. Inside render-satellite, site-nav alone is 371 s (L1 `[371385.75ms]`, L2 `[367814.50ms]`); chrome-copy is 5.9 s in both, so the other 14 files sum to about 38 s.

## 1. Picks, reason, cost; handoff or later

Q1 · Hot suites: later, after the lanes leaf's recorded run, as one measured leaf, not two. Reason: after lanes no single suite moves done time by more than about a minute. Making variant-review's 13 Chrome cases concurrent (`review-variants.mjs:18,384`: one CLI child and one Chrome per case, sequential) drops the critical path only to rest at 431 s, a 38 s gain. `bun test --parallel` over render-satellite's 15 files cannot go below site-nav's 371 s, and that file already runs its 10 Chromes at once (`site-nav-e2e-run.ts:553-563`), so it saves at most 38 s and only once rest is also split. Going below about 8 min needs all three together: concurrent variant cases, rest split in two lanes, and site-nav itself. Cost of waiting: about 1 to 1.6 min per merge for one more round. Cost of doing it now: a browser-load change shipped without the measurement that round 3 made the done criterion (3a), against the operator's "hand off immediately".

Q2 · Done time: a recorded number, no pass/fail ceiling. This handoff, as the lanes leaf's done criterion (already in 3a). The leaf reports the full-run time, each lane's time and host load beside the 1880 s baseline from L1/L2 in the same log format. Reason: a minute ceiling is a clock gate on a host that runs up to 12 agents; it fails on load, not on regressions, and bun-spawnsync-stall already took "no whole-run deadline". Cost: nothing automatic stops regrowth; the 4a pile rules and the ranking in Q4 carry that.

Q3 · Duplicate checks: remove in akrogon, as its own issue after this handoff, not config. Facts: at merge akrogon runs every `checks` then every `merge_checks` (`merge-issue/SKILL.md:41`); `checks` at HEAD of `issues/config.yaml` are parity, contracts, test (parity and contracts again), test_changed (parity and contracts again) and selftest; `framework:verify:fast` then runs parity, selftest and contracts a further time (`package.json:154`). The repeat is about 106 s per merge, 101 s of it `hooks:selftest` (L1), which is 18% of the projected 9.6 min and more than Q1 buys. Config cannot remove it: `checks` is one list for every pass and selftest sits in the gate-composition 1a baseline. The framework cannot either: dropping selftest from fast breaks the standalone proof (reporting-main-run 1a, same steps). Rule for akrogon: when a repo defines `merge_checks`, merge runs those only, and the repo's `merge_checks` must cover its `checks` (true here: fast is a superset). Cost: a one-line semantic change in another repo and a check that every registered repo's `merge_checks` covers its `checks`.

Q4 · Ranking: rely on the recorded run and the log, print nothing new. Not in this handoff. Every merge already leaves a `merge-verify.log` under the leaf's implementation folder with one `Done in` line per script, and `bun run --parallel` keeps the `lane | script |` prefix on each line (probe P1), so a ranking is a sort over that file on demand. For a folder suite that wants per-file numbers, `bun test --timings <file> --update-timings` is native in Bun 1.4.2. Cost: nobody sees regrowth unless they look; the 4a admission review is where they look.

## 2. Rejected, with reason
- Q1 now, in the lanes leaf: adds browser load to the run that must produce the baseline measurement; B's F1 (unmeasured load) stands.
- Q1 render-satellite only: 38 s ceiling, site-nav is the floor, and shrinking site-nav reopens the leaf that fixed 10 sites.
- Q2 ceiling at 10 or 15 min: clock gate, see above.
- Q3 config: drop selftest from `checks`: reopens gate-composition 1a. Q3 framework: drop selftest or parity from fast: reopens reporting-main-run 1a.
- Q3 move fast into a sixth parallel lane: cuts 109 s from the critical path but keeps the duplicate CPU and puts `hooks:selftest` (nested spawnSync, the stall chart) beside 10+ Chromes; a new mechanism, raised as Q-C2 instead.
- Q4 a wrapper or runner that prints a table: a new executable inventory, foreclosed by gate-composition 3b.

## 3. Evidence
- better-than-training · L1 and L2 (2026-10-07): numbers above; `grep "Done in"` over each log gives the ranking with no code.
- better-than-training · `review-variants.mjs:18,25,226-,384,413` · 13 self-test cases, each a `spawnSync` child with its own Chrome, sequential; `check-review-summary.ts` has no browser; split of the 469 s between parts is unmeasured.
- better-than-training · `site-nav-e2e-run.ts:553-563`, `site-nav-e2e.test.ts:33` (780 s timeout) · 10 Chromes already concurrent inside one test.
- better-than-training · akrogon `merge-issue/SKILL.md:41`, `src/config.ts:47` (`merge_checks` default `{}`), `issues/config.yaml` at HEAD · checks then merge_checks, both on the same HEAD.
- better-than-training · `bun test --help` 1.4.2 · `--parallel=N` implies `--isolate`; `--timings`/`--update-timings` native.
- practitioner · Fowler, Continuous Integration (2024), read 2026-10-08 · ten-minute build as a target, not a gate; lanes alone land at about 9.6 min projected.

## 4. Pitfalls, and what removes each
- Hot-suite leaf measured against a different baseline than the lanes run. Removed by the lanes leaf writing its run in the same log format and the hot-suite leaf comparing lane by lane.
- akrogon drops `checks` at merge for a repo whose `merge_checks` is thinner. Removed by the superset rule in the akrogon issue, checked per registered repo at config load.
- The number in Q2 is read as a budget and lanes get rearranged to hit it. Removed by wording: done is "recorded", the fork records the number as evidence.
- Ranking never looked at. Removed by the 4a review rule naming the log sort as the step a leaf runs when it raises a heavy suite's time.

## 5. Questions the fork does not ask
- Q-C1 · Should rest be two lanes split by measured halves (about 215 s each) in the hot-suite leaf, since after variant-review goes concurrent, rest at 431 s is the critical path?
- Q-C2 · Should `framework:verify` run fast beside core instead of before it (109 s off the critical path), and does the stall chart's Bun pin make that safe?
- Q-C3 · Does akrogon's merge phase need `checks` at all once `merge_checks` is defined, across every registered repo, or only here?
