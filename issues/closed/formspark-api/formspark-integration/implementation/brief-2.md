# Brief 2 — formspark transport + receipt (unit U3)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/formspark-integration-u2` (detached, install first under `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`).

## 1. Goal

Plan decisions D2, D3, D6(artifact+error context), D9(pagination). Build the two shared modules the formspark commands consume: the Formspark HTTP client (`client.ts`) and the atomic receipt store (`receipt.ts`). No config.yaml, index.ts, commands or input/settings modules — a sibling unit owns those.

## 2. Acceptance criteria

1. `bun test ./integrations/tests/formspark-client.test.ts` green: all request/response shapes, retry policy, error context and pagination are covered with an injected `fetch` stub (labelled unit tests — never real calls).
2. `bun test ./integrations/tests/formspark-receipt.test.ts` green: atomic save/load, `creating`/`unverified`/`pending`/`ready` entry shapes, preservation of untouched entries.
3. `bun test ./integrations/` stays green and `bun run hooks:parity && bun run contracts:verify` pass.
4. A non-2xx response throws `FormsparkApiError` carrying `method`, `path`, `status`, provider problem `code`, and response `body`; retryable GETs warn-then-retry and raise the last error after 3 attempts total.
5. POST/PATCH/DELETE are never retried.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `integrations/_internal/types.ts` — `IntegrationContext`
- `integrations/portal/shared.ts` — existing transport helper pattern (read for conventions; do NOT reuse — portal wraps a different API shape)
- `integrations/tests/portal.test.ts` — fetch-stub test pattern (`const originalFetch = globalThis.fetch;` + `mock`)
- `integrations/_internal/errors.ts` — `describeError`
- `package.json` (js-yaml is a dependency — receipt YAML parse/serialize with `js-yaml`)
- `issues/chart/formspark-api/proofs.md` in this worktree — P1–P12 field names; API facts below are confirmed against the live API.

Confirmed live API facts (2026-10-10 probe, do not re-probe):
- Base `https://api.formspark.io/public/v1`, auth `Authorization: Bearer <token>`.
- `GET /me` → `{name, scopes[], expiresAt, lastUsedAt, createdAt}`.
- `GET /workspaces?limit=100` → `{data: [{id, name, plan, submissionsQuota, createdAt, updatedAt}], hasMore, nextCursor}`; plan values seen: `FREE`, `BUNDLE_50000`.
- `GET /forms?workspaceId=<id>&limit=100` → same `{data, hasMore, nextCursor}` envelope; form object `{id, name, description, technology, workspaceId, notificationEmails[], emailThreading, automaticSpamFilter, webhookUrl, slackChannel, customHoneypot, customSpamWords, spamProtection, ...}`.
- `GET /forms/<id>` → bare form object (no `data` envelope).
- `POST /forms` → 201 bare form object.
- `PATCH /forms/<id>` → 200 bare form object; a pre-paste `spamProtection: 'BOTPOISON'` PATCH returns `400` with `code: 'validation_error'`.
- `DELETE /forms/<id>` → 204.
- Errors are RFC-7807: `{type, title, status, detail, code}` (seen: `404 not_found`, `400 validation_error`).

## 4. Change list and needed interfaces

Owned paths (create only these):
- `integrations/formspark/client.ts`
- `integrations/formspark/receipt.ts`
- `integrations/tests/formspark-client.test.ts`
- `integrations/tests/formspark-receipt.test.ts`

```ts
// client.ts
export class FormsparkApiError extends Error {
  method: string; path: string; status: number; code: string | null; body: string;
}
export interface FormsparkClient {
  get(path: string): Promise<unknown>;                 // retryable
  post(path: string, body: Record<string, unknown>): Promise<unknown>;   // never retried
  patch(path: string, body: Record<string, unknown>): Promise<unknown>;  // never retried
  delete(path: string): Promise<void>;                                  // never retried; 204 ok
  listAll(path: string): Promise<unknown[]>;           // paginated reads only
}
export function createClient(ctx: IntegrationContext): FormsparkClient
```

- `createClient` reads `ctx.settings.base_url` (string) and `ctx.apiKey`; missing either → `Error` thrown at construction (config/env failure, exit-1-thrown path).
- GET: up to 3 attempts total; retry only on HTTP 429 or 5xx; `console.warn` naming method+path+status before each retry; last response still raises `FormsparkApiError`.
- `listAll(path)`: appends `limit=100` and loops while `hasMore` is true, passing `cursor=<nextCursor>` on the next request (preserve existing query params; use `URL`/`URLSearchParams` for assembly). Accumulate and return the concatenated `data` array. `hasMore` without a `nextCursor` → throw (defect, not a retryable state).
- On non-2xx read the body as text, parse JSON if possible for `code`; always populate `FormsparkApiError.body` with raw text.
- JSON content-type for POST/PATCH bodies.

```ts
// receipt.ts
export type ProtectionState = 'creating' | 'unverified' | 'pending' | 'ready';
export interface ReceiptApplied { notification_emails: string[]; custom_spam_words_sha256: string; automatic_spam_filter: boolean; custom_honeypot: null; email_threading: boolean }
export interface ReceiptEntry { key: string; owner: string; name: string; form_id: string | null; workspace_id: string; protection: ProtectionState; intent_at: string; botpoison_public_key: string; recipients_confirmation: 'unknown'; applied: ReceiptApplied }
export interface Receipt { schema: 'formspark-receipt-v1'; entries: ReceiptEntry[] }
export function loadReceipt(repoRoot: string): Receipt            // missing file -> empty receipt
export function saveReceipt(repoRoot: string, receipt: Receipt): void   // atomic: write <path>.tmp-<pid>-<rand> then rename; mkdir -p the integrations dir
export function upsertEntry(receipt: Receipt, entry: ReceiptEntry): void // replace by key or append
export function receiptPath(repoRoot: string): string             // <repoRoot>/.spec/shared/business/integrations/formspark.yaml
export function repoRootFromContext(ctx: IntegrationContext): string     // ctx.artifactDir is <repoRoot>/.temp/integrations/<slug>; resolve three levels up (document the derivation in one comment)
```

- `loadReceipt` validates `schema === 'formspark-receipt-v1'` and that `entries` is an array; anything else throws (corrupt receipt is fatal, never silently reset — data loss boundary).
- `saveReceipt` preserves entries the caller didn't touch — it writes the passed receipt verbatim.

Shared test resource: none. Temp dirs under `os.tmpdir()` for receipt tests (pattern from `portal.test.ts`).

Must land first: none (wave 1). Wave 2 imports both modules with exactly these signatures.

## 5. Do-not

- Do not create `config.yaml`, `index.ts`, `README.md`, `commands/*`, `input.ts`, `settings.ts` — sibling unit owns them.
- Do not touch `integrations/_runner.ts`, `_internal/*`, other integrations or tests.
- Do not read/write `.env*` or accept a token argument — `createClient` takes `ctx` only; tests stub `ctx.apiKey` with literals.
- Do not make real network calls — every test injects a fetch stub.
- Do not add dependencies; `js-yaml` already exists.
- Do not retry POST/PATCH/DELETE under any status — a POST whose outcome is unknown must never be resent (create-intent invariant).
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A. Reasons restated: shared-path conflicts corrupt the sibling unit; resending a POST risks duplicate forms against real billing; a corrupt receipt silently reset loses form IDs with no recovery path.

## 6. Ordered steps

1. Install in worktree (command above).
2. Write `formspark-client.test.ts` first — covers: GET success envelope unwrap is caller's job (client returns parsed JSON); GET 429→200 retries once with warn; GET 500×3 raises FormsparkApiError with all fields; POST 500 raises on first response (no retry); `listAll` follows `nextCursor` across two pages and stops on `hasMore:false`; `hasMore`+null cursor throws; error body parsing picks up `code`; DELETE 204 resolves void. Confirm red.
3. `client.ts` until green.
4. `formspark-receipt.test.ts` — load missing → empty; save+load round trip; upsert replace/append; a second entry survives an unrelated save (load→upsert→save→load); corrupt schema throws; `creating` (no `form_id`/`intent_at` set) and `unverified` entries round-trip; `repoRootFromContext` derivation. Confirm red then `receipt.ts` until green.
5. Full changed-test command (section 7); commit only owned paths with message `feat(formspark): api client and atomic receipt store`.

Advisory size: ~4 files, ~25 turns.

## 7. Commands

```sh
export AKROGON_BASE=abf845de2f4d988dc01f82e38271a272b65eabd3
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
bun test ./integrations/tests/formspark-client.test.ts ./integrations/tests/formspark-receipt.test.ts
bun test ./integrations/
```

## 8. Done-when, evidence and report

Green on all section-7 commands with pasted tails. Changed files limited to owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
