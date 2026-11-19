# Chart: consumer-repo-runs

## Destination

In a consumer repo, `framework:verify` runs no check that needs framework git history (#690), and `framework:update` lands on a site that lives at the repo root with its own `wrangler`, while the pages deploy keeps its pinned 4.54.0 in a framework-owned tool folder (#692). Destination repo: framework. Two independent leaves.

Route: lifecycle

## Forks taken

- [verify-history](forks/verify-history.md): A's `1a 2a 3a 4a`: delete the finding-records base comparison, skip the schema gate in a marked consumer with no base, delete the content-batch base/head replay and commit its manifests as fixtures, leave getting-started.md to N4.
- [pages-wrangler-home](forks/pages-wrangler-home.md): A's `1a 2a 3a`: wrangler 4.54.0 moves to `.claude/tools/pages-wrangler/`, the root drops it, pages preflight names the install command, the update skill names the recovery for a removed root dependency.
- [signposts](forks/signposts.md): session signposts (copy).

## Open forks

## Fog

## Off route

- Consumers stop running `framework:verify`, and `getting-started.md:78`: operator row N4 in chart mirrored-seeds-617-630.
- `internal-gate-proof-resume.test.ts` `HEAD^`: not reproduced in a real consumer shape (signpost 6a).
- Refusal lines printed twice (`failBoth` writes stdout and stderr): outside the intake.
- Other root names a root site shares with the release (`astro`, `@astrojs/sitemap`): no report; whether root sites are a supported layout has no recorded answer.

## Territory map

Merged map with slot attribution: [slots/map-merged.md](slots/map-merged.md). Stocks: git-base checks in `framework:verify` with no outflow, and 46 framework dependency names plus 220 script names at every consumer root. Removing the history reads and the spawned-only root tool ends both inflows for these reports.

## Pending steps

none

## Mode record

- mode 2026-11-18T17:46:05Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0acc0699-0d3c-4d10-8ed9-ad6b833576fc.jsonl: changed list, full autopilot on, operator words in INTAKE.md (Source: operator door t1xr 2026-11-18T17:46:05Z); handed list completion-false-stops, satellite-build-blockers, consumer-repo-runs, held-files, seo-audit-pipeline; consultants B t28s, C t28t, D t28v, E t28w (door-created, restarted at chart entry); signposts issues/chart/state-field-bugs/forks/signposts.md (A's, reused for this session with the 2026-11-18 changed-list entry)
- mode 2026-11-18T19:24:54Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/52b6f742-9869-4ab5-8914-f4dc16cd9231.jsonl: handover 2026-11-18T19:24:54Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-repo-runs/door-reset.log: handed consumer-repo-runs, held-files, seo-audit-pipeline (completion-false-stops and satellite-build-blockers handed off 2026-11-18); consultants B t29x fw-slot-b, C t29y fw-slot-c, D t29z fw-slot-d, E t2b0 fw-slot-e (door-created, restart at chart entry); signposts issues/chart/state-field-bugs/forks/signposts.md (A's); instructions: full autopilot, A answers signposts and forks, approvals and grants operator-only; hard limits verbatim in INTAKE.md (client repos read-only, no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row, scrubbed synthetic domains in fixtures); do not edit the Buffalo Exterminators repo; systems pass (operator message 4) in every map brief; after each handoff run hc send t1xw naming the leaves so it can start akrogon; #694 #696 #697 #703 #704 #707 are the operator's manual IA and wireframing charts, never charted here; #706 recorded only unless the operator says add 706
- handover 2026-11-18T18:37:31Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/0acc0699-0d3c-4d10-8ed9-ad6b833576fc/scratchpad/handover-2026-11-18T18:37:31Z.log: handed satellite-build-blockers, consumer-repo-runs, held-files, seo-audit-pipeline (completion-false-stops handed off 2026-11-18); consultants B t29j fw-slot-b, C t29k fw-slot-c, D t29m fw-slot-d, E t29n fw-slot-e (door-created, restart at chart entry); signposts issues/chart/state-field-bugs/forks/signposts.md (A's); instructions: full autopilot, A answers signposts and forks, approvals and grants operator-only; hard limits verbatim in INTAKE.md (client repos read-only, no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row, scrubbed synthetic domains in fixtures); do not edit the Buffalo Exterminators repo; systems pass (operator message 4) in every map brief; after each handoff run hc send t1xw naming the leaves so it can start akrogon; #694 #696 #697 #703 #704 #707 are the operator's manual IA and wireframing charts, never charted here; #706 recorded only unless the operator says add 706
- mode 2026-11-18T19:26:30Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ce194825-a07f-49b2-9f7c-0acfabc94890.jsonl: continue autopilot (handover 2026-11-18T19:24:54Z)

## Autopilot

- switch-on: INTAKE.md, Source: operator door t1xr 2026-11-18T17:46:05Z
- consultant: B t28s fw-slot-b pi openai/gpt-6.2-astra high; C t28t fw-slot-c agy gemini-4-carbon-high high; D t28v fw-slot-d claude claude-fable-5-2 medium; E t28w fw-slot-e pi meta/muse-wonder-full-1.0-contributor high
- signposts: A, original issues/chart/state-field-bugs/forks/signposts.md
- route: lifecycle
- consultant: restarted for this chart: B t2bg, C t2bh, D t2bj, E t2bk (same recipes); none dropped
- picks: verify-history `1a 2a 3a 4a`, pages-wrangler-home `1a 2a 3a`, all A's; final-shape and leaf-review corrections recorded in each fork; standing dissents E (1b re-kind check), D and E (2a scope), C and D (updater install step)
- recorded for the operator: A reads the 2026-10-10 schema-gate lock as scoped to framework producer runs (forks/verify-history.md 2a)
- leaves: issues/open/verify-history-free (#690), issues/open/pages-wrangler-home (#692), independent

Handed off 2026-11-18
