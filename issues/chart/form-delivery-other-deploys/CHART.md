# Chart: form-delivery-other-deploys

## Destination

No deploy kind in the Workers deploy lane ships a form that cannot submit: landing-pages create deploys run the same form check as website deploys, with the landing blueprint compiling its CSP before the build that ships, and a landing offer joining a static hub is checked on its candidate build before the push that ships it. The Formspark allowance and form cap behind live forms are watched over their lifetime (signposts N9).

Route: lifecycle

## Forks taken

- [landing gate](forks/landing-gate.md): A's pick. Delete `workspaceIsWebsite` (every non-dry-run static deploy runs the check); landing blueprint gets `development-build-verify` after forms declaration; promise stays "before any external mutation".
- [join gate](forks/join-gate.md): A's pick. Check every form of the candidate build in `runJoinPrep` before the push, halting after the unchanged-output halts with the owning offer named; EmDash offers out of scope (B dissents).
- [allowance watch](forks/allowance-watch.md): A's pick. Doctor reports every workspace's plan, balance and form count, with `info` notes for non-FREE workspaces at 1 to 4,999 remaining or at 90 forms; provision adds the same notes for its own workspace; scheduling stays the operator's N9 row.

Split, A's pick under autopilot (signpost 1a; independent outcomes, no dependency): one issue `form-delivery-other-deploys`, three parallel leaves:

- `landing-form-gate`: runtime-only scope on the three create routes plus the landing producer phase.
- `join-form-gate`: the candidate-build check in join prep.
- `formspark-allowance-floor`: all-workspace allowance and form-count warnings in doctor, own-workspace warnings in provision.

## Open forks

none

## Fog

## Off route

- EmDash-rendered offers (emdash-add-offer, `join_stage: draft`): the hub Worker's own CSP is never observed by a submit check, so "no deploy kind ships a dead form" stays incomplete there; no EmDash offer with a form exists to record (join-gate Taken Q3; B dissents).
- Scheduling the allowance read and naming who reads it: operator decision on signposts N9 (where the token may run), pending, blocks nothing.
- Pinned Botpoison 1.2.0 recording against the unversioned unpkg loader: already a follow-up under form-delivery's Off route; this chart widens what rests on it (C).
- Landing Phase 5 consent-gated live delivery probe: unchanged; it answers provider acceptance, not dispatch under the shipped CSP.

## Pending steps

none

## Mode record

- mode 2026-11-13T20:36:58Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ec7db56a-f66c-49f5-b99d-bd1a1d656aa8.jsonl: handover 2026-11-13T20:36:58Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery-other-deploys/door-reset.log: handed form-delivery-other-deploys (next, new folder: N4 late item yes by A under the operator's delegation, extend the form-delivery deploy check to landing-pages and join-offer deploys, with N9 as a fork; source signposts `## Needs` answer 2026-11-13T20:29:43Z, copied in INTAKE.md), then every mirrored seed not in an open or closed leaf's `sources` or any chart intake, at 2026-11-13T20:35Z #617 to #625 and #627 to #630 (#583 in topic-theme-fit leaf sources, #595 in humanizer-refusals, #626 in check-review; fresh A maps and groups them; run `akrogon pull` first); topic-theme-fit handed off 2026-11-13 (issues/open/topic-theme-fit, three leaves, t6 nudged); framework-check-review and directions-duplicate-site handed off earlier; consultants B t1q4 fw-slot-b (door-created, codex, gpt-6.1-sol, high), C t1q5 fw-slot-c (door-created, pi, meta/muse-wonder-full-1.0, high), D t1q6 fw-slot-d (door-created, claude, claude-fable-5-2, medium), no turn prompted since 2026-11-13T17:15Z, restart on chart entry; signposts issues/chart/form-delivery/forks/signposts.md; instructions: (operator 2026-11-12, mid-turn, whole session) "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."; (operator 2026-11-12, session start, every handed chart) "When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process." (the pane is hc t6); SECURITY (operator 2026-11-12, reaffirmed 2026-11-13 by denying Bash calls, whole session): do not read .env files (.env.example included) or Formspark tokens; (operator 2026-11-13, door pane t3k, whole session) "yes, go full autopilot."; (operator 2026-11-13T20:29:43Z, door pane t3k, whole session) "yes, run everything you need to. Chart everything you need to. I told Yalepest about the forms, don't worry about it. Find the best solution for the future."
- mode 2026-11-13T20:37:57Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5e69bdd7-3b97-45fa-8b88-0a19dbe6d4b9.jsonl: continue autopilot (handover 2026-11-13T20:36:58Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator 2026-11-13 full autopilot switch-on`; added to the handed list by the changed-list entry 2026-11-13T20:29:43Z (INTAKE.md `## Source: operator 2026-11-13T20:29:43Z answers and changed list`)
- signposts: operator — original in issues/chart/form-delivery/forks/signposts.md (the 2026-11-12 door session)
- route: lifecycle
- consultant: B t1qr fw-slot-b (door-created, codex, gpt-6.1-sol, high), C t1qs fw-slot-c (door-created, pi, meta/muse-wonder-full-1.0, high), D t1qt fw-slot-d (door-created, claude, claude-fable-5-2, medium), restarted with an empty context on entry 2026-11-13, replacing t1q4, t1q5, t1q6. Map, rebuttal, final-shape check 1 and leaf review collected from all three, no loss.
- pick: forks landing-gate, join-gate, allowance-watch, A's under full autopilot, with Correction 1 after final-shape check 1 and the leaf-review correction in join-gate; split one issue, three parallel leaves (signpost 1a). Leaf drafting: the `info` channel instead of a new `warnings` list (allowance-watch).
- leaf review: B, C, D (slots/leaf-review-B.md, -C.md, -D.md). Taken: go-live keeps its DNS preview read first (A,B,C,D); landing criterion 4 states the observable blueprint result, contracts:verify stays the design's check (A,B,D); join owns the unchanged-output.ts export (A,C,D), names offer subpages by route prefix (A,C), carries candidate_sha (A,C), states the module-level verifier fake (A,D), owns the landing join-mode prep step (A,D), says it does not change the create gate (A,D); doctor notes at 1 to 4,999 (A,B), FREE configured workspace gets no forms read (A,C,D), reads run without the workspace id (A,D), README says notes do not change the exit code (A,D), mock facts corrected (A,B,C). Not taken: D's quickref line (the flat halt list already has FORM_DELIVERY_FAILED).
- handoff review: slots/handoff-review.md, A's 1a.
- handed off: issues/open/form-delivery-other-deploys/{landing-form-gate,join-form-gate,formspark-allowance-floor}, no sources, `akrogon status` exit 0, plan.synthesis, no pause; dispatch waits for the operator's watcher.; w-framework pane t6 nudged 2026-11-13T21:07Z (started: true).
- recorded only: no seed matches this chart (akrogon pull 2026-11-13, 16 open). Open leaf check-review/phase-contract-tables deletes blueprint Phase Contracts tables; landing-form-gate adds its row only if the table exists at its base.
- usage: chart form-delivery-other-deploys - operator wait 28.5 min, operator turns 1; A=108560, B=21404, C=33153, D=42442 output (before the handoff mark; USAGE.md holds the rerun)

Handed off 2026-11-13
