# Chart: emdash-cache-purge

## Destination

A kit-built EmDash site's cron sweep purges from the default entrypoint, so every cached page carrying a cron-published entry's tags is cleared (#873), and every purge Cloudflare refuses is logged with its tags and errors (#874).

Route: lifecycle

## Forks taken

- [Signposts](forks/signposts.md): operator reply 2026-11-24 (verbatim copy; original in satellite-batch-state)
- [Sweep route](forks/sweep-route.md): A's pick under autopilot, 2026-11-24
- [Refused purge log](forks/refusal-log.md): A's pick under autopilot, 2026-11-24
- [Proofs and split](forks/proof-split.md): A's pick under autopilot, 2026-11-24

## Open forks

- none; map exchange slots/map-{A,B,C}.md, merged slots/map-merged.md, rebuttals slots/map-rebuttal-{B,C}.md

## Fog

None.

## Off route

- Live cache proof sensor (`cache-proof-live.ts` scheduled row reading a rewarmed `/sitemap.xml`, passing only on a MISS-first read, with the admin publish row as positive control; B R1, R2, C rewarm): running it creates a GitHub repo, D1, KV, R2, Builds and Access resources named `probe-*-cache-proof-*`, outside needs row N4 (`akrogon-proof-*` Workers only). Cut at charting (late find, useful outcome kept inside N4: forks/proof-split.md); lands when the operator grants a cache-proof run. Until it runs, a kit-built site turning a cached page MISS after a cron publish, with EmDash's own sweep and provider together, is unproven: P2 proves the platform, the leaf's workerd test the wiring (B final-shape).
- A purge that rejects (`Unable to purge. Internal error.`, seen within 20 s of a deploy) still fails an admin save that already wrote on emdash 1.0.1 (`publish.mjs:67`); upstream fix emdash #3987; unchanged here, the provider passes the rejection through (B R4).
- Purge chunking above Cloudflare's 100 operations per request, and alerting on the refused-purge log: no report; the log shows a refusal.
- `maxAge`/`swr` unchanged at 300 s / 86400 s (closed cache-proof decision, strengthened: expiry is the backstop).
- Upstream offers, recorded only: emdash `createScheduledHandler` purging from a cache-scoped entrypoint; `@astrojs/cloudflare` provider checking `success` without failing committed publishes (PR #18291 throws); Cloudflare developer-platform#163.

## Handoff review

Written and answered by A under full autopilot, 2026-11-24. Tree: standalone issue `emdash-cache-purge`, leaves `scheduled-sweep-purge` and `purge-refusal-log`, repo framework, both sourcing #873 and #874 (one completion owner), no blocked-by. Operator choices: signposts reply 2026-11-24 (carried 3a, 4a, 5a, 8a); needs row N4 used at charting only; no seed-decision fork (#873, #874 hold no decision section). Grants: none; neither leaf runs a live or paid call. Seats: no `slots:` block, not model-sensitive. Live run: none in the leaves; charting runs 1 to 3 on throwaway `akrogon-proof-*` Workers, each deleted with a 404 read-back. Key parts: sweep criterion 1 rests on `ctx.exports.default` RPC from `scheduled` (P2 deployed, B's local workerd run) and `createScheduledHandler`'s single `waitUntil` (code read, @emdash-cms/cloudflare 1.0.1); criterion 2 on today's fetch cases; criterion 3 on the existing kit fixture build check; criterion 4 on the render's test; refusal criteria 1 and 2 on P4's result shape and the exported `collectInvalidationTags`; criterion 3 on the adapter's `name === "cloudflare"` cache switch (code read) and the build check; criterion 4 on the conversion writer and receipt tests. Purge scope itself is P2, never re-proved by a leaf. Cut: the warmed-sitemap live row (Off route, outcome stated unproven). Leaf review: B and C, every Fix applied (offer-hub-end bundler and export receipt owned, empty extra-key set, build harness named, recordings untouched, rejected-purge Off route line). Proofs at 4055186fd7. Destination check: `akrogon pull` 54 open; seeds #873 and #874 are this chart's, no other seed names the purge path; `akrogon preflight` exit 0; no slug collision in open or closed. Presence check: both drafts `[]`. Usage: "chart emdash-cache-purge - operator wait 34.5 min, operator turns 2; A=83463, B=71451, C=unmeasured output", outcome partial. Answer: approved as written.

## Pending steps

None.

## Mode record

- mode 2026-11-24T17:25:26Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0855e513-4cc4-4cc3-8d42-34a5d98425de.jsonl: on full autopilot (changed list after every first-list chart was handed off; signposts: operator, carried); handed outcome-dir-output, emdash-cache-purge, browser-gate-cost, humanizer-occurrence-count; consultants B t3f1 claude claude-fable-5-2 high, C t3f2 agy gemini-4-neon-high high; switch-on INTAKE.md "## Source: operator door message 2026-11-24 (changed list, switch-on)"
- mode 2026-11-24T17:25:26Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0855e513-4cc4-4cc3-8d42-34a5d98425de.jsonl: handover 2026-11-24T17:25:26Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/outcome-dir-output/door-reset.log: handed outcome-dir-output, emdash-cache-purge, browser-gate-cost, humanizer-occurrence-count; consultants B t3f1 (fw-slot-b, claude/claude-fable-5-2/high), C t3f2 (fw-slot-c, agy/gemini-4-neon-high/high), restart them on chart entry; signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-batch-state/forks/signposts.md; instructions: "yeah, so we need to chart all of that" and "1a | 2a | 3a - you have it in the .env | 4a" (operator, 2026-11-24, scope: the four handed charts this session, recorded in the signposts original "Changed list 2026-11-24"; N4 Cloudflare live proofs on the normal account via the framework .env keys, throwaway Workers akrogon-proof-* only, deleted after each proof), "and restart the two consultants in this tab. The panes are still there." (operator, 2026-11-24, scope: consultant restarts this session), signposts reply "1a | 2a | 3a | 4a | 5a | 6a | 6a | 8a | N1 no | n2 skip" (operator, 2026-11-24, scope: every chart of this session, recorded in forks/signposts.md); carried: paid launches through akrogon run-check under standing 3b, browser-gate-cost N1 read as covered by standing 3b (door's reading); leave the halt-record state.yaml error alone (operator, 2026-11-24)
- mode 2026-11-24T17:49:10Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/42352d76-54f3-427c-8033-da1f8655ca00.jsonl: handover 2026-11-24T17:49:10Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cache-purge/door-reset.log: handed emdash-cache-purge, browser-gate-cost, humanizer-occurrence-count; consultants B t3fq (fw-slot-b, claude/claude-fable-5-2/high), C t3fr (fw-slot-c, agy/gemini-4-neon-high/high), restart them on chart entry; signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-batch-state/forks/signposts.md; instructions: "yeah, so we need to chart all of that" and "1a | 2a | 3a - you have it in the .env | 4a" (operator, 2026-11-24, scope: the four handed charts this session, recorded in the signposts original "Changed list 2026-11-24"; N4 Cloudflare live proofs on the normal account via the framework .env keys, throwaway Workers akrogon-proof-* only, deleted after each proof), "and restart the two consultants in this tab. The panes are still there." (operator, 2026-11-24, scope: consultant restarts this session), signposts reply "1a | 2a | 3a | 4a | 5a | 6a | 6a | 8a | N1 no | n2 skip" (operator, 2026-11-24, scope: every chart of this session, recorded in forks/signposts.md); carried: paid launches through akrogon run-check under standing 3b, browser-gate-cost N1 read as covered by standing 3b (door's reading); leave the halt-record state.yaml error alone (operator, 2026-11-24)
- mode 2026-11-24T17:50:05Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/cd9c7429-c35d-4796-9efa-23c2b7603ff3.jsonl: continue autopilot (handover 2026-11-24T17:49:10Z)

## Autopilot

- breach: none observed
- switch-on: INTAKE.md "## Source: operator door message 2026-11-24 (changed list, switch-on)"
- consultant: B t3g0 (fw-slot-b, claude/claude-fable-5-2/high), C t3g1 (fw-slot-c, agy/gemini-4-neon-high/high), door-created, restarted on chart entry 2026-11-24
- signposts: operator (carried; changed list 2026-11-24) — original in issues/chart/satellite-batch-state/forks/signposts.md
- route: lifecycle
- handed off: issues/open/emdash-cache-purge/scheduled-sweep-purge, issues/open/emdash-cache-purge/purge-refusal-log (akrogon status: both plan.synthesis; dispatch waits for the operator's watcher, which the door cannot check)
- recorded only: upstream offers emdash createScheduledHandler, Astro PR #18291, Cloudflare developer-platform#163 (Off route)
- usage: emdash-cache-purge - operator wait 35.8 min, operator turns 2; A=90403, B=71451, C=unmeasured output (outcome partial), USAGE.md
- friction: cron triggers on a new Worker started 9 minutes after deploy, so the first two P2 runs saw no cron event; run 3 waited up to 20 minutes
- late find: the live cache proof needs resources outside N4; its row is cut to Off route with the outcome stated unproven, chart not parked

Handed off 2026-11-24
