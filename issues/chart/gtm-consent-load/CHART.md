# Chart: gtm-consent-load

## Destination

A site with a simple cookie banner, tracking denied by default and no ad signals sends Google nothing until the visitor accepts. Every other site loads Google's tag as today.

Route: lifecycle

## Forks taken

- [signposts](forks/signposts.md): A's picks, session direction
- [gated-load](forks/gated-load.md): A's pick 1a 2a, banner sites without ads wait for Accept and drop the noscript frame

## Open forks

## Fog

## Off route

- `ga4-direct` sites, `external_cmp` sites, banner sites with ads: forks/gated-load.md `## Taken`.
- The unused `load:` key in test recordings: recordings are never hand-edited, and nothing reads it.
- Rebuilding sites already live: they get this at their next build. Stopsol already has it by hand.

## Map

Shared session map: issues/chart/verify-signal/slots/map-merged.md (point 8), rebuttals map-rebuttal-B.md and map-rebuttal-C.md there, A's resolution in issues/chart/verify-signal/CHART.md `## Map`.

## Pending steps

none

## Mode record

- mode 2026-12-10T18:08:33Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/6f282891-06d8-4c8c-8b01-5bd3a190af3f.jsonl: on full autopilot (operator words in INTAKE.md `## Source: operator door message 2026-12-10 (switch-on)`; signposts: A); handed the session list of the 2026-12-10T17:20:47Z pull; consultants B t5zc fw-slot-b-t4vv (agy gemini-4-neon high), C t5zd fw-slot-c-t4vv (claude claude-fable-5-2 medium), door-created, restart on chart entry; watcher w-framework t1xw
- mode 2026-12-10T20:05:21Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/30b01f19-e7c5-4cec-afe8-2780a7d7db73.jsonl: handover 2026-12-10T20:05:21Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/gtm-consent-load/door-reset.log: handed gtm-consent-load (#1016), consumer-install (#1037 #1038), prime-indexer (#1013 #1053); consultants B t60j fw-slot-b-t4vv (agy gemini-4-neon high), C t60k fw-slot-c-t4vv (claude claude-fable-5-2 medium), door-created, restart on chart entry; signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-signal/forks/signposts.md; instructions operator, this door 2026-12-10, scope the whole handed list, verbatim switch-on: "I just pulled another set of issues. You need to look at them, consolidate them, categorize them, and then you need to chart them out. When you're done, use Akrogon OOntext to start the pipeline. The watcher agent is in the w-framework tab. Use AGY Neon High as a slot B consultant, and also use Fable 5.2 Medium Effort as a slot C consultant. Full autopilot mode. Elegance, simplicity, and clarity. Be a systems thinker. Think about all the issues from the systems perspective. Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on. Look at all of the reinforcing and balancing loops, their targets, and all the signals. Look at how we can improve all of that."; operator, this door 2026-12-10, scope every chart, verbatim: "what's the problem? Why is my CPU burning?" (A's reading: run no full test suite while charting); operator, earlier door, scope all closes: "the resolved issues should always close, and never be deleted on Github."; operator, earlier door, scope every chart: "you don't have to refix what's already been actually fixed"; operator, earlier door, scope every probe and test: "test in the backgroun", "this is annoying" (no visible window); A's notes: when every runnable chart is handed off run `akrogon next`, then tell the watcher with `hc send t1xw`; #650 and #936 wait on N4; prime-indexer waits on N1 (key still missing 2026-12-10) and N2, its forks can still be taken; pass-end line must name: satellite-visual-misses forks/visual-misses.md pick 1a adds a save-time check, the trap signpost 1a avoids, because the designer can't see the drawn header height; blepsis-browser-owner forks/maps-values.md pick 1a replaced the operator's 2026-11-08 answer "o1" (visible window for Maps); #1012 and #1014 closed as fixed on main; seed decisions #1052 and #1053 (Rudolf Novak) taken at import; url-indexing's held disagreement (B and C: list from the deployed snapshot, not disk); also: satellite-client-links' held disagreements (B: review sites' link words should vary too; C: a name plus a place is a keyword link), framework leaf providers-from-maps-search stopped `failed` 2026-12-10, it needs DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD in its worktree .env (operator-only; the door's attempt to look at .env key names was refused, do not retry), and the unproven defect: an added page on a footer site has no planned link while link-payload-core.ts expects one (planned_link_missing); also walk-handoffs: pick 3c gives `zone_id: null` in the blueprints because the operator's 2026-10-16 answer keeps the key required; its held disagreements (B: a script should keep an early review round's comments; C: one more sentence in mini-blueprint-plan.md); GitHub #1051 is an open seed outside the handed list
- mode 2026-12-10T20:06:00Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/b5340579-cbf0-44ad-8701-338b12eb6763.jsonl: continue full autopilot (handover 2026-12-10T20:05:21Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-12-10 (switch-on)`
- signposts: A, session original issues/chart/verify-signal/forks/signposts.md
- route: lifecycle
- consultant: B t60t fw-slot-b-t4vv (agy gemini-4-neon high), C t60v fw-slot-c-t4vv (claude claude-fable-5-2 medium), restarted at entry, none lost
- handed off: gtm-waits-for-consent (issue gtm-consent-load, source #1016); A's go at the review
- recorded only: GitHub #1051 is an open seed outside the handed list; leaf providers-from-maps-search is still failed
- usage: operator wait 11.4 min, operator turns 1; A=36960, C=19287, B=unmeasured output (outcome partial)
- friction: agy transcripts are not measured by the usage script; `hc wait --children any` listed no children this session, so only reports ended the waits

## Left open

- none

Handed off 2026-12-10
