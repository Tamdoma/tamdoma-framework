# Brief U4: Deploy-core join branches plus create go-live recording

## 1. Goal

Wire join mode into prep, bring_up, go_live and record live-commit evidence. Covers plan D2, D4, D5, D6 and AC2, AC8-AC11.

## 2. Numbered acceptance criteria

1. `runPrep`, `runBringUp`, `runGoLive` in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` branch once on `deployModeFor`; join uses new `runJoinPrep`, `runJoinBringUp`, `runJoinGoLive`. Join never calls `projectConfigFromPrep` or `wranglerConfigFromProject`.
2. Join prep runs hub check, intake-artifact check (halt `FORM_INTAKE_MISSING` naming each missing `/.spec/shared/business/integrations/offers/<slug>/form-access-key.txt`), then gate; records offer slug, candidate HEAD sha, `prep_at`; writes neither `wrangler.jsonc` nor hub fields; stops at push checkpoint. When `live_commit_sha` is absent, reads branch head via `getBranchHead` and records it as live commit.
3. Join bring_up makes no `wrangler deploy`, no repo/trigger call, no `triggerBuild`; halts `JOIN_HEAD_MOVED` when branch head differs from candidate sha; polls `listDeployments` for `created_on` after `prep_at`; checks new plus running routes for 200 on the custom domain; records candidate sha as `live_commit_sha` with deployment id and `prep_at`; evidence states the manual-deploy correlation limit; timeout fails with last deployment list.
4. Join go-live makes no DNS, certificate, custom-domain, or redirect call; checks new plus running routes on each custom domain; writes `workers-go-live.json` with per-route status; writes `go_live.completed_at` only when all pass.
5. Create go-live writes `go_live.completed_at` and `live_commit_sha` after `assertReadyCustomDomain`: review-off `commit_sha` when review-off ran, else bring_up value. Create bring_up records `live_commit_sha`/`live_commit_at`.
6. Absent `offer_slug` runs today's create flow unchanged.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (runPrep l.1161, runBringUp l.1519, runGoLive l.1789, assertReadyCustomDomain l.1911, commit_sha l.1750)
- U1 `contracts.ts` (live_commit fields, owned regions)
- U2 `scripts/libraries/hub-check.ts` (runHubCheck, deployModeFor)
- U3 `scripts/libraries/unchanged-output.ts` (buildAtCommit, captureSite, compareSites)
- Design Leaf architecture deploy-core bullet (copied into section 4)

## 4. Change list and needed interfaces

Prerequisites: U1, U2, U3 landed.
Owns: `scripts/deploy-core.ts` only. Not schemas, not tests.
Consumes: U1 REST methods and types, U2 mode rule and evidence schemas, U3 gate. Produces: join runtime U9 tests.

Interfaces:
- Mode: read `offer_slug` from handoff inputs plus recorded hub from project config; call `deployModeFor`.
- Join prep evidence: `{ offer_slug, candidate_sha, prep_at, hub_check_path, gate_result_path, branch_head_read: boolean }`.
- Join bring_up evidence: `{ deployment_id, prep_at, candidate_sha, route_statuses, correlation_limit_note }`.
- Join go-live: `workers-go-live.json` per-route statuses; `completed_at` ISO time.
- Route lists: new-offer routes from `offers.yaml` plus running-offer routes from existing entries.

## 5. Do-not, reasons and exceptions

- Do not add a new public deploy action. Reason: join is a mode. Exception: none.
- Do not call Builds trigger, build-status, or build-variable APIs in join. Reason: locked exclusion. Exception: none.
- Do not read env values for forms. Reason: key_env is a declared name. Exception: none.
- Do not edit tests or schemas; U9 and U1/U2 own them. Reason: single-writer and landed prereqs. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in deploy-core.ts for the reasons above; any scope or interface change needs a revised brief from A.

## 6. Ordered steps

1. Branch wiring for criteria 1 and 6: one mode check per runner, create path untouched. Verify absent offer_slug diff is nil.
2. `runJoinPrep` for criterion 2: hub check, intake check, gate, evidence, branch-head fallback.
3. `runJoinBringUp` for criterion 3: head gate, deployments poll, route checks, evidence with limit note.
4. `runJoinGoLive` for criterion 4: route checks, json, gated completed_at.
5. Create recording for criterion 5: bring_up plus go-live writes.
6. Run section 7 command.

Advisory size: about 1 large file and under 16 turns.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from worker worktree root after `bun install` if needed. Only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, section 7 passes, one commit holds only deploy-core.ts.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
