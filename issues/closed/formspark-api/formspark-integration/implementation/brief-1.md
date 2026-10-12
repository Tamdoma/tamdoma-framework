# Brief 1 — formspark domain + scaffold (unit U1+U2)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/formspark-integration-u1` (detached, `bun install --frozen-lockfile` first — run under `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`).

## 1. Goal

Plan decisions D1, D4(input validation parts), D5, D7, D9(input key/owner rules). Create the `formspark` integration scaffold and its pure domain modules: provision-input parsing/validation, form naming, agency payload building, and the recorded-settings comparison. No network module, no commands logic beyond importable stubs.

## 2. Acceptance criteria

1. `bun run integrations:verify` passes with `formspark` registered: `config.yaml` declares `commands: [doctor, provision]`, so `index.ts` and `commands/doctor.ts`, `commands/provision.ts` must exist and `loadRegistry` must accept the module (exported command keys exactly match declared).
2. `bun test ./integrations/tests/formspark-domain.test.ts` green, covering every problem class in criterion 4 of the leaf brief (below), name building, and the applied-settings comparison.
3. `bun test ./integrations/` stays green (registry now loads formspark).
4. The two command stubs import the domain module and return `{ ok: false, status: 'action-needed', problems: [{ type: 'not-implemented' }] }`-shaped results without throwing on import — replaced wholesale by the next wave.
5. Types are strict, pure functions, no classes (client module excluded — next wave).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `integrations/_internal/types.ts` — `IntegrationModule`, `IntegrationContext`
- `integrations/_internal/config.ts` — allowed `config.yaml` root fields
- `integrations/_internal/registry.ts` — module shape validation
- `integrations/portal/index.ts`, `integrations/lens/index.ts`, `integrations/lens/config.yaml` — module/config pattern to copy
- `integrations/verify.ts` — required README + per-command files
- `integrations/tests/portal.test.ts` — bun:test style in this suite
- `.claude/skills/_shared/libraries/formspark/spam-words.txt` — 2266-char comma-separated spam-word list, sent verbatim to the provider
- `integrations/docs/integration-contract.md` — profiles/settings rules

## 4. Change list and needed interfaces

Owned paths (create only these):
- `integrations/formspark/config.yaml`:
  ```yaml
  integration: formspark
  status: active
  profiles:
    prod:
      env_file: .env
      credentials:
        api_key_env: FORMSPARK_TOKEN
  commands:
    - doctor
    - provision
  settings:
    base_url: https://api.formspark.io/public/v1
    workspace_id_env: FORMSPARK_WORKSPACE_ID
    botpoison_public_key_env: BOTPOISON_PUBLIC_KEY
  ```
  No `auth` block — the provider takes `Authorization: Bearer <token>` directly.
- `integrations/formspark/index.ts` — default export `IntegrationModule`: `{ integration: 'formspark', commands: { doctor, provision }, writeCommands: ['provision'] }`. No `credentialTolerantCommands` (runner already tolerates `doctor`), no `artifactScopedCommands`, no `buildExchangePayload` (requires `auth`).
- `integrations/formspark/README.md` — short: purpose (Formspark form provisioning + diagnosis for client sites), commands with the exact invocations (`bun run integration formspark doctor`, `bun run integration formspark provision --input <path> --agent-acknowledged-write true`), required env names, receipt file it writes (`.spec/shared/business/integrations/formspark.yaml`), one troubleshooting line. Follow the tone of `integrations/portal/README.md`.
- `integrations/formspark/input.ts` — provision input parse/validate + name building.
- `integrations/formspark/settings.ts` — spam-words loading, create payload, applied-settings compare.
- `integrations/formspark/commands/doctor.ts`, `commands/provision.ts` — minimal stubs per criterion 4.
- `integrations/tests/formspark-domain.test.ts` — tests for criteria below.

Interfaces (the provision worker next wave consumes these — keep signatures exactly):

```ts
// input.ts
export interface ProvisionFormInput { key: string; owner: string; where: string; what: string; recipients: string[] }
export interface ProvisionInput { client: string; forms: ProvisionFormInput[] }
export interface Problem { type: string; key?: string; detail: string }
export interface ParsedProvisionInput { input: ProvisionInput; problems: Problem[]; names: Map<string, string> /* key -> form name */ }
export function parseProvisionInput(rawJson: string): ParsedProvisionInput
export function buildFormName(client: string, where: string, what: string): { name: string | null; problem: Problem | null }
```

Validation rules (each produces a `Problem`, never throws; a missing/invalid top-level shape produces a single `invalid-input` problem):
- `key`: `site/<purpose>` or `offer/<slug>/<purpose>`; every segment non-empty, lowercase letters/digits, hyphen-separated (`^[a-z0-9]+(-[a-z0-9]+)*$`); malformed → `invalid-key`; duplicates (exact match) → `duplicate-key`.
- `owner` must equal `site` for `site/<purpose>` keys and `offer/<slug>` for offer keys → `invalid-owner`.
- name parts `client`, `where`, `what`: trimmed, each non-empty → `empty-name-part`; joined `<client> - <where> - <what>` over 128 chars → `name-too-long`.
- `recipients`: non-empty array → `empty-recipients`; every entry a plausible email (simple `local@domain.tld` regex, no full RFC) → `invalid-recipient`.

```ts
// settings.ts
export interface FormCreateFields { name: string; workspaceId: string; notificationEmails: string[]; customSpamWords: string; automaticSpamFilter: true; customHoneypot: null; emailThreading: true }
export interface AppliedSettings { notification_emails: string[]; custom_spam_words_sha256: string; automatic_spam_filter: boolean; custom_honeypot: null; email_threading: boolean }
export function loadSpamWords(repoRoot: string): string            // reads .claude/skills/_shared/libraries/formspark/spam-words.txt, returns content verbatim (untouched bytes)
export function sha256Hex(value: string): string                    // Bun.CryptoHasher or node:crypto, whichever is simplest
export function createPayload(name: string, workspaceId: string, recipients: string[], spamWords: string): FormCreateFields
export function toApplied(payload: FormCreateFields): AppliedSettings // sha of customSpamWords; store the exact sent string's hash
export function diffApplied(applied: AppliedSettings, form: Record<string, unknown>): Problem[] // compares notificationEmails (order-sensitive array equality), customSpamWords via sha256Hex of the string field, automaticSpamFilter, customHoneypot, emailThreading; returns `settings-drift` problems naming field + recorded + actual; a missing `spamProtection`-style field is ignored here
```

Shared test resource: none (pure unit tests, stub fixtures inline).

Must land first: none (wave 1). Downstream wave-2 provision command will import `parseProvisionInput`, `buildFormName`, `loadSpamWords`, `createPayload`, `toApplied`, `diffApplied` with exactly these signatures.

## 5. Do-not

- Do not write `client.ts`, `receipt.ts`, or real command logic — parallel/next-wave units own them (shared-path conflict).
- Do not touch `integrations/_runner.ts`, `_internal/*`, or any other integration — scope is the new folder + its test file only.
- Do not read, print or write `.env*` or credential values — unit tests use literal dummy values.
- Do not create `integrations/formspark/secret-env.md`, `SETUP.md`, or `integrations/README.md` — forbidden/absent by contract.
- Do not register commands in `package.json` or any doc — discovery is config-driven.
- Do not send `workspaceId` as a query param inside `createPayload` — it is a POST body field.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change. Reasons restated: shared-path conflicts corrupt the sibling unit; contract files are verified; scope expansion breaks the leaf boundary.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'` in the worktree.
2. Write `integrations/tests/formspark-domain.test.ts` first (criteria below), confirm red (files don't exist).
3. `config.yaml`, `index.ts`, `README.md`, command stubs — then `bun run integrations:verify` + `bun test ./integrations/` green.
4. `input.ts`, `settings.ts` until domain tests green.
5. Full changed-test command (section 7), then commit only the owned paths with message `feat(formspark): integration scaffold, input validation and settings compare`.

Advisory size: ~7 files, ~30 turns.

## 7. Commands

```sh
export AKROGON_BASE=abf845de2f4d988dc01f82e38271a272b65eabd3
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
bun test ./integrations/
bun run integrations:verify
```

## 8. Done-when, evidence and report

Green on all section-7 commands with pasted tails. Changed files limited to owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
