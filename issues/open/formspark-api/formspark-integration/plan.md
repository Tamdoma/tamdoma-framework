# Plan: formspark-integration

Synthesis, slot A, `debate: no` — derived directly from brief.md and the locked design.md (verbatim Taken sections + 2026-10-09/10 amendments).

## Decisions

- D1 Module shape, mirroring `integrations/portal/` and `integrations/lens/`:
  - `integrations/formspark/config.yaml`: `integration: formspark`, `status: active`, one `prod` profile (`credentials.api_key_env: FORMSPARK_TOKEN`, `env_file: .env`), `commands: [doctor, provision]`, **no `auth` block** (Formspark takes `Authorization: Bearer` directly; runner skips the session exchange and `ctx.baseUrl` stays unset), `settings: { base_url: https://api.formspark.io/public/v1, workspace_id_env: FORMSPARK_WORKSPACE_ID, botpoison_public_key_env: BOTPOISON_PUBLIC_KEY }`. Commands read `ctx.settings.base_url`, `ctx.apiKey`, and the two `*_env` names via `ctx.envValues`.
  - `index.ts`: default-export `IntegrationModule` with `commands: { doctor, provision }` and `writeCommands: ['provision']` (enforces `--agent-acknowledged-write true`, `_runner.ts:48-56`). No `artifactScopedCommands`: `ctx.artifactDir` is `.temp/integrations/formspark/` and provision writes `<run>.json` there itself.
  - `commands/doctor.ts`, `commands/provision.ts`, plus shared modules `client.ts`, `receipt.ts`, `input.ts`, `settings.ts` under `integrations/formspark/`.
- D2 `client.ts`: thin fetch wrapper over `ctx.settings.base_url` with Bearer `ctx.apiKey`; GETs retry 429/5xx with `console.warn` then throw an error carrying method, path, HTTP status, problem `code` and response body; POST/PATCH/DELETE never retried (unknown POST outcome is unrecoverable — D4). No secret in any error or output.
- D3 `receipt.ts`: `/.spec/shared/business/integrations/formspark.yaml` relative to repo root, `schema: formspark-receipt-v1`, per-key entries with `owner`, `name`, `form_id`, `workspace_id`, `protection` (`creating|unverified|pending|ready`), `intent_at`, `botpoison_public_key`, `recipients_confirmation: unknown`, and `applied` (notification_emails, custom_spam_words_sha256, automatic_spam_filter, custom_honeypot, email_threading). Every save rewrites the whole file atomically (temp + rename) preserving other entries.
- D4 `provision` run order, verbatim from design: (1) parse+validate input, collect problems; (2) GET /me scopes (`workspaces:read`, `forms:read`, `forms:write`), GET /workspaces — FORMSPARK_WORKSPACE_ID present, plan not FREE, submissionsQuota > 0; (3) split keys recorded/missing — `creating` entry = recovery halt naming key+intent time, `unverified` = GET+compare then `pending`, other recorded = GET in recorded workspace + compare to `applied` (difference = drift problem; input-recipient difference = info only, no halt, no PATCH); (4) missing keys → paginated form count, require count+missing ≤ 100; (5) any problem → print all, action-needed, before any POST; (6) per missing key: save `creating` → POST → save `unverified` with returned id → GET+compare every field → save `pending`; (7) per `pending` entry: PATCH spamProtection BOTPOISON then GET — BOTPOISON read back = `ready`, 400 = missing paste action (form name, ID, "paste the client's Botpoison secret in this form's spam protection settings"); (8) result contract (D6).
- D5 Name built only here: `<client> - <where> - <what>`, parts trimmed non-empty, total ≤128; empty part or over-length is a validation problem, not a throw. Keys `site/<purpose>` or `offer/<slug>/<purpose>` lowercase-hyphenated; `owner` must equal the key's scope; malformed and duplicate keys are problems. Empty name part, >128 name, invalid recipient, empty recipient list, malformed key, duplicate key, FREE/zero-quota workspace, count+missing >100, drift vs `applied`, unresolved `creating` intent — all reported together before any POST; full workspace with zero missing keys proceeds.
- D6 Result contract (printed by `_runner.ts:203-214`): `{ ok, status: 'ready'|'action-needed', entries:[{key,name,form_id,protection}], actions, problems, info, recipients_confirmation_unknown:[{key,recipients}], artifact }`. `ok:true`/`ready` → exit 0; `ok:false`/`action-needed` → exit 1 with stdout JSON; thrown → stderr, no stdout JSON, exit 1. `recipients_confirmation_unknown` lists recorded recipients of every entry still `pending` or made `ready` this run; never claims delivery.
- D7 `settings.ts`: loads `.claude/skills/_shared/libraries/formspark/spam-words.txt` relative to repo root, sends content verbatim as `customSpamWords` (P4: 2266 chars read back byte-equal), records `sha256` of the exact string sent in `applied.custom_spam_words_sha256`. Create payload: `name`, `workspaceId`, `notificationEmails` (never omitted — P7 shows silent default), `customSpamWords`, `automaticSpamFilter: true`, `customHoneypot: null`, `emailThreading: true`. Comparison: every read-back field vs `applied`.
- D8 `doctor` (credential-tolerant, pattern of portal/lens doctor): steps `config`, `env` (missing env names as findings, never values), `token` (GET /me → scopes + `expiresAt`), `workspace` (FORMSPARK_WORKSPACE_ID → plan, submissionsQuota, form count), `workspaces` (every visible workspace, FREE-plan flagged).
- D9 Pagination: `GET /forms?workspaceId&limit=100` returning `hasMore`; follow the OpenAPI-documented cursor parameter for page ≥2 (P3 proves page 1 only — pagination past 100 is exercised by a stubbed multi-page unit test, not a real call).
- D10 Tests: `integrations/tests/formspark-domain.test.ts` (input validation, name building, drift/room arithmetic), `formspark-client.test.ts` (retry + error context with injected fetch stub, labelled unit tests — standing design), `formspark-receipt.test.ts` (atomic save, state transitions, `creating` recovery halt), `formspark-provision.test.ts` (run-order orchestration, problem aggregation before POST, recipient-diff info-only, stubbed fetch). Real calls are proof-only per done-criteria.

## Read-first

- `integrations/_runner.ts` — CLI parse, write-ack gate, result print, exit codes
- `integrations/_internal/types.ts`, `profiles.ts` — `IntegrationModule`, `IntegrationContext`, profile/`env_file` resolution
- `integrations/portal/index.ts`, `commands/doctor.ts` — module + doctor step pattern
- `integrations/lens/config.yaml` — profile/settings config shape
- `integrations/docs/integration-contract.md`, `add-integration.md` — config capability blocks, verify expectations
- `integrations/verify.ts` — required README, `commands/<name>.ts` per declared command
- `integrations/tests/portal.test.ts` — stubbed-fetch/context test pattern
- `.claude/skills/_shared/libraries/formspark/spam-words.txt` (2266 chars, sent verbatim)
- `issues/chart/formspark-api/proofs.md` — P1–P18 field names and behaviors (P6 pre-paste PATCH 400 `validation_error`, P9 paste→PATCH no-op→GET BOTPOISON, P11 PATCH replaces recipient list, P14 recipient confirmation)

## Interfaces needed (new)

- `client.ts`: `request(ctx, method, path, body?)` → parsed JSON; throws `FormsparkApiError { method, path, status, code, body }`; `getWithRetry` for reads.
- `receipt.ts`: `loadReceipt(repoRoot)`, `saveReceipt(repoRoot, entries)` (atomic), entry type per D3.
- `input.ts`: `parseProvisionInput(path)` → typed `{ client, forms[] }` + `Problem[]`.
- `settings.ts`: `loadSpamWords(repoRoot)`, `agencyPayload(input, workspaceId, spamWords)`, `diffApplied(applied, readBack)` → drift `Problem[]`.

## Checklist by wave

Docs: no framework doc is affected — the contract (`add-integration.md`) says a new integration touches only `integrations/<slug>/`, and `.env.example` already lists the three names. README inside the integration folder is part of U1.

### Wave 1

- **U1** Scaffold: `integrations/formspark/config.yaml`, `index.ts`, `README.md` (required by `integrations/verify.ts` and per the repo's README/status-line convention). Owns those 3 paths.
- **U2** Domain modules + tests: `integrations/formspark/input.ts`, `names.ts` (folded into input.ts if trivial — one file `input.ts` covering parse/validate/name), `integrations/formspark/settings.ts`, `integrations/tests/formspark-domain.test.ts`.
- **U3** Transport + receipt + tests: `integrations/formspark/client.ts`, `integrations/formspark/receipt.ts`, `integrations/tests/formspark-client.test.ts`, `integrations/tests/formspark-receipt.test.ts`.

### Wave 2 (need Wave 1 modules)

- **U4** `integrations/formspark/commands/doctor.ts` + `integrations/tests/formspark-doctor.test.ts` (stubbed ctx/fetch for finding assembly).
- **U5** `integrations/formspark/commands/provision.ts` + `integrations/tests/formspark-provision.test.ts` (run order, all problem types before any POST, `creating`/`unverified` recovery, info-only recipient diff).

### Wave 3

- **U6** Real-call proofs against the grant (readiness.yaml grant, operator 2026-10-10): `bun --env-file=/home/ivan/Work/personal/MDConsultingNY/formspark-proof/.env integrations/_runner.ts formspark <cmd>` — values never printed. Shared test resource: holder workspace + FORMSPARK_TOKEN; bounds: ≤2 created forms, DELETE only leaf-created, retained fixtures DflCxYxDi/uNRYbCWJe/lVCzx1nRQ/nqyUz0BsP get reads + no-op spamProtection PATCH only, 0 labeled submissions. Produces the implementation report; prerequisite U4+U5 landed.

## Verification (done-criterion → proof)

| # | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun --env-file=<holder>/.env integrations/_runner.ts formspark doctor` | wrong /me,/workspaces parsing; secret leak in output | seconds | provider API change |
| 2 | provision with input `{client:"akrogon-proof-20261010-8",forms:[{key:"site/contact",owner:"site",where:"Website",what:"Lead Form",recipients:["ijuras@gmail.com","tamdomadoo@gmail.com"]}]} --agent-acknowledged-write true`; then rerun; then `DELETE /forms/<id>` | wrong name/payload, missing intent record, bad read-back compare, non-idempotent rerun | seconds | payload or receipt change |
| 3 | provision with receipt entry on retained fixture (Botpoison pasted) → `ready` no POST; provision on a leaf-created form without paste → exit 1 action-needed with name+ID+paste text | missing PATCH/read-back, wrong pending action | seconds | protection flow change |
| 4 | `bun test ./integrations/tests/formspark-provision.test.ts ./integrations/tests/formspark-domain.test.ts` | each problem type; aggregation before any POST; full-workspace/zero-missing pass | seconds | validation rules change |
| 5 | `bun test ./integrations/tests/formspark-client.test.ts` | retry on 429/5xx, raised status+code+body+method+path; `creating` halt blocks resend | seconds | error contract change |
| 6 | assert stdout JSON shape + exit codes in the criterion 2/3 runs | contract/exit-code drift | seconds | result shape change |
| — | `bun test ./integrations/` + `bun run integrations:verify` + `bun run hooks:parity && bun run contracts:verify` (leaf `checks.test`) | registry/config/test regressions | minutes | every change |

Grant: readiness.yaml `grants[0]` — all real calls inside its operations/bounds; created forms deleted in the same proof run (cleanup step already granted).

## Open limitation (preserved)

Repo cloned without `.spec` cannot recover form IDs (provenance fork, deferred). Pagination past 100 forms follows the OpenAPI shape but is only stub-proven (P3 limit).
