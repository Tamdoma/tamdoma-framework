# Chart: walk-handoffs

## Destination

The operator can open the client's built-site review link while an earlier phase waits, and the deploy drafts in #1041 pass their own checks without hand edits.

Route: lifecycle

## Forks taken

- [signposts](forks/signposts.md): A's picks, session direction
- [walk-handoffs](forks/walk-handoffs.md): 1a 2a 3a, delete the later-phase refusal, empty lists count as given; corrected to 3c, blueprints give `zone_id: null`; `workspace` already fixed

## Open forks

## Fog

## Off route

- A reorder or defer lane for phases, and moving client review before analytics (fork 1c and its rejected lane).
- Running client fixes (`site_annotations` repairs) before `site-client-review` is current: the repair step needs that phase's handoff.
- The `UNSET_*` zone id rewrite in prep: outside the report.
- Minimum list lengths for other skills (B).

## Map

Shared session map: issues/chart/verify-signal/slots/map-merged.md (point 7, R10, R11), rebuttals map-rebuttal-B.md and map-rebuttal-C.md there, A's resolution in issues/chart/verify-signal/CHART.md `## Map`.

## Pending steps

none

## Mode record

- mode 2026-12-10T18:08:33Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/6f282891-06d8-4c8c-8b01-5bd3a190af3f.jsonl: on full autopilot (operator words in INTAKE.md `## Source: operator door message 2026-12-10 (switch-on)`; signposts: A); handed the session list of the 2026-12-10T17:20:47Z pull; consultants B t5zc fw-slot-b-t4vv (agy gemini-4-neon high), C t5zd fw-slot-c-t4vv (claude claude-fable-5-2 medium), door-created, restart on chart entry; watcher w-framework t1xw
- mode 2026-12-10T19:47:50Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/7257ea8f-816f-4d8e-99fe-5025fd4cee1f.jsonl: handover 2026-12-10T19:47:50Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-handoffs/door-reset.log: handed walk-handoffs (#1041), gtm-consent-load (#1016), consumer-install (#1037 #1038), prime-indexer (#1013 #1053); consultants B t60c fw-slot-b-t4vv (agy gemini-4-neon high), C t60b fw-slot-c-t4vv (claude claude-fable-5-2 medium), door-created, restart on chart entry; signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-signal/forks/signposts.md; instructions operator, this door 2026-12-10, scope the whole handed list, verbatim switch-on: "I just pulled another set of issues. You need to look at them, consolidate them, categorize them, and then you need to chart them out. When you're done, use Akrogon OOntext to start the pipeline. The watcher agent is in the w-framework tab. Use AGY Neon High as a slot B consultant, and also use Fable 5.2 Medium Effort as a slot C consultant. Full autopilot mode. Elegance, simplicity, and clarity. Be a systems thinker. Think about all the issues from the systems perspective. Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on. Look at all of the reinforcing and balancing loops, their targets, and all the signals. Look at how we can improve all of that."; operator, this door 2026-12-10, scope every chart, verbatim: "what's the problem? Why is my CPU burning?" (A's reading: run no full test suite while charting); operator, earlier door, scope all closes: "the resolved issues should always close, and never be deleted on Github."; operator, earlier door, scope every chart: "you don't have to refix what's already been actually fixed"; operator, earlier door, scope every probe and test: "test in the backgroun", "this is annoying" (no visible window); A's notes: when every runnable chart is handed off run `akrogon next`, then tell the watcher with `hc send t1xw`; #650 and #936 wait on N4; prime-indexer waits on N1 (key still missing 2026-12-10) and N2, its forks can still be taken; pass-end line must name: satellite-visual-misses forks/visual-misses.md pick 1a adds a save-time check, the trap signpost 1a avoids, because the designer can't see the drawn header height; blepsis-browser-owner forks/maps-values.md pick 1a replaced the operator's 2026-11-08 answer "o1" (visible window for Maps); #1012 and #1014 closed as fixed on main; seed decisions #1052 and #1053 (Rudolf Novak) taken at import; url-indexing's held disagreement (B and C: list from the deployed snapshot, not disk); also: satellite-client-links' held disagreements (B: review sites' link words should vary too; C: a name plus a place is a keyword link), framework leaf providers-from-maps-search stopped `failed` 2026-12-10, it needs DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD in its worktree .env (operator-only; the door's attempt to look at .env key names was refused, do not retry), and the unproven defect: an added page on a footer site has no planned link while link-payload-core.ts expects one (planned_link_missing)
- mode 2026-12-10T19:48:05Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/30b01f19-e7c5-4cec-afe8-2780a7d7db73.jsonl: continue full autopilot (handover 2026-12-10T19:47:50Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-12-10 (switch-on)`
- signposts: A, session original issues/chart/verify-signal/forks/signposts.md
- route: lifecycle
- consultant: B t60j fw-slot-b-t4vv (agy gemini-4-neon high), C t60k fw-slot-c-t4vv (claude claude-fable-5-2 medium), restarted at entry, none lost
- handed off: drafts-not-refused (issue drafts-not-refused, source #1041); A's go at the review
- recorded only: GitHub #1051 (feature request at blueprint completion) is an open seed outside the handed list; `akrogon flaky` lists only older entries
- friction: agy transcripts are not measured by the usage script, so the outcome reads partial
- usage: operator wait 16.6 min, operator turns 1; A=46721, C=35589, B=unmeasured output (outcome partial)

## Left open

- none

Handed off 2026-12-10
