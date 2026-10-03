# Brief U7: client-acceptance verifier, live local test, suite script

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-u7` (all paths below are relative to it).

## 1. Goal

Implement the client-acceptance invite sender + verifier and prove it with real requests against a local EmDash, including real passkey ceremonies and the two-session admin proof. Plan D8, D9; criterion C7 plus the `test:emdash-launch` registration (C10 part).

## 2. Numbered acceptance criteria

1. `verify-client-acceptance.ts` exports `sendClientInvite(email, siteUrl)` (POST `/_emdash/api/auth/invite` `{email, role: 40}` with the admin bearer from `secret-env` `EMDASH_TOKEN`) and `verifyClientAcceptance({siteUrl, userId})` checking: role 40, two or more `credentials` from `GET /_emdash/api/admin/users/{id}` (else `CREDENTIALS_BELOW_TWO`), a revision with that user's `authorId`, and the served page showing the edit.
2. `client-acceptance.test.ts` runs against a scratch local EmDash with no email provider, so the invite returns `inviteUrl`. Real requests, no mocked auth. It invites `{email, role: 40}`, accepts, registers the first passkey through `/auth/invite/register-options` + `/auth/invite/complete` and the second through `/auth/passkey/register/options` + `/auth/passkey/register/verify`, both ceremonies performed in headless Chromium with a CDP virtual authenticator via U3's `ceremonyCreate`/`ceremonyGet` (never fabricated payloads). It proves: Editor `POST /_emdash/api/settings` and `POST /_emdash/api/admin/api-tokens` return 403; the Editor's signed-in page equals the anonymous page; one Editor PUT + publish leaves a revision with the Editor's `authorId`; the verifier passes on this user and fails `CREDENTIALS_BELOW_TWO` before the second passkey; after `POST /_emdash/api/admin/users/{id}/disable` the Editor session gets 403 `ACCOUNT_DISABLED`.
3. The same file proves `openAdminSession` on a second scratch target claimed for real with U3's `claimSetup`: export the admin passkey, then two sequential restored sessions, each restoring with saved count plus 1000, signing in, reading role 50, saving the new count; the saved count after the second session exceeds the first; a restore with the raw saved count and no step is rejected by the server.
4. `package.json` gains `"test:emdash-launch": "bun test ./.claude/skills/dev-build-emdash/test/launch-preflight.test.ts ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts ./.claude/skills/dev-build-emdash/test/first-boot.test.ts ./.claude/skills/dev-build-emdash/test/go-live-checks.test.ts ./.claude/skills/dev-build-emdash/test/client-acceptance.test.ts"` and the command passes in this worktree (all five files exist once U2/U4/U5/U6 land; if this wave lands before them, run it after A cherry-picks the wave and report the rerun).

## 3. Read-first list

- This brief (contract; D8/D9 copied into sections 2 and 4).
- Landed U3 `scripts/setup-claim.playwright.ts` + `scripts/admin-session.ts` (claim + session + ceremony helpers to call, not copy).
- `.claude/skills/dev-build-emdash/test/import.test.ts:38-90` (scratch-target start + dev-bypass admin token pattern to copy), `.claude/skills/dev-build-emdash/scripts/import.ts` (local `CodedError` pattern), installed EmDash package source for exact invite/passkey/users endpoint shapes (inspect `node_modules`, do not guess).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `scripts/verify-client-acceptance.ts` (new), `test/client-acceptance.test.ts` (new), `package.json` (one script line).
Lands first: U3 (claim/session/ceremony modules). U2/U4/U5/U6 test files are read-only inputs for AC 4's full-suite run. Consumed outputs: U3's two scripts. Shared test resources: none (fresh scratch targets per test; ports via `freePort()`).

Binding interface:
- `sendClientInvite(email: string, siteUrl: string): Promise<{userId: string; inviteUrl: string | null}>`.
- `verifyClientAcceptance(input: {siteUrl: string; userId: string; expectedText: string; pageUrl: string}): Promise<{ok: boolean; findings: Array<{code: string; detail: string}>}>`.
- Admin bearer for invite/send calls: `resolveSecret("EMDASH_TOKEN")` after the test sets `process.env.EMDASH_TOKEN` to the dev-bypass token; restore afterwards. Editor requests use the Editor session cookie / bearer captured at ceremony time (real values, never printed).
- If the scratch local EmDash is configured with an email provider (no `inviteUrl` returned), stop and return a mismatch with the provider evidence; do not reconfigure EmDash or stub the inbox.
- Local passkey ceremonies must run against a `localhost` origin: start the server bound to 127.0.0.1 but set `SITE` and `EMDASH_SITE_URL` to `http://localhost:<port>` so the RP id is `localhost` (U3 finding: Chromium rejects an `127.0.0.1` RP id with `SecurityError`, while `localhost` works; deployed `https` hosts are unaffected).

## 5. Do-not, reasons and exceptions

- Do not fabricate WebAuthn credential payloads; both passkeys complete through the virtual authenticator (fabrication voids the no-mocked-auth rule). No exception.
- Do not commit the scratch targets, browser profiles, or any `.env` touched by the run (scratch is deleted; committed tests rebuild it). No exception.
- Do not weaken the suite script to a subset (C10 names the full set). No exception.
- Do not change scope or an interface on a conflict; return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction. Exception: a revised brief from A authorizing the change.
- Reasons restated: fabricated ceremonies prove nothing; committed scratch pollutes the repo; a subset script hides regressions. Exceptions restated: only an A-revised brief authorizes scope or interface changes.

## 6. Ordered steps

0. `bun install` in the worktree (AC all).
1. Implement `verify-client-acceptance.ts` (AC 1).
2. Build `client-acceptance.test.ts` ceremony by ceremony against one scratch target, proving each AC 2 bullet before adding the next (AC 2).
3. Add the `openAdminSession` two-session proof on a second scratch target (AC 3); run the whole file green.
4. Add the `package.json` script and run it (AC 4; rerun after the sibling test files land if needed).
5. Run section 7 command; commit only owned paths with message `emdash-launch U7: client acceptance and suite script`; return the commit id.

Advisory size: about 3 files, under 32 turns (browser + local-server debugging is the risk). Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC 1-4 hold with a pasted green `client-acceptance.test.ts` run (wall time noted), a pasted `test:emdash-launch` run or its rerun note, the section 7 output, and the commit id. The report links C7 to the test file and records the real endpoint shapes found.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
