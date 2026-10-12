# Brief 3 — formspark doctor command (unit U4)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/formspark-integration-u3` (created by A at the lane HEAD after wave 1 lands; install first under `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`).

## 1. Goal

Plan D8. Implement `integrations/formspark/commands/doctor.ts` — the real diagnostic replacing the wave-1 stub.

## 2. Acceptance criteria

1. `doctor` returns `{ ok, status, steps, ... }` (IntegrationCommandResult). `ok: true`/`status: 'ready'` only when every env name resolves, the token returns scopes `workspaces:read`, `forms:read`, `forms:write` (expiry reported from `expiresAt`), FORMSPARK_WORKSPACE_ID is present in the workspace list with a non-FREE plan and `submissionsQuota > 0`. Any missing piece → `ok: false`, `status: 'action-needed'` with a `problems` entry naming the missing env name or failing check (never a value).
2. Result also reports structured `token: { scopes, expiresAt }` (name omitted), `workspace: { id, plan, submissionsQuota, formCount }`, `workspaces: [{ id, plan, submissionsQuota, free: boolean }]` for every visible workspace with `free: true` flagged for `plan === 'FREE'`. The client workspace id value may appear in `workspace.id` (it is an ID, not a secret); the token never appears.
3. No credential env → `GET /me` is skipped gracefully: the token/workspace steps report the missing env names without throwing (doctor is credential-tolerant — the runner does not enforce `FORMSPARK_TOKEN` for it).
4. `bun test ./integrations/tests/formspark-doctor.test.ts` green with an injected `fetch` stub: full-ok path, missing-token path, missing workspace id, FREE plan flagging, missing scope, zero quota. `bun test ./integrations/` green.
5. Never prints or returns secret values — assert in a test that the serialized result contains no occurrence of a stub token literal.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `integrations/formspark/client.ts` — `createClient(ctx)`, `FormsparkClient`, `listAll`, `FormsparkApiError`
- `integrations/portal/commands/doctor.ts` — step-reporting pattern to copy (`steps: [{name, ok, detail}]`)
- `integrations/portal/index.ts` — module wiring (already done; `doctor` stub already in `commands/`)
- `integrations/_internal/types.ts` — `IntegrationContext`
- `integrations/tests/formspark-client.test.ts` — fetch-stub pattern used by sibling unit

API facts (confirmed live 2026-10-10):
- `GET /me` → `{name, scopes[], expiresAt}`; `expiresAt: null` = never expires.
- `GET /workspaces?limit=100` → `{data:[{id,name,plan,submissionsQuota}], hasMore, nextCursor}` — use `client.listAll('/workspaces')`.
- `GET /forms?workspaceId=<id>&limit=100` → same envelope; form count = `listAll('/forms?workspaceId=...')` length (workspace is <100 in practice but count through the paginated reader).

## 4. Change list and needed interfaces

Owned paths:
- `integrations/formspark/commands/doctor.ts` (replace stub)
- `integrations/formspark/doctor-report.ts` if logic needs a home separate from the command (optional — keep it one file if it fits readably)
- `integrations/tests/formspark-doctor.test.ts`

Interfaces consumed (already landed — do not redefine):
```ts
createClient(ctx: IntegrationContext): FormsparkClient
client.get('/me') -> unknown          // {name, scopes[], expiresAt, ...}
client.listAll('/workspaces') -> unknown[]  // workspaces
client.listAll('/forms?workspaceId=<id>') -> unknown[] // forms
repoRootFromContext(ctx)              // only if needed — probably not for doctor
```

Env names come from `ctx.settings.workspace_id_env` (`FORMSPARK_WORKSPACE_ID`) and `ctx.settings.botpoison_public_key_env` (`BOTPOISON_PUBLIC_KEY`); values from `ctx.envValues[<name>]`, token from `ctx.apiKey`/`ctx.missingCredentialEnv`. Report each missing/empty name as a problem + not-ok step. BOTPOISON_PUBLIC_KEY presence is checked (name only).

Build the typed `steps` array (config/env/token/workspace/workspaces) plus the structured fields; `ok` = all steps ok.

Shared test resource: none.

Must land first: wave-1 modules (`client.ts`).

## 5. Do-not

- Do not touch `provision.ts`, `input.ts`, `settings.ts`, `receipt.ts`, `client.ts`, `index.ts`, `config.yaml` — owned elsewhere/already landed. A defect found there is a mismatch report, not a fix.
- No real API calls; inject fetch stubs in tests.
- Never emit token values, .env contents or secrets; env names only.
- Do not add a `formspark-status` header check or submission probing — out of scope (read-only diagnostics only).
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A. Reasons restated: sibling-owned paths conflict on merge; diagnostics must stay read-only.

## 6. Ordered steps

1. Install in worktree.
2. Write `formspark-doctor.test.ts` first (stub ctx with literal envValues + fetch stub serving /me, /workspaces, /forms), confirm red.
3. Implement `commands/doctor.ts` until green.
4. Full section-7 commands; commit owned paths with message `feat(formspark): doctor command`.

Advisory size: ~2 files, ~20 turns.

## 7. Commands

```sh
export AKROGON_BASE=abf845de2f4d988dc01f82e38271a272b65eabd3
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
bun test ./integrations/tests/formspark-doctor.test.ts
bun test ./integrations/
```

## 8. Done-when, evidence and report

Green section-7 output pasted; changed files limited to owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
