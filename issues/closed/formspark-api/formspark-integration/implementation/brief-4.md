# Brief 4 — formspark provision command (unit U5)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/formspark-integration-u4` (created by A at the lane HEAD after wave 1 lands; install first under `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`).

## 1. Goal

Plan D3–D7 + leaf done-criteria 3–6. Implement `integrations/formspark/commands/provision.ts` — the resumable provisioning run — replacing the wave-1 stub.

## 2. Acceptance criteria (each test-named)

1. `--input <path>` required: missing flag or unreadable/invalid-JSON file throws (fatal → runner prints stderr, exit 1, no stdout JSON).
2. All problem classes are collected and returned in `problems` before any POST, and the run makes **zero POSTs** when any problem exists: `empty-name-part`, `name-too-long`, `invalid-recipient`, `empty-recipients`, `invalid-key`, `duplicate-key`, `invalid-owner`, `workspace-free`, `workspace-no-quota`, `form-cap`, `settings-drift` (per field), `unresolved-create-intent`. `akrogon status` missing-env is impossible here (runner enforces FORMSPARK_TOKEN for provision), but absent `FORMSPARK_WORKSPACE_ID`/`BOTPOISON_PUBLIC_KEY` values throw a config Error (fatal), not a problem.
3. Recovery: a receipt entry at `creating` → `unresolved-create-intent` problem naming key + `intent_at` (never adopt by name, never re-POST). `unverified` → GET the form, compare to `applied`; match → save `pending`; mismatch → `settings-drift` problem.
4. Recorded `pending`/`ready` entries are GET'd **in their recorded `workspace_id`** and compared to `applied` via `diffApplied`; drift → `settings-drift` problems. Input recipients differing from `applied.notification_emails` → `info` entry "no re-apply performed", never a problem and never a PATCH.
5. Missing keys: GET form count via `listAll('/forms?workspaceId=<id>')`; `count + missing > 100` → `form-cap` problem. Zero missing → skip the count entirely (full workspace still proceeds).
6. Create loop per missing key: save `creating` (no `form_id`) → `POST /forms` with `createPayload(name, workspaceId, recipients, spamWords)` → save `unverified` with returned `id` + `workspaceId` from the response → `GET /forms/<id>` → compare every sent field → save `pending`. The read-back `workspaceId` must equal the target workspace → `settings-drift` otherwise.
7. Per `pending` entry (existing or just-created): `PATCH /forms/<id>` `{spamProtection: 'BOTPOISON'}` then `GET`. Read-back `spamProtection === 'BOTPOISON'` → `ready`. A `FormsparkApiError` with `status: 400` → an `actions` entry `{type:'botpoison-paste', key, name, form_id, instruction: "paste the client's Botpoison secret in this form's spam protection settings"}` (the paste already enabled it in some flows, so the PATCH may also succeed as a no-op — both are fine; other error statuses rethrow).
8. `ready` entries already in the receipt: re-GET + compare (drift check per 4), no PATCH needed unless `spamProtection` reads back non-BOTPOISON (then same PATCH+GET+`ready`-or-action flow as pending).
9. Result contract (runner prints it verbatim): `{ok, status:'ready'|'action-needed', entries:[{key,name,form_id,protection}], actions, problems, info, recipients_confirmation_unknown:[{key,recipients}], artifact}`. `ok:true`/`ready` only when zero problems, zero actions and every key is `ready`. `artifact` = `ctx.artifactDir/provision-<ISO-ish id>.json` — write the full run context (problems, actions, provider error details, per-key outcomes) there on every run, always.
10. `recipients_confirmation_unknown` lists `{key, recipients}` for every entry still `pending` at run end **and** every entry transitioned to `ready` this run; recipients come from the receipt's `applied.notification_emails`.
11. `bun test ./integrations/tests/formspark-provision.test.ts` green covering every numbered criterion with fetch stubs + temp receipts. `bun test ./integrations/` green.
12. Never emits token/secret values; `customSpamWords` full text never appears in stdout results (only its sha256 in the receipt — the artifact file may hold it for debugging but is not printed).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `integrations/formspark/input.ts` — `parseProvisionInput(rawJson)`, `buildFormName`, `Problem`, `ProvisionInput`
- `integrations/formspark/settings.ts` — `loadSpamWords(repoRoot)`, `createPayload`, `toApplied`, `diffApplied`, `AppliedSettings`
- `integrations/formspark/client.ts` — `createClient(ctx)`, `FormsparkApiError {method,path,status,code,body}`, `listAll`
- `integrations/formspark/receipt.ts` — `loadReceipt`, `saveReceipt`, `upsertEntry`, `repoRootFromContext`, `ReceiptEntry`, `ProtectionState`
- `integrations/formspark/commands/doctor.ts` — env-name resolution pattern (`ctx.settings.*_env` → `ctx.envValues`)
- `integrations/_runner.ts` — `assertWriteAcknowledgement` already guards `--agent-acknowledged-write true`; the runner prints the result and sets `process.exitCode` from `ok`
- `integrations/tests/formspark-*.test.ts` — stub patterns
- Design run order (normative — copy verbatim into code comments where ambiguous): validate → GET /me (scopes `workspaces:read`,`forms:read`,`forms:write`) → GET /workspaces (FORMSPARK_WORKSPACE_ID present, plan not FREE, submissionsQuota > 0) → split recorded/missing → recovery + drift reads → room check (only when missing>0) → all-problems stop → create loop → PATCH/GET protection loop → result.

API facts (confirmed live 2026-10-10):
- `POST /forms` → 201 bare form object; `PATCH /forms/<id>` → 200 form object; `GET /forms/<id>` → form object; `GET /me` → `{scopes, expiresAt}`; `GET /workspaces`, `GET /forms` → `{data, hasMore, nextCursor}`.
- `PATCH {spamProtection:'BOTPOISON'}` before the dashboard paste → `400`, `code:'validation_error'`; after paste → `200` no-op.
- Error body RFC-7807 `{status, code, detail}`.

## 4. Change list and needed interfaces

Owned paths:
- `integrations/formspark/commands/provision.ts` (replace stub; may be a thin orchestrator)
- `integrations/formspark/provision-run.ts` (the ordered run + problem/action collection — keep provision.ts small)
- `integrations/tests/formspark-provision.test.ts`

Read `ctx.args.input` (string path under the consumer repo; resolve relative to `repoRootFromContext(ctx)`). Workspace id = `ctx.envValues[ctx.settings.workspace_id_env]`; Botpoison public key = `ctx.envValues[ctx.settings.botpoison_public_key_env]` — both required, missing → throw `Error('Missing required env var: <NAME>')` (names only). The runner's write-ack gate already enforces `--agent-acknowledged-write true` — do not re-check.

Receipt path via `receiptPath(repoRootFromContext(ctx))`; save after every state transition (creating → unverified → pending → ready).

Shared test resource: none (all stubs + `os.tmpdir()` receipts).

Must land first: wave-1 modules (all imported above).

## 5. Do-not

- Do not touch `index.ts`, `config.yaml`, `doctor.ts`, `client.ts`, `receipt.ts`, `input.ts`, `settings.ts` — landed/owned elsewhere. A defect in one is a mismatch report, not a fix.
- No real API calls in tests; fetch stubs only. No `.env` reads or prints.
- Never re-POST after an unknown-outcome POST: a thrown error mid-create leaves `creating` and the process exits via the runner's catch — do not catch-and-continue past an unresolved POST.
- Do not invent a recipient re-apply or drift auto-repair: drift is always a problem, recipient diffs always info-only.
- Do not PATCH entries already `ready` whose read-back shows `BOTPOISON` — skip (criteria 8 exception only).
- Do not return receipt internals (`applied`, sha, botpoison key) in stdout `entries` — keep the printed entry fields exactly `{key,name,form_id,protection}`.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A. Reasons restated: resend-after-unknown risks duplicate real forms; recipient re-apply is a locked exclusion (form-settings D1 1a); printed fields are a consumer contract for formspark-build-wiring.

## 6. Ordered steps

1. Install in worktree.
2. Write `formspark-provision.test.ts` first — one test per acceptance criterion, fetch stubbed per path, receipt fixtures in `os.tmpdir()`; confirm red.
3. `provision-run.ts` ordered pipeline until green, then thin `commands/provision.ts` (read input, call run, return result).
4. Full section-7 commands; commit owned paths with message `feat(formspark): provision command`.

Advisory size: ~3 files, ~40 turns.

## 7. Commands

```sh
export AKROGON_BASE=abf845de2f4d988dc01f82e38271a272b65eabd3
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
bun test ./integrations/tests/formspark-provision.test.ts
bun test ./integrations/
```

## 8. Done-when, evidence and report

Green section-7 output pasted; changed files limited to owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
