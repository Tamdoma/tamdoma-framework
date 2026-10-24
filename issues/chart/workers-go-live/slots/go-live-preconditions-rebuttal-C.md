# Rebuttal: go-live-preconditions (slot C)

## Q1

none

## Q2

One timing correction to "read the EmDash file from git at the commit Workers Builds builds." That commit does not exist at preflight. `attachEmdashGoLiveConfig` creates it during attach, after DNS deletion, touching only the Wrangler config. The preflight read can only use HEAD, which works because the later exact-files commit cannot change `src/emdash/csp-policy.json`. The handoff should say HEAD, or require a re-read at the attach commit before the served compare. Evidence: better-than-training, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`attachEmdashGoLiveConfig`, `commitExactFiles` limited to `WRANGLER_CONFIG_NAME`), inspected 2026-10-21.

Rest: none.

## Q3

Disagree with 3c (B's workers.dev served-CSP gate after review-off, before DNS deletion). B's placement does answer the review-overlay case for static sites. It does not answer the EmDash case. The EmDash go-live build is triggered inside attach, so any workers.dev fetch before attach reads the previous deployment. New expected policy text compared against old served text falsely halts the go-live whose build would serve the new text. Evidence: better-than-training, `deploy-core.ts` (`attachEmdashGoLiveConfig` writes config, commits, pushes, then triggers and polls the build), inspected 2026-10-21. Practitioner: the failing shape in #352 is exactly this remotely built EmDash path, `issues/chart/workers-go-live/INTAKE.md`, run 2026-10-21.

Rest, including B's added local-only halts (EmDash `production_trigger_uuid`, static Wrangler version) and no DNS-restore widening: none.

## Live proof

Disagree that a disposable remote-built EmDash Worker and zone are required before handoff. It would prove Cloudflare serves the headers a Worker sets. The parts this change owns are local and already testable locally. The wrapper applying the committed policy is covered by `dev-build-astro/test/emdash-kit/worker-response.test.ts`, and `deploy-core.test.ts` already forces go-live halts with fake Cloudflare clients, which covers recording the deployed SHA after a post-attach failure. Evidence: better-than-training, both test files under `.claude/skills/`, inspected 2026-10-21.

## Where slots differ, point 3, and Open

none
