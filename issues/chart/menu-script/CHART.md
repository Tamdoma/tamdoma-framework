# Chart: menu-script (#623)

## Destination

framework (registered key `framework`): package satellite sites rendered by the next frozen renderer version carry no renderer-owned fixed executable script (today the `site-menu` script and the grouped desktop nav script in `dev-render-satellite/scripts/site-package-render.ts`), with the menu behavior settled in fork menu-behavior; already built networks take it through the existing `renderer-upgrade.json` + `run-sites.ts --upgrade` path, proven on a built fixture site. One leaf, no dependency. Map: slots/map-merged.md.

Route: lifecycle

## Forks taken

- [Menu behavior](forks/menu-behavior.md): A's pick 1b 2a: both scripts removed, `name` on nav groups, one renderer CSS line hides an open list panel while keyboard focus is outside it, one design-brief sentence; Escape and outside-click close given up

## Open forks

none

## Fog

## Off route

- Fixed chrome hook markup (`<details class="site-menu"><summary><span class="menu-icon">`, `site-nav`, `site-nav-group`): after the scripts go it is the longest shared chrome string, but package CSS, `page-measure.mjs` and the rubric bind to it and making it per-site is a package-contract project (map-merged M11, C,D). Recorded only; removing the scripts does not make the chrome markup unique.
- A combined test of upgrade, republish and changed-dist deploy: missing today (map-merged M13, D) and not specific to this fix. Recorded only.

## Pending steps

none

## Mode record

- mode 2026-11-13T23:02:23Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/733799e7-5bc9-4057-bb66-5c413dedb5a2.jsonl: handover 2026-11-13T23:02:23Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/menu-script/door-reset.log: handed menu-script (#623, next, issues/chart/menu-script), rewrite-sibling-check (#617), skills-typecheck (#621), website-url-rule (#620), each remaining one a new folder copying its Source section verbatim from issues/chart/mirrored-seeds-617-630/INTAKE.md and moving its Provenance line, split per issues/chart/mirrored-seeds-617-630/slots/map-merged.md (Split adopted); live-dilutor-repair (#624) handed off 2026-11-13 (issues/open/live-dilutor-repair, two leaves, t6 nudged); purchase-decline-stop (#628 residual) waits on N4 late item purchase-decline-stop (notice sent), opening map done, forks decline-stop and decline-report open; consultants B t1ry fw-slot-b (door-created, codex, gpt-6.1-sol, high), C t1rz fw-slot-c (door-created, pi, meta/muse-wonder-full-1.0, high), D t1s0 fw-slot-d (door-created, claude, claude-fable-5-2, medium), every turn collected 2026-11-13T23:00Z, restart on chart entry; signposts issues/chart/form-delivery/forks/signposts.md (copy in each open chart's forks/signposts.md); instructions: (operator 2026-11-12, mid-turn, whole session) "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."; (operator 2026-11-12, session start, every handed chart) "When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process." (the pane is hc t6); SECURITY (operator 2026-11-12, reaffirmed 2026-11-13 by denying Bash calls, whole session): do not read .env files (.env.example included) or Formspark tokens; (operator 2026-11-13, door pane t3k, whole session) "yes, go full autopilot."; (operator 2026-11-13T20:29:43Z, door pane t3k, whole session) "yes, run everything you need to. Chart everything you need to. I told Yalepest about the forms, don't worry about it. Find the best solution for the future."; (operator 2026-11-14 local, door pane t3k, after a PC restart) "ok, continue, all consultant panes are shut down, so you have to restart them." (consultants restarted 2026-11-13T22:57Z as below)
- mode 2026-11-13T23:03:31Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c39127d3-5a8f-4e39-8696-a3c8441cc964.jsonl: continue autopilot (handover 2026-11-13T23:02:23Z)

## Autopilot

- switch-on: INTAKE.md Provenance, operator 2026-11-13T20:29:43Z changed list (full autopilot switch-on recorded in issues/chart/form-delivery-other-deploys/INTAKE.md)
- signposts: A — original in issues/chart/form-delivery/forks/signposts.md (the 2026-11-12 door session), copy in forks/signposts.md
- route: lifecycle
- consultant: B t1s4 fw-slot-b (codex, gpt-6.1-sol, high), C t1s5 fw-slot-c (pi, meta/muse-wonder-full-1.0, high), D t1s6 fw-slot-d (claude, claude-fable-5-2, medium), door-created, restarted with an empty context on entry 2026-11-13T23:04Z replacing t1ry, t1rz, t1s0 (column sizes kept). Map, fork notes, rebuttals, final-shape checks and leaf review collected from all three, no loss.
- pick: menu-behavior 1b 2a with corrections C1 to C6, A's (forks/menu-behavior.md Taken); D dissent (a) and B dissent (e) stand.
- pick: split, A's: one issue, one leaf (map-merged, all slots).
- leaf review: B, C, D (slots/leaf-review-B.md, -C.md, -D.md). Taken as LR-1 to LR-6 in the fork: rubric left unchanged (its script line stays true for older versions and its edit would trip four `rubric_blob` pins), one constant for the reserved group `name`, the open-inline-desktop loss stated, capture clause closed with read evidence and criterion 9, `PKG_MENU` built from `packageMenuHtml`, decision 4 kept in site-design.md. Criteria 3, 7, 8 restated; criterion 9 added.
- handoff review: slots/handoff-review.md, A's yes to H1 to H8.
- recorded only: run in one `bun test` call with `run-render-sites.test.ts`, the Playwright files `package-menu.test.ts` and `package-nav-groups.test.ts` fail with `ENOENT … uv_cwd`; each passes alone (2026-11-14, HEAD 15b0555a5b).
- handed off: issues/open/menu-script/scriptless-menu; `akrogon status` lists it in plan.synthesis, no pause shown
- usage: USAGE.md, 2026-11-14 at Handed off, outcome done: operator wait 45.6 min, operator turns 1; output tokens A=94609, B=37992, C=46247, D=57385
- watcher nudge: 2026-11-13T23:49Z `hc send t6` (w-framework) naming scriptless-menu, answered started true; the watcher's pickup is not checked by the door

Handed off 2026-11-14
