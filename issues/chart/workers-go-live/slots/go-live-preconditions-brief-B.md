# Fork notes brief: go-live-preconditions (slot B)

You are consultant slot B for the chart door. Work independently. Do not read other slots' files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-go-live/slots/ and do not read /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-go-live/forks/.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. Code under study is the subject of the work and may be read in full.

## Context

- Intake (reports #351 and #352 verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-go-live/INTAKE.md
- Live surfaces: .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts (`runGoLive`, `assertConfigSyncSmokeSettled`, `readPublishedCspHeader`, `verifyServedCsp`, `shouldRestoreAfter`, `attachEmdashGoLiveConfig`, `turnReviewModeOff`), .claude/skills/dev-cf-workers-deploy/SKILL.md (invariants), .claude/skills/dev-build-emdash/subroutines/convert.md, .claude/skills/_shared/libraries/csp/scripts/write-policy.ts, .claude/hooks/infrastructure/published-build.ts
- Related locks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/csp-authority/forks/csp-owner.md (Taken), /home/ivan/Work/infra/tamdoma/framework/issues/closed/csp-authority/csp-effective-policy-check/design.md (Binding decisions)

## Fork

## Question

Q1. When `go_live` runs as a dry run (`dry_run: true`) or unconfirmed plan, and `go_live.config_sync_smoke` is missing or stale, what should it do? Options seen so far: halt `CONFIG_SYNC_SMOKE_REQUIRED` exactly as the confirmed run does (drop the `dryRun` early return in `assertConfigSyncSmokeSettled` and the `if (confirmed)` guard at its call); pass but list it as a blocker in the dry-run evidence; collect every missing precondition into one list and halt once.

Q2. For a site whose production build runs remotely in Cloudflare Workers Builds (EmDash today), where does go-live read the expected CSP it compares the served header against? Options seen so far: per runtime, EmDash reads `header` from the committed `src/emdash/csp-policy.json` (the file its Worker imports and serves) and static keeps `.build-published.json`; one source for both runtimes, the `/*` CSP line of committed `public/_headers`; a `.build-published.json` written from the remote build; skip the compare with a recorded reason when the identity is absent.

Q3. Which go-live reads must move before the first external mutation (review-mode-off, DNS deletes, attach), so a confirmed run cannot halt on them after cutover? Options seen so far: only the expected-CSP read (presence and parse), also run in dry runs; that plus a served-CSP compare on workers.dev before attach (would catch a site that serves `Content-Security-Policy-Report-Only`, which `verifyServedCsp` reads as no policy and would halt `GO_LIVE_CSP_MISMATCH` after attach); that plus recording `live_commit_sha` and evidence for every post-attach halt.

### Carries

- csp-authority csp-owner Taken (operator 2026-10-06): the go-live check reads the built and served policy of the completed-build identity; EmDash headers are included or explicitly excluded; Worker-generated responses get an explicit header path. [forks/csp-owner.md](../../csp-authority/forks/csp-owner.md)
- csp-effective-policy-check design (closed): a missing or wrong published build root is a named input or build error, with no fallback to project root, deliverable_dir or a previous phase. `issues/closed/csp-authority/csp-effective-policy-check/design.md` Binding decisions.
- dev-cf-workers-deploy SKILL.md invariants: dry run performs zero external mutation; non-dry-run `go_live` requires recorded config-sync smoke before external mutation; only non-dry-run `bring_up` records smoke.
- dev-build-emdash convert.md: conversion copies the build owner's `csp-policy.json` byte-equal to `src/emdash/csp-policy.json`; the Worker response wrapper applies that CSP as `Content-Security-Policy` on every response it generates.
- Opening map: #352 holds at main bdf91be0b (A,B,C); expected-CSP source for remote builds and no new reads after attach (A,B,C). [map-merged](../../handback-offer-withdrawn/slots/map-merged.md)

## Task

Write blind notes per question (Q1, Q2, Q3) with five parts each: your pick with reason and cost; each rejected option with reason; evidence with tier (operator, practitioner, better-than-training, model-knowledge), source path or URL and date; pitfalls with what removes each; any question you would ask that the fork does not ask. Also say whether any option needs a live Cloudflare call (disposable Worker or zone) to prove before handoff. Inspect code yourself. Keep it compact.

## Return

Write your notes to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-go-live/slots/go-live-preconditions-B.md
