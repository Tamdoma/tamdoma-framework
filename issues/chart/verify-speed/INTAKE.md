# Intake: verify-speed

## Scope
Destination: the merge-time protection that `bun run framework:verify` gives today finishes in far less than 30-60 minutes per akrogon merge. Single destination proposed: registered repo `framework`; whether part of the fix belongs in registered repo `akrogon` (merge phase rerunning `checks` before `merge_checks`) is a map question. The Bun spawnSync hang is owned by `issues/chart/bun-spawnsync-stall` and is excluded here.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#199
- Operator: 2026-10-08 session message, "Slow framework:verify (#199). Not charted yet. Every merge takes about 36 minutes and they run one at a time, so this decides how fast all 7 queued merges clear." and "We need to do these two first and then we need to hand them off immediately so we can unblock everything that's stuck."

## Source: Tamdoma/tamdoma-framework#199
# framework:verify takes 30-60 minutes per akrogon merge (about 36 min on one measured run, longer under load)

Source: Tamdoma/tamdoma-framework#199
URL: https://github.com/Tamdoma/tamdoma-framework/issues/199

Unverified intake.

## Observation
Every akrogon merge of a framework leaf runs `bun run framework:verify` as its merge check, and each run takes 30-60 minutes. The operator called this unacceptable and asked for a replacement that does similar work in much less time.

On one complete run (`/tmp/dsc-framework-verify-3.log`, 2026-10-08) the whole verify took about 2,178 s: `framework:verify:core` about 2,000 s, `hooks:selftest` 163 s, and the other fast scripts about 15 s. The base log and run-4 log agree within about 10%. Recorded core durations elsewhere were 1,769 s (`issues/open/composition-contract/section-content-authority/review-B.md:275`) and 1,990 s (`issues/open/composition-contract/family-membership-resolver/implementation/report.md:87`).

Per-script `Done in` times from that log, highest first:

| Script | Seconds | Share |
|---|---|---|
| test:render-satellite ("site-nav e2e" about 374 s, "chrome-copy e2e" about 126 s) | 533 | 24% |
| test:variant-review (16 self-test cases, each launching its own Chrome) | 506 | 23% |
| test:cf-workers-deploy (two "join prep" tests about 60 s each) | 329 | 15% |
| hooks:selftest (nested inside verify) | 163 | 7.5% |
| test:audit-satellite-network | 141 | 6.5% |
| test:e2e:emdash-kit (Playwright) | 51 | 2.3% |
| test:variant-parity | 51 | 2.3% |
| test:offer-tracking | 37 | 1.7% |
| test:lens-connector | 35 | 1.6% |
| test:satellite-network | 27 | 1.2% |

The top ten are about 86% of the total. The four typecheck runs plus lint take under 7 s together.

The merge phase also runs every `checks` command before `merge_checks` (`issues/config.yaml:7-14`, akrogon `skills/merge-issue/SKILL.md:41,51`). Parity and contracts therefore run about 4 times per merge, and selftest runs twice. A rejected push reruns the full verify (`merge-issue/SKILL.md:47`). family-membership-resolver shows at least 3 verify runs (`review-B.md:315,446`).

## Location
- framework repo, akrogon merge phase, merge check `verify: bun run framework:verify` (`issues/config.yaml`)
- `package.json:151-153`: `framework:verify` = root-state guard around `bun run --sequential --no-exit-on-error framework:verify:fast framework:verify:core`. `framework:verify:core` is a list of about 145 scripts that run one after another.
- `.claude/workflow/scripts/run-test-changed.ts` (`test:changed`)

## Reproduction
Run `bun run framework:verify` at main. On every merge, about 36 min of the measured run was spent with no other verify running, and it reaches 60 min when several leaves merge or verify at once (up to 12 concurrent agents overnight on 2026-10-07/08).

## Expected behavior
Not provided as a target number. The operator's statement: similar protection "without spending 30-60 minutes per merge". The existing chart `issues/chart/verify-gate/forks/gate-composition.md` accepted "about 15 min per merge" when the suite measured 899 s on 2026-10-02.

## Urgency
High. Merges go through a one-at-a-time queue, so each 30-60 min verify blocks every leaf behind it. On 2026-10-08 the queue held 7 leaves, which is several hours of waiting. Overnight 2026-10-07/08 there were 17 merge→check.fix bounces, and each bounce costs another full verify. Known workaround: none. Agents wait or kill hung nested runs by hand.

## Suspected cause
Supported hypothesis, agent's view: the wall time is the sum of one-at-a-time execution and a few very slow browser self-tests, made worse by repeated runs.
- Main condition: `framework:verify:core` runs about 145 scripts strictly in sequence (`package.json:151`) on a 32-core machine, so total time equals the sum of all scripts.
- Contributing: two browser-heavy self-tests take about 17 of the 36 minutes. `test:render-satellite` site-nav e2e grew from 388 s to 533 s after it went back to 10 sites. `test:variant-review`, added 2026-10-03 in commit `adee52091`, launches a Chrome per case (`.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs:199,306`).
- Contributing: the merge phase reruns parity, contracts and selftest through `checks` before `merge_checks`.
- Contributing: four test files run under two scripts each: three `satellite-ledger-*` files and `prepare-briefs-live-plan`, about 28 s extra.
- Contributing: suites with a fixed port collide when verifies run at once (emdash-kit uses port 4377, `emdash-kit/local-dev.test.ts:4`), and concurrent browser suites raise load.
- Contributing: a nested `hooks:selftest` intermittently hangs forever on a Bun 1.4.2 spawnSync defect (oven-sh/bun#34069, fixed by oven-sh/bun#44581 and not yet in a stable release). Each hang costs a full rerun. This is charted separately in `issues/chart/bun-spawnsync-stall`.
- Pattern that allowed it: the suite grew from 899 s (2026-10-02) to about 2,178 s in six days without a time budget. `test:changed` does not narrow the work. It maps scripts to folders with no import graph and falls back to all 136 scripts when any path is outside an owned folder. Replayed over the last 60 commits touching `.claude`, it selected everything in 59 of 60 (`run-test-changed.ts:89-115`, `test-changed-ownership.json`). The merge check does not use it, and `issues/config.yaml:11` `test_changed` runs only parity and contracts.

Earlier decisions in `issues/chart/verify-gate/forks/gate-composition.md` and `reporting-main-run.md`: full verify at every merge, no subset selection at merge time, no nightly run, and "about 15 min per merge" accepted. That time assumption no longer holds.

Files read: `package.json`, `issues/config.yaml`, `.claude/workflow/scripts/run-test-changed.ts`, `/home/ivan/Work/infra/akrogon/skills/merge-issue/SKILL.md` (akrogon source repo, not this repo), `issues/chart/verify-gate/forks/*`, verify logs `/tmp/dsc-framework-verify-3.log`, `/tmp/dsc-framework-verify-4.log`, `/tmp/dsc-framework-verify-base.log`, leaf reviews cited above.

Not inspected or would disprove: no full verify was run for this report (machine under load), and durations come from existing logs. Whether the scripts share temp paths, ports or ledgers, which would block running them at once, was not audited beyond port 4377. Per-test timing inside render-satellite and cf-workers-deploy is from log lines only and was not profiled.

Related reports: none found. Searched `Tamdoma/tamdoma-framework`, `--author @me` created since 2026-10-06 (all states, limit 30, none about verify duration) and keyword "framework:verify slow" (all states, limit 10, `[]`).

## Source: operator 2026-10-08
Two issues need charting to get everything moving. Every other waiting leaf just needs a leaf ahead of it to finish.

1. Bun stall (bun-spawnsync-stall). It's already charted and waiting on your round 1 answer. It unblocks declared-surfaces-contrast and stops merges hanging on hooks:selftest. Reply 1a 2a and I'll write the leaf.
2. Slow framework:verify (#199). Not charted yet. Every merge takes about 36 minutes and they run one at a time, so this decides how fast all 7 queued merges clear. Charting it is the biggest speedup.

We need to do these two first and then we need to hand them off immediately so we can unblock everything that's stuck.

## Agent findings
See slots/map-merged.md for the three-slot territory map (A,B,C). Key facts: four browser suites are ~76% of core time; no shared port or temp path blocks running core scripts in parallel except the emdash-kit install→e2e order and the mojibake scan over its node_modules; akrogon batches merges but 6 of 14 merge-phase leaves went solo on checksums.json conflicts.
