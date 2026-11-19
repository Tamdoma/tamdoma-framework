# Chart: satellite-build-blockers

## Destination

Three framework fixes that unblock satellite network builds: an update cycle replans a deployed site without PLAN_DRIFT from peer exclusions (#686); Maps provider sourcing starts its headed browser first and never trips over a hidden one (#689); dilutor liveness and sourcing probes send an HTML Accept header from one shared definition (#695).

Route: lifecycle

## Forks taken

- [Update draw on snapshot-covered sites](forks/update-draw-replay.md): a covered site reuses its snapshot's drawn pages; covered ids reserved before fresh draws (A's pick 1a)
- [Headed launch order](forks/headed-launch-order.md): framework text only; `launch --headed` first and once; connector doc corrected (A's pick 2a)
- [Dilutor probe request headers](forks/probe-accept-header.md): one shared HTML Accept constant, no UA change (A's pick 3a)

## Open forks

none

## Fog

none

## Off route

- A deployed site with no snapshot sitemap redraws under all-peers exclusion with no sitemap comparison (`network-plan.ts:359-361`; its other snapshot files are still compared), as at head; not made worse (D final check F2). Recorded only.
- B: halt when a snapshot lacks its sitemap; head treats a missing snapshot file as not carried (`site-draws.ts:701`). Recorded only.
- Dead `chrome_not_found` branches in `form-integration.md`, `page-speed.md`, `build-check.md` (C, E). Recorded only.
- blepsis: `render-*` dirs leak in `~/.blepsis/runtime` (A); detached daemons with no owner tag (C); error text says "Run blepsis quit" (D); the pin does not record explicit vs auto launch (D, E). Different repo, recorded only.
- Pre-pass URL dedup in `render-sites.ts:765-796` (C): a separate mechanism, and it changes per-site evidence ownership (issues/chart/dilutor-liveness/CHART.md:25). Recorded only.
- Dilutor evidence rows record no request headers (E); `fetchDilutorOnce` never cancels bodies (C); `probe-source.ts` final_url via follow vs the audit's manual walk (A). Recorded only.
- `previewSiteDraws` skips ownership when `live` (C); geo-scope pools are not partitioned by ownership (C, D). Recorded only.
- #706 shares `dilutorOutcome` but is a challenge/403 class not fixed by an Accept header. Recorded only (handover instruction).

## Pending steps

none

## Mode record

- mode 2026-11-18T17:46:05Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0acc0699-0d3c-4d10-8ed9-ad6b833576fc.jsonl: changed list, full autopilot on, operator words in INTAKE.md (Source: operator door t1xr 2026-11-18T17:46:05Z); handed list completion-false-stops, satellite-build-blockers, consumer-repo-runs, held-files, seo-audit-pipeline; consultants B t28s, C t28t, D t28v, E t28w (door-created, restarted at chart entry); signposts issues/chart/state-field-bugs/forks/signposts.md (A's, reused for this session with the 2026-11-18 changed-list entry)
- handover 2026-11-18T18:37:31Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/0acc0699-0d3c-4d10-8ed9-ad6b833576fc/scratchpad/handover-2026-11-18T18:37:31Z.log: handed satellite-build-blockers, consumer-repo-runs, held-files, seo-audit-pipeline (completion-false-stops handed off 2026-11-18); consultants B t29j fw-slot-b, C t29k fw-slot-c, D t29m fw-slot-d, E t29n fw-slot-e (door-created, restart at chart entry); signposts issues/chart/state-field-bugs/forks/signposts.md (A's); instructions: full autopilot, A answers signposts and forks, approvals and grants operator-only; hard limits verbatim in INTAKE.md (client repos read-only, no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row, scrubbed synthetic domains in fixtures); do not edit the Buffalo Exterminators repo; systems pass (operator message 4) in every map brief; after each handoff run hc send t1xw naming the leaves so it can start akrogon; #694 #696 #697 #703 #704 #707 are the operator's manual IA and wireframing charts, never charted here; #706 recorded only unless the operator says add 706
- mode 2026-11-18T18:38:30Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/52b6f742-9869-4ab5-8914-f4dc16cd9231.jsonl: continue autopilot (handover 2026-11-18T18:37:31Z)

## Autopilot

- switch-on: INTAKE.md, Source: operator door t1xr 2026-11-18T17:46:05Z
- consultant: B t28s fw-slot-b pi openai/gpt-6.2-astra high; C t28t fw-slot-c agy gemini-4-carbon-high high; D t28v fw-slot-d claude claude-fable-5-2 medium; E t28w fw-slot-e pi meta/muse-wonder-full-1.0-contributor high
- consultant: restarted for this chart: B t29x, C t29y, D t29z, E t2b0 (same recipes); none dropped
- signposts: A, original issues/chart/state-field-bugs/forks/signposts.md
- route: lifecycle
- recorded only: Tamdoma/tamdoma-framework#706 (dilutor liveness on Cloudflare-challenged sources) shares the check with handed #695 but is a different failure, so it is not a full match; outside the handed list, offered to the operator in the first reply.

Handed off 2026-11-18
