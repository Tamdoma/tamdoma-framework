# Brief U2: Hub check, mode, handoff and log schemas, deploy SKILL

## 1. Goal

Add join-mode detection and its schemas: hub liveness proof plus offer_slug plumbing. Covers plan D1, D2 and AC1-AC3.

## 2. Numbered acceptance criteria

1. New `.claude/skills/dev-cf-workers-deploy/scripts/libraries/hub-check.ts` exports `runHubCheck(config, account, cfClient, githubClient): Promise<HubCheckResult>` and `deployModeFor(config | null, hubCheck | null): 'create' | 'join'` throwing `HUB_CHECK_FAILED` on a recorded hub that fails.
2. `runHubCheck` passes only when deploy.yaml records repo, worker.name, >=1 custom_domains, and `go_live.completed_at`; GitHub returns the recorded repo id; `listWorkerScripts` lists the Worker; `listWorkerDomains` attaches every recorded domain to that Worker via `service`; every `liveness_routes` path returns 200 on every custom domain. Writes `hub-check.json` with each part result. `durability_model` never counts as evidence.
3. `deployModeFor`: null or missing-hub config means create; recorded hub plus passing check means join; recorded hub plus failing check throws. Missing receipt or evidence file never selects create.
4. `deploy-handoff.schema.json` accepts optional `offer_slug` (string) on prep, bring_up, go_live. Absent runs today's create flow.
5. `deploy-log.schema.json` accepts join shapes: prep (offer slug, candidate sha, prep_at, hub-check path, gate path, branch-head-read flag), bring_up (deployment id, prep_at, candidate sha, route statuses, correlation-limit note), go_live (route statuses).
6. `dev-cf-workers-deploy/SKILL.md` documents `offer_slug` input and the join rule in one short section.
7. No existing test breaks from the schema widening.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (ProjectDeployConfig, U1 output)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (listDeployments, listWorkerDomains from U1)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/github-rest.ts` (getBranchHead, getRepo from U1)
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` (copy optional-field pattern)
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` (inputs section to extend)

## 4. Change list and needed interfaces

Prerequisites: U1 landed (halt codes, REST methods, contracts, project schema).
Owns: `scripts/libraries/hub-check.ts`, `data/deploy-handoff.schema.json`, `data/deploy-log.schema.json`, `SKILL.md` (deploy). No other file, not `deploy-core.test.ts`.
Consumes: U1 `getBranchHead`, `listDeployments`, `listWorkerDomains`, `live_commit_*`/`completed_at` types. Produces: mode rule U4 branches on.

Interfaces:
- `HubCheckResult = { pass: boolean; parts: Record<string, { pass: boolean; detail: string }>; checkedAt: string }`; parts: `recorded_hub`, `github_repo`, `worker_script`, `worker_domains`, `liveness_routes`.
- `deployModeFor(config: ProjectDeployConfig | null, hubCheck: HubCheckResult | null): 'create' | 'join'`.
- `offer_slug`: `{"type":"string","minLength":1,"pattern":"^[a-z0-9-]+$"}` optional on the three actions.
- Liveness check: plain `fetch` GET per route per domain, 200 required; record status per URL.

## 5. Do-not, reasons and exceptions

- Do not branch deploy-core; U4 owns it. Reason: independent picks. Exception: none.
- Do not read receipts or evidence files to pick mode. Reason: locked rule, never fallback. Exception: none.
- Do not treat `durability_model` as go-live proof. Reason: locked design. Exception: none.
- Do not edit `deploy-core.test.ts`; U9 owns it. Reason: single-writer. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in owned paths for the reasons above; any scope or interface change needs a revised brief from A.

## 6. Ordered steps

1. `hub-check.ts` for criteria 1-3: `deployModeFor` first (pure, three outcomes), then `runHubCheck` per-part checks plus json writer. Derive part names and failure messages before code.
2. `deploy-handoff.schema.json` for criterion 4: optional `offer_slug` on three actions.
3. `deploy-log.schema.json` for criterion 5: join evidence shapes.
4. `SKILL.md` for criterion 6: short input plus rule paragraph.
5. Verify criterion 7 by running existing deploy tests untouched.
6. Run section 7 command.

Advisory size: about 4 files and under 16 turns.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from worker worktree root after `bun install` if needed. Only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold, section 7 passes, one commit holds only owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
