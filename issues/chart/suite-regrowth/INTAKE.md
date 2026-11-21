# Intake: suite-regrowth

## Scope

Destination: framework (registered root /home/ivan/Work/infra/tamdoma/framework). Bring framework's merge suite (`merge_checks.verify: bun run framework:verify`) back toward the ~5 min green median it had in early November, every check still running, so the one-at-a-time merge line clears more leaves with no extra PC load. Taken first in this door session, before akrogon's merge-lanes chart.

## Provenance

- Operator: door message 2026-11-21 in hc t2z2 (session c-akrogon-faster-merges), and the signposts reply 2026-11-21T17:48Z (answer 4b)

## Source: operator 2026-11-21 door message

Look at the framework space right now. It's clogged with merges, and there is stalling because every merge is happening one at a time. Look at the changelogs in Akrogon in the past one month where we were fighting these slow merges. Maybe it was also over a month ago. We went back and forth with the design, and I settled for this one. But now that Claude Fable 5.2, which will be your slot B consultant, is available, I want to revisit this and see if it's possible to create a better architecture that will not overburden my PC while making the merges faster. Consult with the following consultants. slot b: claude fable 5.2 high, slot c: agy neon xhigh. Full autopilot mode, but I want to do the signposts.

## Source: operator 2026-11-21T17:48Z signposts reply

1a | 2a - test it but it was slower before, I don't think it's worth it | 3a | 4b | 5a | 6a | What did Fable and Neon come up with?

Signpost 4b as presented: "akrogon, plus a framework chart done first to get the suite back toward 5 min."

## Agent findings

- framework issues/verify-runs.jsonl, merge scope, green-run median wall time per day (A, 2026-11-21): 4.1 min 10-30, 4.4-5.0 min 11-02 to 11-06, 5.5-6.0 min 11-08 to 11-11, 9.1-9.3 min 11-12 to 11-13, 10.5-11.8 min 11-14 to 11-19, 13.4 min 11-20, 12.9 min 11-21. The regrowth starts around 11-12.
- About half of merge runs exit non-zero (11-21: 21 of 65; 11-18: 32 of 87). Slot B (akrogon issues/chart/merge-lanes/slots/signposts-B.md): failed runs take 44% of merge run time, 40 of 198 merged attempts were red then green on the same tree, and one test red on main 11-15 to 11-17 failed 60 runs (`skills-typecheck-switch`).
- Earlier framework suite-time charts, all handed off or closed: suite-reshape (10-19), merge-speed (10-20, rest-lanes and selftest-in-core), verify-core-waves (closed 10-26), verify-time-tradeoffs and merge-verify-time (10-28), full-suite-load-flakes (11-19), verify-load-flakes (11-18), verify-red-tests (11-20).
- akrogon's merge slow alarm (src/verify.ts, median of last 20 eligible runs, >1.5x and >=2 min) did not stop the regrowth from 5 to 13 min; whether it fired is not yet read.
- Opening map, merged from slots A, B, C (2026-11-21), full text with attribution in slots/map-merged.md: the suite wall is the slowest core lane, rest-b ~750 s, and inside it `test:factory-update` ~535 s (was ~95). One fixture, `.claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts`, takes 488 of 553 s solo (B measured): it pins `OLD_BASE = 5234db46` (2026-09-19) as genesis, and `readShippedTuples` in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` runs one `git ls-tree -r -z` per first-parent commit back to it, 8,519 commits today, growing ~12 s per day. Next slowest single scripts: audit-satellite-network ~380 (two serial halves joined by `&&`), rest-a ~475 (emdash-kit ~310, `local-dev-deadline.test.ts` ~160 for 2 tests), rest-c ~445, rest-d ~390 (sb-hero-first-paint 130-210, ~30 sequential Chromium children), satellite-network ~330 (39 files serial), cf-workers-deploy ~290 (`deploy-core.test.ts:8674` one test ~128 s, its twin 0.3 s). Core lane work doubled (~1,730-2,070 to ~3,920 lane-s), so lane moves alone cannot reach 5 min. akrogon's slow alarm fired once on 11-12, closed as recovered, then the 20-run median absorbed the growth. `verify-aliases.test.ts` (~0.5 s) sits in core and failed 11-16 merge runs after full waits. About 40% of merge line time is red runs, each costing a full suite.
