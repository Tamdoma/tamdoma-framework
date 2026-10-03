# Brief-5: live proofs, fixture capture, cleanup

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-access-gate-u5 (spawn cwd; commit only this chunk there).

## 1. Goal

Prove the gate against real Cloudflare state and leave nothing behind. Plan criteria 2, 3, 5, D9, D11, restart boundaries RB1-RB4.

## 2. Numbered acceptance criteria

1. Precondition: `zoneByName("tamdoma.ai")` resolves in the TAMDOMA account (else stop and report to A as mismatch; human owns the zone).
2. Throwaway project `/tmp/emdash-gate-proof-<date>/` holds a one-file worker answering 200 `gate-proof-ok` on every path plus project-local wrangler 4.143.1; `emdash-gate-proof` is deployed via `createWranglerRunner`, and the workers.dev URL is parsed from deploy stdout (stop and report if absent).
3. Criterion 2: `run-access-gate.ts check --plan worker` proves anonymous 302s on `/`, `/_emdash/admin/setup`, `POST /_emdash/api/setup/admin`, authed `GET /` 200, then app plus token absent from both lists; the gate record shows all of it.
4. `emdash-gate-proof.tamdoma.ai` is attached via existing `attachCustomDomain`; criterion 3 `check --plan paths --allow /_emdash/admin --allow /_emdash/api --bypass /_emdash/api/media/file` proves anonymous `/` 200, media file answered by the Worker, admin/manifest/content-write 302s, authed admin answered by the Worker, then every app plus the token absent.
5. `test/fixtures/access-gate/` holds the paths-check record JSON plus a README line with capture date and exact capture command; the JSON has no `client_id`/`client_secret`/`CF-Access` keys.
6. Criterion 5: the placeholder worker and its custom domain are deleted; list read-backs prove both absent. The throwaway project plus all /tmp scaffolding are removed.
7. Every live command is pasted with results and wall time; criteria map 1:1 to evidence in the report.

## 3. Read-first list

- Leaf plan.md credentials section, D9, D11, restart boundaries RB1-RB4
- `.claude/skills/dev-cf-workers-deploy/scripts/run-access-gate.ts` (post-brief-4 CLI flags)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` (`createWranglerRunner`)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (`attachCustomDomain`, `listWorkerScripts`)
- `.claude/skills/admin-satellite-network-decommission/scripts/run-delete-worker.ts` (worker DELETE precedent: `DELETE /accounts/{id}/workers/scripts/{name}`)
- This skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owns: `test/fixtures/access-gate/` only. Prerequisite: brief-4 landed (CLI plus library at lane HEAD). All scaffolding lives in /tmp and is deleted after: registry YAML plus project-config YAML (contents pasted in the report, never committed), /tmp scripts importing worktree modules for deploy/attach/zone/delete. Registry entry: label `gate-proof`, `cf_account_id_env: TAMDOMA_CF_ACCOUNT_ID`, `cf_api_token_env: TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, plus whatever `deploy-accounts.schema.json` requires (read it first). Project config: a valid `deploy.yaml` for worker `emdash-gate-proof` (canonical_host `emdash-gate-proof.tamdoma.ai`, custom_domains same, zone_id resolved by script, workers_dev_url parsed from deploy stdout). A 403 on first Access create means the token lacks Access write: stop and report (human grants Access: Apps and Policies Edit plus Service Tokens Edit). Crash rule: resume with `close` on the gate record, never dashboard deletes.

## 5. Do-not, reasons and exceptions

- Do not open, print, or write `.env` or any secret value with any tool. Run live commands only as `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env <script>` and print only statuses, counts, and booleans, never values. Exception: none, ever.
- Do not commit scaffolding, records with secrets (assert AC5 key absence first), or anything outside `test/fixtures/access-gate/`. Exception: a code fix the live run proves necessary, which needs a fail-first test plus a green targeted suite and must be reported prominently.
- Do not touch the 30 existing workers or any existing Access surface. Proof scope is the placeholder only. Exception: none.
- Restated: secrecy stays absolute because live credentials are in scope, the diff stays one fixture dir because scaffolding is throwaway, live scope stays on the placeholder because the account is shared, and any gap returns as mismatch unless A revises this brief.

## 6. Ordered steps

1. Zone check (AC1): /tmp script with `--env-file`, prints only `zone_found: true/false`; writes nothing yet.
2. Throwaway plus deploy (AC2): create project, `bun add -d wrangler@4.143.1`, deploy via /tmp script with `createWranglerRunner`, parse workers.dev URL from stdout, write registry plus project config in /tmp.
3. Worker-plan check (AC3): run the CLI with `--env-file`, paste record plus wall time.
4. Domain plus paths-plan check (AC4): attach via /tmp script (print status only), run the CLI, paste record plus wall time.
5. Fixture (AC5): copy the paths record, add the README line, assert key absence.
6. Cleanup (AC6): delete worker (wrangler or `DELETE` scripts API), delete the domain binding if still listed (raw fetch list plus delete, counts only), list read-backs prove absent, remove /tmp scaffolding and throwaway.
7. Run section 7, commit only the fixture dir.

Advisory size: about 1 committed dir plus scaffolding, under 20 turns dominated by live waits. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run once after `bun install`:

```bash
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

This is the only suite. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold, every live command is pasted with results and wall time, and exactly the fixture dir is committed. The gate records are the end-to-end artifacts (paths: /tmp during the run, pasted in full in the report). Name limits and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
