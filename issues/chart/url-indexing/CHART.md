# Chart: url-indexing

## Destination

Every finished satellite network leaves one CSV listing all its indexable URLs.

Route: lifecycle

## Forks taken

- [signposts](forks/signposts.md): A's picks, session direction
- [Seed decision #1052](forks/seed-1052.md): taken at import

## Open forks

## Fog

## Off route

- Prime Indexer (#1053) and the Monkey Indexer crash (#1013): moved to issues/chart/prime-indexer, which waits on N1 and N2.

## Map

Shared session map: issues/chart/verify-signal/slots/map-merged.md, rebuttals map-rebuttal-B.md and map-rebuttal-C.md there, A's resolution in issues/chart/verify-signal/CHART.md `## Map`.

This chart (A, 2026-12-10, main dbd03702d5): map point 4 settles it and no question is open. `runNetworkDeploy` (.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts) is where a network finishes, each site's `07-build/dist/sitemap.xml` already lists only indexable pages (every renderer from 1.3.0 filters `noindex`; on the four recorded fixture sites the sitemap count equals the indexable page count; #1052 saw 222 URLs, all 200), and `SITEMAP_LOC_RE` in the URL smoke already reads those lines.

## Pending steps

none

## Mode record

- mode 2026-12-10T18:08:33Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/6f282891-06d8-4c8c-8b01-5bd3a190af3f.jsonl: on full autopilot (operator words in INTAKE.md `## Source: operator door message 2026-12-10 (switch-on)`; signposts: A); handed the session list of the 2026-12-10T17:20:47Z pull; consultants B t5zc fw-slot-b-t4vv (agy gemini-4-neon high), C t5zd fw-slot-c-t4vv (claude claude-fable-5-2 medium), door-created, restart on chart entry; watcher w-framework t1xw
- mode 2026-12-10T18:08:33Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/6f282891-06d8-4c8c-8b01-5bd3a190af3f.jsonl: handover 2026-12-10T18:08:33Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/one-office-local/door-reset.log: handed one-office-local, blepsis-browser-owner, url-indexing, satellite-client-links (#1018 #1048 #1049), satellite-visual-misses (#1017 #1019 #1050), walk-handoffs (#1041), gtm-consent-load (#1016), consumer-install (#1037 #1038); consultants B t5zc fw-slot-b-t4vv (agy gemini-4-neon high), C t5zd fw-slot-c-t4vv (claude claude-fable-5-2 medium), door-created, restart on chart entry; signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-signal/forks/signposts.md; instructions operator, this door 2026-12-10, scope the whole handed list, verbatim switch-on: "I just pulled another set of issues. You need to look at them, consolidate them, categorize them, and then you need to chart them out. When you're done, use Akrogon OOntext to start the pipeline. The watcher agent is in the w-framework tab. Use AGY Neon High as a slot B consultant, and also use Fable 5.2 Medium Effort as a slot C consultant. Full autopilot mode. Elegance, simplicity, and clarity. Be a systems thinker. Think about all the issues from the systems perspective. Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on. Look at all of the reinforcing and balancing loops, their targets, and all the signals. Look at how we can improve all of that."; operator, this door 2026-12-10, scope every chart, verbatim: "what's the problem? Why is my CPU burning?" (A's reading: run no full test suite while charting); operator, earlier door, scope all closes: "the resolved issues should always close, and never be deleted on Github."; operator, earlier door, scope every chart: "you don't have to refix what's already been actually fixed"; operator, earlier door, scope every probe and test: "test in the backgroun", "this is annoying" (no visible window); A's notes: when every runnable chart is handed off run `akrogon next`, then tell the watcher with `hc send t1xw`; #650 and #936 wait on N4
- mode 2026-12-10T18:33:07Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/486b01ee-7895-429d-b45c-e63aa47b0ac6.jsonl: handover 2026-12-10T18:33:07Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/door-reset.log: handed blepsis-browser-owner, url-indexing, satellite-client-links (#1018 #1048 #1049), satellite-visual-misses (#1017 #1019 #1050), walk-handoffs (#1041), gtm-consent-load (#1016), consumer-install (#1037 #1038); consultants B t5zg fw-slot-b-t4vv (agy gemini-4-neon high), C t5zh fw-slot-c-t4vv (claude claude-fable-5-2 medium), door-created, restart on chart entry; signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-signal/forks/signposts.md; instructions operator, this door 2026-12-10, scope the whole handed list, verbatim switch-on: "I just pulled another set of issues. You need to look at them, consolidate them, categorize them, and then you need to chart them out. When you're done, use Akrogon OOntext to start the pipeline. The watcher agent is in the w-framework tab. Use AGY Neon High as a slot B consultant, and also use Fable 5.2 Medium Effort as a slot C consultant. Full autopilot mode. Elegance, simplicity, and clarity. Be a systems thinker. Think about all the issues from the systems perspective. Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on. Look at all of the reinforcing and balancing loops, their targets, and all the signals. Look at how we can improve all of that."; operator, this door 2026-12-10, scope every chart, verbatim: "what's the problem? Why is my CPU burning?" (A's reading: run no full test suite while charting); operator, earlier door, scope all closes: "the resolved issues should always close, and never be deleted on Github."; operator, earlier door, scope every chart: "you don't have to refix what's already been actually fixed"; operator, earlier door, scope every probe and test: "test in the backgroun", "this is annoying" (no visible window); A's notes: when every runnable chart is handed off run `akrogon next`, then tell the watcher with `hc send t1xw`; #650 and #936 wait on N4
- mode 2026-12-10T18:56:24Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/d2f7d0d9-d689-4f7f-a31b-a2e50e1bf8d7.jsonl: handover 2026-12-10T18:56:24Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/url-indexing/door-reset.log: handed url-indexing, satellite-client-links (#1018 #1048 #1049), satellite-visual-misses (#1017 #1019 #1050), walk-handoffs (#1041), gtm-consent-load (#1016), consumer-install (#1037 #1038); consultants B t5zs fw-slot-b-t4vv (agy gemini-4-neon high), C t5zt fw-slot-c-t4vv (claude claude-fable-5-2 medium), door-created, restart on chart entry; signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-signal/forks/signposts.md; instructions operator, this door 2026-12-10, scope the whole handed list, verbatim switch-on: "I just pulled another set of issues. You need to look at them, consolidate them, categorize them, and then you need to chart them out. When you're done, use Akrogon OOntext to start the pipeline. The watcher agent is in the w-framework tab. Use AGY Neon High as a slot B consultant, and also use Fable 5.2 Medium Effort as a slot C consultant. Full autopilot mode. Elegance, simplicity, and clarity. Be a systems thinker. Think about all the issues from the systems perspective. Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on. Look at all of the reinforcing and balancing loops, their targets, and all the signals. Look at how we can improve all of that."; operator, this door 2026-12-10, scope every chart, verbatim: "what's the problem? Why is my CPU burning?" (A's reading: run no full test suite while charting); operator, earlier door, scope all closes: "the resolved issues should always close, and never be deleted on Github."; operator, earlier door, scope every chart: "you don't have to refix what's already been actually fixed"; operator, earlier door, scope every probe and test: "test in the backgroun", "this is annoying" (no visible window); A's notes: when every runnable chart is handed off run `akrogon next`, then tell the watcher with `hc send t1xw`; #650 and #936 wait on N4; pass-end line must name: blepsis-browser-owner forks/maps-values.md pick 1a replaced the operator's 2026-11-08 answer "o1" (visible window for Maps)
- mode 2026-12-10T18:56:49Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/45f80d21-f660-4394-b169-1c85f8a5eaa4.jsonl: continue full autopilot (handover 2026-12-10T18:56:24Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-12-10 (switch-on)`
- signposts: A, session original issues/chart/verify-signal/forks/signposts.md
- route: lifecycle
- consultant: B t602 fw-slot-b-t4vv (agy gemini-4-neon high), C t601 fw-slot-c-t4vv (claude claude-fable-5-2 medium), door-created, none lost
- handed off: network-url-list (issue network-url-list), sources Tamdoma/tamdoma-framework#1052; A's pick 1a at the review
- closed: #1012 and #1014, both fixed on main by 538f99ce31
- recorded only: B and C would read the deployed snapshot instead of the files on disk; kept as a held disagreement in the leaf's design
- friction: agy transcripts are not measured by the usage script, so the outcome reads partial
- usage: chart url-indexing - operator wait 8.6 min, operator turns 1; A=30558, C=10146, B=unmeasured output (outcome partial), at the handoff review

## Left open

- none

Handed off 2026-12-10
