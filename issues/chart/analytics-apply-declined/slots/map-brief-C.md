# Opening map brief, slot C (consultant)

You are slot C, a charting consultant for the chart-issues door run by slot A. Work blind: do not read any other slot's map. Do not edit the repository, do not write chart files, do not run akrogon state-changing commands. Read-only inspection and web research are allowed.

## Intake
33 uncharted GitHub seeds (mirrored, unverified reports) in the registered repo `framework` at /home/ivan/Work/infra/tamdoma/framework:
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/176-dev-cf-workers-deploy-prep-rejects.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/177-deploy-registry-missing-workers-dev.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/178-static-bring-up-does-not-verify-the.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/179-analytics-preflight-requires-a-business.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/180-analytics-execute-handoff-requires-api.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/181-gate-args-deliverable-dir-and-log-path.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/183-dev-cf-workers-deploy-has-no-route-to.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/184-test-audit-satellite-network-check.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/185-dev-cf-pages-deploy-preflight-calls.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/186-dev-build-emdash-convert-cannot-handle.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/188-write-satellite-publish-cadence-cannot.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/190-framework-verify-core-is-permanently-red.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/191-browser-path-policy-blocks-the-blepsis.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/192-effort-dispatch-guard-blocks-admin.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/193-satellite-sites-deploy-with-every.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/194-frozen-0-3-0-satellite-networks-cannot.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/195-consumer-bug-fixes-in-placeholder-hook.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/196-admin-emdash-fleet-backup-fails-for.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/197-admin-emdash-fleet-backup-and-restore.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/198-admin-emdash-fleet-schedule-install.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/200-admin-emdash-fleet-backup-and-health.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/201-no-build-check-catches-internal-links.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/202-remote-cdn-images-shopify-bypass-the.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/203-card-components-make-only-the-small-cta.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/204-ecommerce-website-blueprint-has-no-phone.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/205-ecommerce-info-gathering-and-content.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/206-browser-core-tabs-run-hidden-so.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/207-akrogon-merges-bounce-back-to-check-fix.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/208-parallel-verify-lanes-race-on-test-files.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/209-a-red-framework-verify-run-takes-as-long.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/210-merge-turn-runs-parity-contracts-and.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/211-framework-verify-has-no-runtime-budget.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/212-pre-merge-checks-omit-lint-typechecks.md

## Live surfaces
Repo root /home/ivan/Work/infra/tamdoma/framework. Grounding index: /home/ivan/Work/infra/tamdoma/framework/docs/reference-index.md. Lessons: /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md. Lifecycle config: /home/ivan/Work/infra/tamdoma/framework/issues/config.yaml and `akrogon config`.

## Existing locks and related charts
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-speed (owns Tamdoma/tamdoma-framework#199, framework:verify speed), /home/ivan/Work/infra/tamdoma/framework/issues/chart/bun-spawnsync-stall. Relevant to #207-#212.
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/client-voice-writing/CHART.md "Off route" ruled #188 (satellite publish cadence) and #191 (browser-path-policy vs blepsis install) out of that chart. Operator 2026-10-07 on #191: "2a", workaround "the operator runs the install in their own shell".
- Existing charts in /home/ivan/Work/infra/tamdoma/framework/issues/chart/ and leaves in /home/ivan/Work/infra/tamdoma/framework/issues/open, issues/closed, issues/parked may already cover parts. Name any overlap you find with path.

## Task
Produce an independent territory map:
1. Verify each seed against the live code: still real, already fixed, or partly fixed. Cite path:line.
2. Propose destinations (one chart per destination): which seeds group together and why. Only an actual dependency orders work; file overlap does not.
3. Per destination: the material forks (decisions an implementer cannot guess), practitioner questions, pitfalls over the work's lifetime, and what each option could break or invite later.
4. Flag seeds that are duplicates, out of this repo's scope (e.g. belong to akrogon at /home/ivan/Work/infra/akrogon), or need a human-only prerequisite.
5. Evidence lines carry tier (operator, practitioner, better-than-training, model-knowledge), source and date.

Keep it compact: notes, not prose.

## Return
Write your map to exactly: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/dec5b539-0862-43c9-9541-1d91de24cb20/scratchpad/open/map-C.md
