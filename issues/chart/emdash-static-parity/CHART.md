# Chart: emdash-static-parity

## Destination

A converted EmDash site serves what the approved static build served: its URL slash form, titles, robots, designed 404 page and image quality; its seed fits EmDash's limits with unique bucket names, the site's language and drafts on; and crawl-compare reads the production build, so the site's CSS and scripts match the static build.

Split (A's, maps A/B/C, slots/map-merged.md): epic `emdash-static-parity`, three issues of one leaf each; static-head-and-urls is blocked by production-compare, because its 404 and slash proofs run over the production crawl (B check); seed-fits-emdash is independent:
- seed-fits-emdash: #885 #886 #890 #897 #898
- static-head-and-urls: #883 #884 #894 #900 #905
- production-compare: #887 #888 #910 (the Tailwind fix rides here because only the production compare can prove it; B rebuttal)

Route: lifecycle

Handed off 2026-11-28

## Forks taken

- [Signposts](forks/signposts.md): verbatim copy, original in issues/chart/local-landing-services
- [Seeded collections fit EmDash](forks/seed-fits-emdash.md): A's picks 1a 2a 3a 4a
- [Static head and URLs](forks/static-head-and-urls.md): A's picks 1a 2a 3a 4a 5a 6a 7a
- [Production compare](forks/production-compare.md): A's picks 1a 2a 3a 4a 5a

## Open forks

## Fog

## Off route

- child-listing hrefs (INTAKE `## Agent findings`): returned to local-landing-services' Fog; no static site on main ships the section to prove against, and its services-directory leaf owns how the links reach EmDash (A,B; C dissents: map-rebuttal-C.md).
- Page-map entry for the kit 404 page (#888 follow-on): not explained by main; the fixtures' `.page-map.json` already list `/404` and the gate passes (B rebuttal). Not charted.
- Media `max-age=604800` (#905): EmDash replace keeps the same storage key (routes/api/media/[id]/replace.ts:87-92), so a week-long cache serves replaced images stale; `max-age=3600` stays.
- #893 one stylesheet per page: not charted (production-compare 5a). The only observed Vite 8 option puts the site CSS, Tailwind preflight included, on `/_emdash/admin` (P3); split CSS changes the request count, not what renders. Stays open on GitHub.
- `/_image` local hrefs: the adapter endpoint fetches them from `env.ASSETS` (P7, from code), so `/_emdash/api/media/file/...` hrefs may miss the worker. Unproven without real media, and #905's own report shows images serving; recorded only.
- Filled consumer sites (#897 stored kind values, #898 existing seeds): consumer work, signposts 4a.

## Pending steps

none

## Mode record

- mode 2026-11-28T16:51:14Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/9582ac43-bdc8-4502-b3da-8cd75cb0e406.jsonl: handover 2026-11-28T16:51:14Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-static-parity/door-reset.log: next emdash-static-parity; handed emdash-static-parity, satellite-repair-loop, satellite-sourced-names, fresh-domain-retry, lens-review-wrapper, framework-small-fixes, local-landing-services (waiting on N2); consultants B claude claude-fable-5-2 medium t4dq fw-slot-b, C agy gemini-4-neon-high high t4dr fw-slot-c (door-created, restart on chart entry); signposts issues/chart/local-landing-services/forks/signposts.md; instructions operator door message 2026-11-28, scope the whole handed list: "After you're done with a single chart, run akrogon next and nudge the w-framework watcher agent." and "Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance." (both verbatim in each INTAKE.md); watcher w-framework t1xw; note: emdash-launch-fleet leaf launch-doc-rules makes convert-fit the one logo and favicon rule (#899)
- mode 2026-11-28T16:52:13Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fba5657d-014e-40f0-b686-21f978ccab50.jsonl: continue full autopilot (handover 2026-11-28T16:51:14Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-11-28 (switch-on)`
- consultant: B claude claude-fable-5-2 medium (fw-slot-b); C agy gemini-4-neon-high high (fw-slot-c)
- signposts: A — original in issues/chart/local-landing-services/forks/signposts.md
- route: lifecycle
