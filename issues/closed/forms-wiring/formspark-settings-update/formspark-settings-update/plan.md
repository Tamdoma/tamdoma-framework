# Plan: formspark-settings-update

Debate: `no` (state.yaml). Synthesized directly from brief.md + design.md and live surfaces at 5c32d6c4b.

## Decisions

- **D1 — Command and registration.** New `update` command in `integrations/formspark/`: declared in `config.yaml` `commands`, exported from `index.ts` `commands.update`, and added to `writeCommands` so the runner enforces `--agent-acknowledged-write true` (registry exact-match at `_internal/registry.ts:50-59`; acknowledgement gate at `_runner.ts` `assertWriteAcknowledgement`). CLI: `--key <receipt key>` and `--change <JSON object>` carrying a partial change in provider field names.
- **D2 — Writable subset and normalization.** Exactly `notificationEmails`, `customSpamWords`, `automaticSpamFilter`, `emailThreading`. Provider limits checked at parse: recipients 1..100 plausible emails (same EMAIL regex as `input.ts`), `customSpamWords` trimmed then 1..2560 chars (provider cap from `issues/chart/formspark-api/forks/form-settings.md`), booleans must be booleans. Empty/null spam words rejected. Every other key (name, workspaceId, customHoneypot, spamProtection, unknown) rejected before any request. Receipt stores mapped fields only, spam words as sha256 of the trimmed string — never the remote response.
- **D3 — Intent file (the open question).** One file per key at `.spec/shared/business/integrations/formspark-update-intents/<sanitized-key>.yaml`, schema `formspark-update-intent-v1`, saved with the same temp-file-then-rename pattern as `saveReceipt` (`receipt.ts:65`). Contents: `key`, `form_id`, `workspace_id`, `name` (receipt identity binding), `prior` (receipt `applied` snapshot at intent save), `change` (normalized change in receipt field names: `notification_emails`, `custom_spam_words_sha256`, `automatic_spam_filter`, `email_threading`), `created_at`. Sanitized key: `/` → `__`. Removed only after the receipt save lands.
- **D4 — Run order.** Parse `--key`/`--change` and validate → load receipt, resolve key (unknown → `unknown-key` problem) → pending-intent check: exists and `change` differs from the normalized request → `intent-conflict`, zero requests; exists and equal → reconcile path → GET `/me` scopes (same `REQUIRED_SCOPES` as provision) → GET `/workspaces` membership of configured workspace → GET `/forms/{id}` matching id, workspaceId, name → completeness (`protection !== 'creating'`, `form_id` non-null) → problems stop before PATCH. New update: collect unrelated drift (remote writable fields vs receipt `applied`, via `diffApplied`) as `info` → save intent → PATCH only the normalized delta → GET read-back → on target-field match save mapped `applied` → remove intent → report drift. Reconcile: receipt already at intended → remove intent, no PATCH; remote at intended → save `applied`, remove intent, no PATCH; any other remote or receipt state → diagnostic problem, intent kept, nothing adopted.
- **D5 — Delta semantics.** Delta = normalized change fields that differ from receipt `applied` (recipients ordered-compare, spam words hash-compare, booleans strict). Change equal to `applied` → `ok` with no PATCH and a `note`; receipt `applied` still saved only when it actually changed.
- **D6 — Result contract.** Mirror provision: `ok`, `status: 'ready' | 'action-needed'`, `problems`, `info`, `actions: []`, `artifact` written under `ctx.artifactDir`. Drift and reconcile findings go to `info`; blocking mismatches to `problems`. No token, botpoison key, or raw spam words in the result.
- **D7 — Criterion 7 live harness.** Committed script `issues/open/forms-wiring/formspark-settings-update/formspark-settings-update/proofs/g7c-update-proof.ts` (leaf folder, per-leaf evidence home). Run: `bun --env-file=/home/ivan/Work/personal/MDConsultingNY/formspark-proof/.env <script>`. Steps: GET `/me` → name `akrogon-proof-<YYYYMMDD>-<n>` pre-checked absent from fully paginated `GET /forms?workspaceId=` → POST `/forms` (account-default recipients) → on unknown POST outcome, no second POST: resolve by name in the list → seed `.spec/shared/business/integrations/formspark.yaml` in the worktree repoRoot from the verified read-back (`protection: 'pending'`) → spawn `bun integrations/_runner.ts formspark update --key <key> --change '{"emailThreading":false}' --agent-acknowledged-write true` (real registered runner, ambient env wins over `.env` via `profiles.ts:57-61`) → GET read-back asserts `emailThreading` false and name/recipients/`spamProtection` unchanged → cleanup DELETE → GET 404 → list absence → remove the seeded receipt and intent file. On identity/absence failure: keep ownership evidence, report blocker.
- **D8 — Serial-solo.** One unit; every wave rule yields a single unit, so A implements per implement-issue's serial-solo rule.

## Read-first

- `integrations/formspark/provision-run.ts` — run-order pattern, `requiredEnv`, scope/workspace checks, artifact writer
- `integrations/formspark/settings.ts` — `diffApplied`, `sha256Hex`, `AppliedSettings` (`:62-92`)
- `integrations/formspark/receipt.ts` — receipt schema, `saveReceipt` atomic write (`:65`)
- `integrations/formspark/input.ts` — `Problem`, EMAIL regex, problem-list convention
- `integrations/formspark/client.ts` — `FormsparkClient` get/patch, `FormsparkApiError`
- `integrations/_runner.ts`, `integrations/_internal/registry.ts:50-59`, `integrations/formspark/config.yaml`, `integrations/formspark/index.ts` — registration path
- `integrations/tests/formspark-provision.test.ts` — stub/temp-repo harness to mirror
- `issues/chart/forms-wiring/forks/settings-update.md` (Taken + G7a proof record), `issues/chart/formspark-api/proofs.md` (P1-P12), `issues/chart/forms-wiring/slots/settings-update-probe.ts` (probe style)

## Interfaces

- `update-input.ts`: `parseUpdateChange(rawJson: string): { change: UpdateChange | null; problems: Problem[] }`; `UpdateChange = { notificationEmails?: string[]; customSpamWords?: string; automaticSpamFilter?: boolean; emailThreading?: boolean }`.
- `update-run.ts`: `runUpdate(repoRoot: string, ctx: IntegrationContext): Promise<IntegrationCommandResult>`; `UpdateIntent` (D3 fields); `intentDir(repoRoot)`, `intentPath(repoRoot, key)`, `loadUpdateIntent(repoRoot, key): UpdateIntent | null`.
- `commands/update.ts`: default `IntegrationCommand` wrapping `runUpdate(repoRootFromContext(ctx), ctx)`.
- Formspark API: `GET /me`, `GET /workspaces`, `GET /forms/{id}`, `PATCH /forms/{id}` (`formspark-receipt-v1` receipt unchanged).

## Checklist

### Wave 1 — U1 (only unit; serial-solo)

- `integrations/tests/formspark-update.test.ts` — criterion tests, committed red (this pass)
- `integrations/formspark/config.yaml` — add `update` to `commands` — C1
- `integrations/formspark/index.ts` — export `update`, `writeCommands: ['provision','update']` — C1
- `integrations/formspark/update-input.ts` (new) — change schema/limits — C2
- `integrations/formspark/update-run.ts` (new) — identity check, intent, PATCH/read-back, reconcile, drift — C1-C6
- `integrations/formspark/commands/update.ts` (new) — command wrapper — C1
- `integrations/formspark/README.md` — add the `update` command line — doc
- `issues/open/forms-wiring/formspark-settings-update/formspark-settings-update/proofs/g7c-update-proof.ts` (new) — G7c live harness — C7

Shared test resource: none (stubbed `fetch` + temp repos; the G7c disposable form is created and deleted inside the proof run). Prerequisites: none. Docs: `integrations/formspark/README.md` gains one `update` line; no other agent or human doc affected.

## Credentials

`FORMSPARK_TOKEN` and `FORMSPARK_WORKSPACE_ID` (design) — present in holder `.env` (`/home/ivan/Work/personal/MDConsultingNY/formspark-proof`), consumed only via `bun --env-file` at proof run; `akrogon status` shows no `Missing:` lines; `env_names: []` by design (readiness `source: holder repo .env`). No blocker.

## Verification

| Criterion | Proof observation | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1. Per-field PATCH, read-back, mapped receipt, ack gate | Stubbed HTTP boundary: PATCH body has only the changed field, POST-state read back, receipt `applied` shows mapping (spam words = sha256), run without `--agent-acknowledged-write true` throws. Catches a wrong field set or bypassed acknowledgement. | `bun test ./integrations/tests/formspark-update.test.ts` | seconds | any change to update-run, update-input, config.yaml, index.ts |
| 2. Rejection before any request | Stubbed call log is empty for protected/unknown fields, empty spam words, bad recipients, oversize inputs, unknown key. Catches a leaked write or silently-adopted field. | same | seconds | update-input.ts |
| 3. Identity mismatch after read-only checks | Calls show GET `/me` + `/workspaces` + `/forms/{id}` and zero PATCH, receipt byte-equal, on scope/workspace/form/name/incomplete-receipt cases. Catches writes into the wrong form. | same | seconds | update-run.ts identity block |
| 4. Unrelated drift reported, never adopted | `info` names the drifted field; PATCH body excludes it; receipt keeps recorded value — on a first run and a reconciling run. Catches dashboard-state adoption. | same | seconds | drift/report block |
| 5. Interruption cases | Intent file + remote states simulate all three stops: reconcile-by-GET, retire-without-PATCH (zero PATCH calls observed), and `intent-conflict` refusal with intent preserved. Catches double-PATCH and intent clobbering. | same | seconds | intent lifecycle code |
| 6. Botpoison/identity/workspace unchanged | PATCH body never carries `spamProtection`, `name`, `workspaceId`; receipt `name`, `workspace_id`, `botpoison_public_key` unchanged. Catches identity drift. | same | seconds | delta mapping |
| 7. Real G7c update | Provider state before/after on one disposable form: real PATCH `emailThreading` only, real read-back, DELETE + GET 404 + list absence; recorded in readiness.yaml with revision/date/command. Catches anything a stub cannot (auth, live schema, provider quirks). | `bun --env-file=/home/ivan/Work/personal/MDConsultingNY/formspark-proof/.env issues/open/forms-wiring/formspark-settings-update/formspark-settings-update/proofs/g7c-update-proof.ts` | minutes | update flow changes or a new pass (grant: one form per pass) |

Plus the leaf's own suite stays green: `bun run test:integrations` runs inside `framework:verify` via merge `checks`/cover `cheap` — no extra gate added.

## Red evidence (plan.synthesis)

`akrogon run-check --name formspark-update-tests -- bun test ./integrations/tests/formspark-update.test.ts` → exit 1: `Cannot find module '../formspark/update-run'` — every criterion test fails because the update command does not exist yet. Log: `check-formspark-update-tests-1792323372154-1649334.log` (`check formspark-update-tests: 1`). `integrations/tests/formspark-update.test.ts` committed red before product code.

## Limitations and notes

- Brief vs design: none found; design's G1 was superseded by operator G7c in readiness.yaml (already reflected in design's "Current interpretation").
- Reconcile equality compares normalized changes (spam words by hash); a same-value resubmit reconciles, a different change is refused.
- The intent file is per key; two forms update independently. Concurrent same-key runs are out of scope (receipt writes are already last-writer-wins in provision).
- Restart boundaries: n/a — no slow-run leaf; longest run is the minutes-size G7c proof.

## Implementation notes

2026-10-18 — Enforce configured workspace ID equal to the receipt workspace before writes, as required by brief.md “Identity check”; D4 previously named membership and remote identity only.
