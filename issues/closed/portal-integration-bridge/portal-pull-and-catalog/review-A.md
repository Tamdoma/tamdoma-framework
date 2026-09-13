# Review A: portal-pull-and-catalog

Base: `adc714582392f20aba4bab4e66f5b6af00ce59f6` · Reviewed head: `d243dbb3b` (1 commit, 7 files, +759/−13)

## Verification evidence

- `bun test integrations/tests/portal-pull.test.ts`: 22 pass, 0 fail.
- `bun run test:integrations`: 250 pass, 1 fail — `lens-closure-proof` "canonical resolve" (`handoff.subroutines` envelope rejection). Reproduced identically on a clean detached worktree of base `adc714582` (same test, same `integration-write-non-canonical` block, 51 pass / 1 fail in that file): pre-existing, not this diff. Matches `learnings/history/2026-09-12-verify-preexisting-failure-on-base.md`.
- `bun run integrations:verify`: ok.
- `bun run hooks:parity`: 36 pass, 0 fail.
- `bun run contracts:verify`: ok (pre-existing `outputs_written` warnings, unrelated).
- `tsc --noEmit --strict` over the five touched command files: clean.
- Live contract check against portal source (`portal/workers/api`): routes `/v1/info-requests/{id}`, `/v1/clients/{id}/vault`, `/v1/clients/{id}/vault/{credId}/reveal`, `/v1/info-requests`, `/v1/modules` all exist; `VaultRevealResult.credential.value`, `VaultCredentialList.credentials[].id`, and `moduleView.externalRef` (camelCase in JSON) match the code's shapes.
- Runner contract check: `assertWriteAcknowledgement` fires before profile resolution and any fetch; `create-info-request` is in `writeCommands`; `create-info-request`/`list-modules` are `credentialTolerantCommands` so `ctx.apiKey` may be null but they never use it — they exchange the partner key. `pull-request-responses`/`pull-client-credentials` are not tolerant, so `resolveIntegrationProfile` throws before the command runs when the client key is missing; `ctx.apiKey!`/`ctx.requiredScopes!` are safe.
- No AREA.md files in the diff; no docs/index pointers to portal commands beyond the README, which was updated (four command docs + stub count 7→3, verified: only the three push commands remain stubs).

## Criteria check

1. Right bearer token per command — verified by fixtures asserting `Authorization: Bearer <exchanged-token>` and `kind` assertions (`PortalKeyKindError` on wrong kind, both directions tested).
2. No client-id arg; vault path uses session `clientId`; `clientId: null` throws `PortalClientIdMissingError` (`PORTAL_CLIENT_ID_MISSING`) before any vault request — verified, fixture asserts zero vault fetches.
3. Write-guard refuses without `--agent-acknowledged-write true` — verified end-to-end via `runIntegrationCli` with a fetch mock that throws if called.
4. `--expected-refs` emits `WARN`/`MODULE_REF_UNMATCHED` findings with `ok: true`; flag absent → `findings` key omitted — verified.
5. Portal error envelope → `PortalApiError` with `code`/`status` — verified per command.
6. Suites pass (modulo the pre-existing base failure above); README documents args, endpoints, key kinds, scopes — verified.

## Findings

### Nits

**N1 — No fixture for `PORTAL_INPUT_UNREADABLE`.** Plan checklist item 6 names "unreadable file" among the mandatory edge cases; the test file covers missing `--input`, invalid JSON, and non-array `expected-refs` but never an unreadable path. The code path is a two-line `catch` around `fs.readFile` and is correct by inspection; coverage gap only.

**N2 — `readExpectedRefs` in `list-modules.ts` duplicates `readJsonInput`'s read+parse+wrap logic.** Disclosed in the report ("flag name differs"). `readJsonInput` hardcodes `--input` in its messages, so reuse would need a parameter; the duplication is ~20 lines. Acceptable, but a `readJsonFile(path, label)` shared by both would be smaller.

**N3 — Path params are interpolated unencoded.** `requestId` (`/info-requests/${requestId}`) and `credentialId` (`/vault/${credentialId}/reveal`) go into the URL raw. Portal-generated ids are safe today; a caller-supplied id containing `/`, `?`, or `#` would hit a wrong route and surface as a portal 404 rather than a client-side error. `encodeURIComponent` is the same-size, edge-case-correct option; not blocking because ids are server-issued opaque strings and failure degrades to a typed `PortalApiError`.

## Notes for the record

- `create-info-request` casts the parsed input to `Record<string, unknown>`; a non-object JSON body still serializes correctly and the portal 400 envelope is the validator per plan D5 — no defect.
- `list-modules` exchanges the partner session before reading `--expected-refs`, so a bad refs file still costs two network calls; the fixture asserts this order, so it is deliberate, not a defect.
- Two `POST /v1/auth/token` exchanges per client-key invocation (runner pre-exchange + command-local kind-asserting exchange) — forced by the excluded `_internal`/runner surfaces, recorded in the plan's open limitation.
- `--credential-id` is comma-separated rather than repeatable because `parseCliArgs` overwrites repeated flags — mechanical deviation recorded in the plan.

## Verdict

**nits** — all six criteria verified; N1–N3 are non-blocking.

---

## Merge-phase check failure (rebase onto `247b6640f` = `origin/main` after portal-push-commands)

Rebase conflict resolved in `integrations/portal/README.md` (kept sibling's real push bullets + this leaf's four pull/catalog bullets; status line now reads all seven operational commands wired). Post-rebase checks: `hooks:parity` 36/0, `contracts:verify` ok, `hooks:selftest` 1455/0, `test_changed` green.

`bun test integrations/tests/portal.test.ts` fails post-rebase:

```
(fail) portal stubs > reject with PORTAL_COMMAND_NOT_IMPLEMENTED
PortalInputError: Missing required argument --request-id
  at requireArg (integrations/portal/commands/input.ts:18:11)
  at pull-request-responses.ts:6:21
  at portal.test.ts:215:13
```

Cause: sibling `portal-push-commands` (merged as `5ca6ba203`) repointed the `portal stubs` test from `pushReport` to `pullRequestResponses` because pull commands were still stubs on its base. This leaf implements `pullRequestResponses`, so the test now gets `PortalInputError` instead of `PortalCommandNotImplementedError`. With both leaves merged, zero stub commands remain — the `portal stubs` describe block is obsolete and should be removed (or the test deleted), since no command can satisfy its premise.

Rebase target: `247b6640fd6f451674a077d95c322cecfb74ac40` (`origin/main`).

---

## Re-check after check.fix (head `4f6ad8e86`)

Repair diff: `integrations/tests/portal.test.ts` only — deletes the obsolete `portal stubs` describe block (15 lines) plus the now-unused `pullRequestResponses` and `PortalCommandNotImplementedError` imports. Verified no remaining references to either in the file; `notImplementedCommand` in `shared.ts` is now unreferenced but that file is an excluded surface.

- **Merge failure confirmed fixed.** `bun test integrations/tests/portal.test.ts portal-pull.test.ts portal-push.test.ts`: 45 pass, 0 fail. `bun run test:integrations`: 262 pass, 1 fail — the same `lens-closure-proof` canonical-resolve failure reproduced on clean base `adc714582` (pre-existing, unrelated).
- **N1–N3 unchanged** — repair touched none of them; all remain nits.
- No new defects introduced: the repair only removes dead test code whose premise (stub commands exist) is false after both sibling leaves merged.

**Re-check verdict: nits** — repair correct and minimal; N1–N3 stand.
