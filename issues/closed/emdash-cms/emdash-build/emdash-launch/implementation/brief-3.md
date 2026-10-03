# Brief U3: headless setup claim and admin passkey sessions

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-u3` (all paths below are relative to it).

## 1. Goal

Implement the real headless setup claim and the reusable admin passkey session used by the gated launch, first boot, label check, and client-acceptance tests. Plan D9; supports C4, C5, C7, C8 (committed proof lands in U4/U5/U7 tests and the live run; this unit proves itself with typecheck plus a pasted smoke run).

## 2. Numbered acceptance criteria

1. `claimSetup(siteUrl, headers, opts)` runs headless Chromium with `headers` in `extraHTTPHeaders` and a CDP virtual authenticator (ctap2, internal transport, resident key, user verified), executing in order: `GET /_emdash/api/setup/status` (requires `step: start`), `POST /_emdash/api/setup` with `includeContent: false`, `POST /_emdash/api/setup/admin` `{email, name}`, credential creation, `POST /_emdash/api/setup/admin/verify` (requires role 50), `POST /_emdash/api/auth/passkey/options` `{}` + credential get + `POST /_emdash/api/auth/passkey/verify`, `GET /_emdash/api/auth/me` (requires role 50), `POST /_emdash/api/admin/api-tokens` `{name, scopes: ["admin"]}` (requires exactly `["admin"]`), CDP `WebAuthn.getCredentials` export. Trace off, screenshots on. Writes `EMDASH_TOKEN` and `EMDASH_ADMIN_PASSKEY` to the client env file, never prints them.
2. `openAdminSession(siteUrl, opts?)` restores the saved passkey with CDP `WebAuthn.addCredential` at saved `signCount` plus 1000, signs in through the passkey options/get/verify calls, requires role 50, re-exports and saves the new `signCount`, and returns the signed-in browser context.
3. `ceremonyCreate(page, options)` and `ceremonyGet(page, options)` page helpers perform `navigator.credentials.create/get` in page context and are exported for the client-acceptance test's real passkey ceremonies.
4. Both scripts pass `bun run skills:typecheck`; a one-off smoke (uncommitted) against a scratch local EmDash with a fresh local id runs a full claim plus two sequential `openAdminSession` rounds, showing role 50 each time and a strictly growing saved `signCount`, with pasted output.

## 3. Read-first list

- This brief (contract; D9 copied into sections 2 and 4).
- `.claude/skills/arch-create-analytics-config/scripts/verify-offer-tracking.ts:30-35,130` (playwright-library-under-bun pattern to copy: `await import('@playwright/test')`, `chromium.launch({channel: 'chromium', headless: true})`).
- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` (`startLocalEmDash({projectPath, port, localId})`), `.claude/skills/dev-build-emdash/test/import.test.ts:38-76` (scratch-target start + poll pattern for the smoke).
- Installed `@playwright/test@1.63.0` CDP types for exact `WebAuthn.*` parameter names (inspect `node_modules`, do not guess).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts` (new), `.claude/skills/dev-build-emdash/scripts/admin-session.ts` (new).
Lands first: none. Consumed outputs: none. Shared test resources: none (smoke uses scratch dirs outside any git repo).

Binding signatures:
- `claimSetup(siteUrl: string, headers: Record<string, string>, opts: {clientEnvPath: string; adminEmail: string; adminName: string; evidenceDir: string}): Promise<{token: string; adminId: string}>`.
- `openAdminSession(siteUrl: string, opts?: {clientEnvPath?: string}): Promise<import('@playwright/test').BrowserContext>`. Default env path: `<cwd>/.env` is forbidden (never touch the framework env); the default is `./.emdash-client.env` resolved against `process.cwd()` and every committed caller passes an explicit scratch or client path.
- `ceremonyCreate(page, options: unknown): Promise<unknown>`, `ceremonyGet(page, options: unknown): Promise<unknown>` in `admin-session.ts`.
- Env file handling: parse `KEY=value` lines, preserve all other lines and order, set `EMDASH_TOKEN` and `EMDASH_ADMIN_PASSKEY` (passkey stored as the JSON export string). Guard failures throw a local `CodedError` (pattern from `scripts/import.ts`): `LAUNCH_CLAIM_REFUSED` with the failing step named.
- The virtual authenticator must be created per context via a CDP session on the page; `automaticPresenceSimulation: true`.

## 5. Do-not, reasons and exceptions

- Do not use `dev-bypass` or any setup shortcut in these scripts (the launch proves the real claim). No exception.
- Do not commit a test file or the smoke script (U7's suite test and the live run are the committed proof; a second browser suite doubles runtime). No exception.
- Do not enable tracing in `claimSetup` (traces store the service token and new token); do not print tokens, headers, or the passkey export. No exception.
- Do not change scope or an interface on a conflict; return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction. Exception: a revised brief from A authorizing the change.
- Reasons restated: shortcuts would void the live proof; duplicate browser suites waste the suite budget; traces and prints leak credentials. Exceptions restated: only an A-revised brief authorizes scope or interface changes.

## 6. Ordered steps

0. `bun install` in the worktree (AC all).
1. Implement `setup-claim.playwright.ts` per the 12-call order (AC 1).
2. Implement `admin-session.ts` with restore/math/re-export plus the two ceremony helpers (AC 2, 3).
3. Run `bun run skills:typecheck`; fix only owned-file errors (AC 4).
4. Run the one-off smoke on a scratch copy of `test/fixture` outside any repo: start local EmDash with a fresh id, claim, then two `openAdminSession` rounds; paste output showing role 50s and growing counts (AC 4). Delete scratch afterwards.
5. Run section 7 command; commit only owned paths with message `emdash-launch U3: setup claim and admin sessions`; return the commit id.

Advisory size: about 2 files, under 20 turns (browser debugging is the risk). Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC 1-4 hold with pasted typecheck output, pasted smoke output, the section 7 output, and the commit id. The report names the exact CDP parameter shapes used and states that committed suite proof is U7/live-owned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
