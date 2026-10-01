# Brief 3: lock and error-shape test (C2)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-content-fixes-u3
Plan: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-build/emdash-content-fixes/plan.md (decisions D2, D6, D9-D10; notes IN1, IN5)
Design: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-build/emdash-content-fixes/design.md (content-authority S2, editor-access S7 probes)

## 1. Goal

Write `test/content-update-lock.test.ts` proving done-criterion 2 against unit 1's landed library: Editor-held lock returns, and the 5xx error shape with token redaction.

## 2. Numbered acceptance criteria

1. A second local user, an Editor created through `POST /_emdash/api/auth/invite` `{email, role: 40}`, `/auth/invite/register-options`, and `/auth/invite/complete` with a software passkey credential, holds `POST /_emdash/api/content/{collection}/{id}/lock` on the fixture.
2. With the lock held, `applyContentFix` for one `data` item and one SEO item each get 409 `ENTRY_LOCKED` and return the item with reason `locked`; the entry is unchanged on read-back.
3. A local HTTP stub server answering 500 makes `applyContentFix` throw an error carrying method, path, status, and response body, with the token redacted (assert the token string appears nowhere in the thrown message).
4. `bun test ./.claude/skills/dev-build-emdash/test/content-update-lock.test.ts` passes; no mocked EmDash HTTP or auth anywhere except the AC-3 stub (EmDash has no way to force a 500).

## 3. Read-first list

- Landed `.../dev-build-emdash/scripts/content-update.ts` and `.../test/helpers/content-fixture.ts` (unit 1 output)
- Design probes content-authority S2 (lock: 7-minute lease, `ENTRY_LOCKED` with `{userId, userName, acquiredAt, expiresAt}`) and editor-access S7 (local invite flow over REST, no email provider)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Must land first: unit 1 (library `applyContentFix`, fixture helper). Read both from the worktree.
- Owns: `.claude/skills/dev-build-emdash/test/content-update-lock.test.ts`. Touch nothing else.
- Shared resource: none (own ports, own `TEST_EMDASH_U3_*` labels, `EMDASH_TOKEN` set/deleted around calls per IN5).
- Invite flow (probe-verified, re-verify on the fixture): `POST /_emdash/api/auth/invite {email, role:40}` returns `inviteUrl`; `GET /auth/invite/accept?token` 200; `POST /auth/invite/register-options {token, name}` 200; `POST /auth/invite/complete {token, name, credential}` 200 with a session. Shape the software `credential` from the live `register-options` response; probe the fixture first and fail the test with the observed shape on drift.
- Lock: Editor session holds `POST /_emdash/api/content/{collection}/{id}/lock`; admin apply (dev-bypass token in `EMDASH_TOKEN`) then expects 409 `ENTRY_LOCKED` for both item kinds. Never send `overrideLock`.
- 5xx stub: point `applyContentFix` at a local `Bun.serve` returning 500; `siteUrl` is the stub origin.

## 5. Do-not, reasons and exceptions

- Do not edit the library or helper; unit 1 owns them. Exception: none; mismatch back to A if an export is missing or misbehaving.
- Do not mock EmDash HTTP or auth; the criterion requires a real Editor holding a real lock. Exception: only the AC-3 500 stub.
- Do not print or log tokens or session values; assert redaction by absence. Exception: none.
- Do not create the Editor on any non-fixture host; invites run only against the scratch local server. Exception: none.
- On any conflict between this brief and unit 1's landed code, the fixture, or the plan, return a mismatch with evidence instead of changing scope or an interface; only a revised brief from A authorizes that change.
- Restated: no library edits, no mocks except the 500 stub, no printed secrets, fixture only, mismatch back to A on conflict.

## 6. Ordered steps

0. `bun install` in the worktree, then read the section-3 files and probe the invite endpoints on a scratch fixture. Advisory size: 1 file, under 8 turns.
1. Write the test red (AC 1-4): setup fixture, plan one `data` and one SEO item, create the Editor, hold the lock, apply both, assert `locked` plus unchanged read-back, then the 500-stub error assertions.
2. Run green; confirm the Editor path works over REST with no browser.
3. Run the section-7 commands; paste results. Commit only the owned path.

## 7. Commands

```bash
bun test ./.claude/skills/dev-build-emdash/test/content-update-lock.test.ts
export AKROGON_BASE=27827b928e2781cbdd8afd4a8c354464123a72a9
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run only these; A runs the full suite. The test takes minutes (boots `astro dev`, runs full fill).

## 8. Done-when, evidence and report

Done when AC 1-4 hold, the section-7 commands pass, and only the owned path is committed. Report the commit ID, paste command results with wall time, link each AC to its test, and fill these lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
