# Chart: seo-audit-pipeline

## Destination

The technical SEO audit records correct results on the sites it reads: a sitemap page that crawlers cannot reach through followed links is reported as an orphan, `findings.json` is built by one committed script instead of a per-run session script, and the redirect-continuity verifier reads a site's `wrangler.toml`, `wrangler.json` or `wrangler.jsonc` and always writes its report. #693 was closed as delivered by 25ea36ea5.

Route: lifecycle

## Forks taken

- [orphan-rule](forks/orphan-rule.md): followed-link reachability from the crawl start, with every short-export page as a start; `Follow` required, robots optional; cause field on each orphan (A's pick, 1a 2a)
- [ingest-runner](forks/ingest-runner.md): one script runs the registry and emits literal facts only; Extraction Notes cut; the leaf owns all ingest and triage orphan prose; recordings kept as triage evidence, no paid re-record (A's pick, 1a 2a)
- [wrangler-config](forks/wrangler-config.md): parse with declared smol-toml and jsonc-parser, parse failures become report errors, discovery beside dist, extension default removed (A's pick, 1a 2a)
- [promotion-consumers](forks/promotion-consumers.md): #693 closed as delivered by 25ea36ea5, no leaf (A's pick, 1a)

## Open forks

## Fog

## Off route

- Re-recording the seo-analysis sessions under the new ingest instructions: needs an operator paid-recording grant (none in N1 to N9). Until then the ingest-runner leaf states that the agent calling the script and triage reading its output stay unproven. Recorded for the operator.
- Dead `consumers: []` in `shared-promotion.ts:343` (no reader), the never-refreshed `.spec/schema.md` copy (#693's trigger), and D's unverified doubt that `technical-seo-fix` `consumption-finalize` can write its log: recorded for the operator.
- `validateWrangler` passes a `run_worker_first` array and fails any `main`, even assets-only Workers that keep `_redirects` (C, D, E): no seed, recorded only.
- `LINK_REQUIRED_COLUMNS` requires `Crawlability`, which a 2026-06 crawl lacks (D): no seed, recorded only.
- `admin-client-handover` `archive.ts:30` drops a root `wrangler.toml` (C): recorded only.
- Manual phases close on approval with no evidence check (D, E): belongs to completion-false-stops' class, recorded only.

## Territory map

Merged map with slot attribution: [slots/map-merged.md](slots/map-merged.md). Shared root: rules written in prose for an agent to execute, or hand-copied, instead of living in the one script that runs them (the ingest transform, four copies of the orphan rule). Stocks: zero persisted ingest transforms against one rewrite per run, and recorded sessions that lock prose edits behind paid re-records. Moving ingest into a script takes it out of that loop.

## Pending steps

none

## Mode record

- mode 2026-11-18T17:46:05Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0acc0699-0d3c-4d10-8ed9-ad6b833576fc.jsonl: changed list, full autopilot on, operator words in INTAKE.md (Source: operator door t1xr 2026-11-18T17:46:05Z); handed list completion-false-stops, satellite-build-blockers, consumer-repo-runs, held-files, seo-audit-pipeline; consultants B t28s, C t28t, D t28v, E t28w (door-created, restarted at chart entry); signposts issues/chart/state-field-bugs/forks/signposts.md (A's, reused for this session with the 2026-11-18 changed-list entry)
- mode 2026-11-18T19:24:54Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/52b6f742-9869-4ab5-8914-f4dc16cd9231.jsonl: handover 2026-11-18T19:24:54Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-repo-runs/door-reset.log: handed consumer-repo-runs, held-files, seo-audit-pipeline (completion-false-stops and satellite-build-blockers handed off 2026-11-18); consultants B t29x fw-slot-b, C t29y fw-slot-c, D t29z fw-slot-d, E t2b0 fw-slot-e (door-created, restart at chart entry); signposts issues/chart/state-field-bugs/forks/signposts.md (A's); instructions: full autopilot, A answers signposts and forks, approvals and grants operator-only; hard limits verbatim in INTAKE.md (client repos read-only, no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row, scrubbed synthetic domains in fixtures); do not edit the Buffalo Exterminators repo; systems pass (operator message 4) in every map brief; after each handoff run hc send t1xw naming the leaves so it can start akrogon; #694 #696 #697 #703 #704 #707 are the operator's manual IA and wireframing charts, never charted here; #706 recorded only unless the operator says add 706
- handover 2026-11-18T18:37:31Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/0acc0699-0d3c-4d10-8ed9-ad6b833576fc/scratchpad/handover-2026-11-18T18:37:31Z.log: handed satellite-build-blockers, consumer-repo-runs, held-files, seo-audit-pipeline (completion-false-stops handed off 2026-11-18); consultants B t29j fw-slot-b, C t29k fw-slot-c, D t29m fw-slot-d, E t29n fw-slot-e (door-created, restart at chart entry); signposts issues/chart/state-field-bugs/forks/signposts.md (A's); instructions: full autopilot, A answers signposts and forks, approvals and grants operator-only; hard limits verbatim in INTAKE.md (client repos read-only, no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row, scrubbed synthetic domains in fixtures); do not edit the Buffalo Exterminators repo; systems pass (operator message 4) in every map brief; after each handoff run hc send t1xw naming the leaves so it can start akrogon; #694 #696 #697 #703 #704 #707 are the operator's manual IA and wireframing charts, never charted here; #706 recorded only unless the operator says add 706
- mode 2026-11-18T20:06:21Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ce194825-a07f-49b2-9f7c-0acfabc94890.jsonl: handover 2026-11-18T20:06:21Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/held-files/door-reset.log: handed held-files, seo-audit-pipeline (completion-false-stops, satellite-build-blockers and consumer-repo-runs handed off 2026-11-18); consultants B t2bg fw-slot-b, C t2bh fw-slot-c, D t2bj fw-slot-d, E t2bk fw-slot-e (door-created, restart at chart entry); signposts issues/chart/state-field-bugs/forks/signposts.md (A's); instructions: full autopilot, A answers signposts and forks, approvals and grants operator-only; hard limits verbatim in INTAKE.md (client repos read-only, no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row, scrubbed synthetic domains in fixtures); do not edit the Buffalo Exterminators repo; systems pass (operator message 4) in every map brief; after each handoff run hc send t1xw naming the leaves so it can start akrogon; #694 #696 #697 #703 #704 #707 are the operator's manual IA and wireframing charts, never charted here; #706 recorded only unless the operator says add 706
- mode 2026-11-18T20:50:31Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/42b9da38-f0e8-4e1f-98ca-afee92601cc1.jsonl: handover 2026-11-18T20:50:31Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-audit-pipeline/door-reset.log: handed seo-audit-pipeline (completion-false-stops, satellite-build-blockers, consumer-repo-runs and held-files handed off 2026-11-18); consultants B t2bz fw-slot-b, C t2c0 fw-slot-c, D t2c1 fw-slot-d, E t2c2 fw-slot-e (door-created, restart at chart entry); signposts issues/chart/state-field-bugs/forks/signposts.md (A's); instructions: full autopilot, A answers signposts and forks, approvals and grants operator-only; hard limits verbatim in INTAKE.md (client repos read-only, no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row, scrubbed synthetic domains in fixtures); do not edit the Buffalo Exterminators repo; systems pass (operator message 4) in every map brief; after each handoff run hc send t1xw naming the leaves so it can start akrogon; #694 #696 #697 #703 #704 #707 are the operator's manual IA and wireframing charts, never charted here; #706 recorded only unless the operator says add 706
- mode 2026-11-18T20:51:26Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/cbbeeddf-618e-4955-99db-da81d63382ca.jsonl: continue autopilot (handover 2026-11-18T20:50:31Z)

## Autopilot

- switch-on: INTAKE.md, Source: operator door t1xr 2026-11-18T17:46:05Z
- consultant: B t28s fw-slot-b pi openai/gpt-6.2-astra high; C t28t fw-slot-c agy gemini-4-carbon-high high; D t28v fw-slot-d claude claude-fable-5-2 medium; E t28w fw-slot-e pi meta/muse-wonder-full-1.0-contributor high
- signposts: A, original issues/chart/state-field-bugs/forks/signposts.md
- route: lifecycle
- consultant: restarted for this chart: B t2ch, C t2cj, D t2ck, E t2cm (same recipes); none dropped
- handed off: followed-orphans (issues/open/followed-orphans/, Tamdoma/tamdoma-framework#687), ingest-runner (issues/open/ingest-runner/, #701), wrangler-config (issues/open/wrangler-config/, #700); #693 closed as delivered by 25ea36ea5
- recorded only: destination seeds #682 and #692 match words only and belong to other charts (site-output-signal, pages-wrangler-home); the re-record of the seo-analysis recordings needs an operator paid-recording grant
- friction: `bunx --bun bun@1.3.4` probe refused by the harness classifier, so `Bun.TOML` at the engine floor stays unobserved; the pick avoided native parsers
- friction: chart-usage.ts prints every chart's line, not only this chart's; C (agy) is unmeasured
- usage: chart seo-audit-pipeline - operator wait 43.9 min, operator turns 1; A=106396, B=19419, D=48412, E=44875, C=unmeasured output (outcome partial)

Handed off 2026-11-18
