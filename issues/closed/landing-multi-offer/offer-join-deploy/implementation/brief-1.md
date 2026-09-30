# Brief U1: Deploy foundations (halt codes, REST clients, contracts, project schema)

## 1. Goal

Add the shared deploy types and REST reads that hub check and join branches need. Covers plan D1 (halt codes), D3, D7.

## 2. Numbered acceptance criteria

1. `halt-codes.ts` HALT_CODES includes `HUB_CHECK_FAILED`, `JOIN_HEAD_MOVED`, `FORM_INTAKE_MISSING`, `UNCHANGED_OUTPUT_FAILED`, and `HaltCode` type covers them.
2. `github-rest.ts` `GithubRestClient` gains `getBranchHead(owner, name, branch): Promise<string>` calling `GET /repos/{owner}/{repo}/branches/{branch}` and returning `commit.sha`. Uses existing `request` helper, `encodeURIComponent` on each segment, same retry and dry-run pattern as `getRepo`.
3. `cf-rest.ts` `CfRestClient` gains `listDeployments(scriptName): Promise<Array<{ id: string; created_on: string }>>` for `GET /accounts/{id}/workers/scripts/{name}/deployments` and `listWorkerDomains(): Promise<Array<{ hostname: string; service: string }>>` for `GET /accounts/{id}/workers/domains`. Uses existing `request` helper and `accountBase`.
4. `contracts.ts` `ProjectDeployConfig` gains top-level `live_commit_sha?: string`, `live_commit_at?: string` (ISO time), and `go_live.completed_at?: string`. `PROJECT_DEPLOY_OWNED_REGIONS` adds `live_commit_sha`, `live_commit_at`, `go_live.completed_at` entries with correct paths, presence optional, owner bring_up, writers covering bring_up and go_live. Existing `owned-region manifest` test still passes or is updated to match.
5. `project-deploy.schema.json` accepts the same three fields with matching types; `additionalProperties: false` still holds elsewhere.
6. Existing deploy tests pass unchanged (no behavior change yet).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/github-rest.ts` (copy `getRepo` request pattern)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (copy `attachCustomDomain` l.296 and `listWorkerScripts` request pattern)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (PROJECT_DEPLOY_OWNED_REGIONS l.94)
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- Plan D1, D3, D7 in leaf `plan.md` (binding facts copied into section 4)

## 4. Change list and needed interfaces

Prerequisites: none. This unit lands first.
Owns: the 5 paths in criteria 1-5. No other file.
Consumes: nothing. Produces: types and clients for U2 (hub check) and U4 (deploy-core).

Interfaces:
- `getBranchHead(owner: string, name: string, branch: string): Promise<string>` returns `commit.sha` string.
- `listDeployments(scriptName: string): Promise<Array<{ id: string; created_on: string }>>`; keep extra response fields out of the type.
- `listWorkerDomains(): Promise<Array<{ hostname: string; service: string }>>`; hub check matches `hostname` to recorded domains and `service` to recorded Worker name.
- `ProjectDeployConfig.live_commit_sha?: string; live_commit_at?: string; go_live.completed_at?: string`.
- Owned regions: `live_commit_sha` path `["live_commit_sha"]`, `live_commit_at` path `["live_commit_at"]`, `go_live.completed_at` path `["go_live","completed_at"]`; presence optional.

Shared test resource: none. Do not edit `deploy-core.test.ts` (single-writer U9 owns it).

## 5. Do-not, reasons and exceptions

- Do not add `hub-check.ts`, `unchanged-output.ts`, or deploy-core branches; U2/U3/U4 own them. Reason: independent cherry-picks. Exception: none.
- Do not change `durability_model` semantics or make it evidence; plan D1 forbids it. Reason: locked design. Exception: none.
- Do not widen REST return types with unneeded fields; keep smallest shape hub check needs. Reason: ponytail. Exception: a required field the API actually returns under a different name, with evidence pasted.
- Do not edit schemas beyond the three fields. Reason: minimal diff. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in the 5 owned paths for the reasons above; any scope or interface change needs a revised brief from A.

## 6. Ordered steps

1. `halt-codes.ts` for criterion 1: add the 4 codes to HALT_CODES. No test needed (trivial list).
2. `github-rest.ts` for criterion 2: add `getBranchHead` copying `getRepo` structure. Verify by reading the diff and running existing github-related tests.
3. `cf-rest.ts` for criterion 3: add the two methods copying `listWorkerScripts` request shape. Verify with typecheck.
4. `contracts.ts` for criterion 4: extend the type and owned regions. Update any exhaustive region test expectation in place only if it names regions explicitly (this file's own test, not deploy-core.test.ts).
5. `project-deploy.schema.json` for criterion 5: add the three optional properties.
6. Run section 7 command plus `bun run hooks:typecheck` for a quick signal (report both, section 7 is the gate).

Advisory size: about 5 files and under 20 turns, at least four turns per file.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from the worker worktree root after `bun install` if `node_modules` is absent. This is the only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, section 7 command passes, and the worker worktree has one commit with only the 5 owned paths.

Report the commit ID, pasted section 7 output, and any typecheck output. Name limitations explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
