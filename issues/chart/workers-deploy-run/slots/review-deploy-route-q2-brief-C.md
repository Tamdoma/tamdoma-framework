# Focused check brief, slot C: review deploy route, reshaped Q2

You are slot C. Q1 is settled: add `review-deploy: [phases/review-deploy]` and state `route: review-deploy` in both blueprint review dispatches. Q2 asks whether a request whose route and `deploy_action` disagree (e.g. `route: bring-up`, `deploy_action: review_deploy`) should be refused. Q2 was answered "skip" on a false premise: shared-contracts step-checks Taken 4a says "`deploy_action` pinning stays with workers-deploy-run review-deploy-route" (/home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/step-checks.md), so no other chart plans it.

Read: /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/forks/review-deploy-route.md (Findings and Taken) and the code it cites. Reshaped options:
- 2a skip: mismatch is safe (bring-up runner halts `INVALID_HANDOFF`, or review runner runs with runner-checked inputs, `deploy-core.ts:159-214`), no check anywhere.
- 2b one startup sentence in dev-cf-workers-deploy SKILL.md pairing routes with actions, halting `INVALID_HANDOFF` (agent-enforced).
- 2c pin each phase doc's `deploy_action` enum to its own value (`prep/emit-deploy-config.md`, `phases/bring-up.md`, `phases/go-live.md` narrowed; `phases/review-deploy.md` gains `deploy_action: [review_deploy]`), so the existing admission enum check (`validate-handoff-schema.ts:972-976`) refuses a mismatch in code. Known cost: route `default` flattens prep, bring-up and go-live inputs (`validate-handoff-schema.ts:1319-1339`), so every `default` request becomes invalid; no blueprint uses `default`, two tests do (`.claude/hooks/tests/validate-handoff-schema.test.ts:2813-2816,2829-2836`).

Return only: your pick with reason and cost, anything wrong or missing in the options above (especially what 2c breaks: `default` callers, variants, join mode, the shared step-checks 1a manifest change, other skills reading these docs), with path:line evidence read today. Keep it short.

Return path (write exactly here): /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/slots/review-deploy-route-q2-C.md
