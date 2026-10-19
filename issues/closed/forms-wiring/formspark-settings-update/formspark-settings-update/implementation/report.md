# Implementation report: formspark-settings-update

Mode: serial-solo (plan D8 — one unit, no workers). Base `5c32d6c4bdc9bb730e8457159f2fe78858bbb6a7` (origin/main at pass start), committed head `49f00232f` (product code at `5b9fe6d6749049aa28ab81585699c6ccea5411cd` plus a trailer-only `Test-Change:` citation commit). No refresh moved the branch.

## Changed files and reasons

- `integrations/formspark/config.yaml` — declare `update` (registry exact-match).
- `integrations/formspark/index.ts` — export `update`, `writeCommands: [provision, update]`.
- `integrations/formspark/commands/update.ts` — command wrapper, mirrors provision.ts.
- `integrations/formspark/update-input.ts` (new) — `--change` schema: the four writable fields, provider limits (recipients 1–100 plausible emails, spam words trimmed 1–2560 chars, booleans), every other key rejected.
- `integrations/formspark/update-run.ts` (new) — run order per plan D4: validation → receipt key → pending-intent conflict/match → GET /me scopes → GET /workspaces membership → GET /forms/{id} identity (id, workspace, name) → completeness → reconcile or intent+PATCH+read-back → receipt save → intent removal. Intent files at `.spec/shared/business/integrations/formspark-update-intents/<key-__-joined>.yaml`, schema `formspark-update-intent-v1`, written temp+rename like `saveReceipt`.
- `integrations/formspark/provision-run.ts` — exported `record`, `requiredEnv`, `sameStrings`, `scopeProblems`, `REQUIRED_SCOPES` for reuse (DRY); no behavior change.
- `integrations/formspark/README.md` — `update` command line (the plan's one doc).
- `integrations/tests/formspark-update.test.ts` — criterion tests (committed red at `f8a30a17d`; fixture moved under `.temp/` for bare-import resolution in `5b9fe6d67` with `Test-Change:` trailer).

Pass artifacts (not on the branch): `proofs/g7c-update-proof.ts` — the criterion-7 live harness.

## Commands run

- `akrogon run-check --name formspark-update-tests -- bun test ./integrations/tests/formspark-update.test.ts` → red at plan.synthesis (`Cannot find module '../formspark/update-run'`), green at head: 32 pass / 0 fail — `check formspark-update-tests: 0 .../check-formspark-update-tests-1792323766427-1876098.log`
- `akrogon run-check --name formspark-suite -- bun test ./integrations/` → 491 pass / 0 fail — `check formspark-suite: 0 .../check-formspark-suite-1792323767237-1876170.log`
- `akrogon run-check --name formspark-update-typecheck -- bunx tsc --noEmit --strict ... update-run.ts update-input.ts` → exit 2 with only the pre-existing `provision-run.ts:350` narrowing error (present identically on HEAD before this leaf; the file isn't covered by any project tsconfig gate); new files clean — `check formspark-update-typecheck: 2 .../check-formspark-update-typecheck-1792323760690-1873460.log`
- `akrogon run-check --name formspark-update-lint -- bunx biome lint integrations/formspark integrations/tests/formspark-update.test.ts` → exit 0; 20 warnings all pre-existing in `doctor.ts`, `input.ts`, `settings.ts`; none in new files — `check formspark-update-lint: 0 .../check-formspark-update-lint-1792323735384-1864648.log`
- `akrogon verify` → green on `5b9fe6d6749049aa28ab81585699c6ccea5411cd` — `verify cheap: 0 .../check-cheap-1792323814486-1879789.log`

## Done-criteria proof

| Criterion | Proof | Result |
|---|---|---|
| 1. Per-field PATCH + read-back + mapped receipt + ack gate | `formspark-update.test.ts` criterion-1 describe block through `runIntegrationCli` on `5b9fe6d67` | green (each field PATCHes alone; spam words stored as sha256; ack rejection throws) |
| 2. Rejection before any request | criterion-2 cases, stubbed call log empty | green (protected/unknown fields, empty/null spam words, bad recipients, oversize inputs, `unknown-key`) |
| 3. Identity mismatch after read-only checks | criterion-3 cases: missing scope, invisible workspace, workspace/name mismatch, 404 form, creating receipt | green (zero PATCH, receipt unchanged) |
| 4. Unrelated drift reported, never adopted | drift tests on first and reconciling runs | green (info reports drift; PATCH excludes drifted field; receipt keeps recorded value) |
| 5. Interruption cases | intent-file tests: post-PATCH reconcile by GET, post-save retire, conflicting change refused | green (zero PATCH on both reconciles; `intent-conflict` preserves the file) |
| 6. Botpoison/identity/workspace unchanged | assertion that PATCH body never carries `spamProtection`/`name`/`workspaceId`; receipt identity fields unchanged | green |
| 7. Real G7c update | `bun --env-file=<holder>/.env proofs/g7c-update-proof.ts <worktree>` on `5b9fe6d67`, ~1 min wall time | green: POST 201 `akrogon-proof-20261018-1` (`Qgd3IkMxr`), seeded receipt, real `update` PATCHed `emailThreading` true→false only, read-back verified, DELETE 204 + GET 404 + list absence (count back to 15) — `check g7c-update-proof: 0 .../check-g7c-update-proof-1792323781273-1878322.log`, recorded in `readiness.yaml` |

## Grant usage

G7c (one disposable form per pass): used exactly one form, `akrogon-proof-20261018-1` / `Qgd3IkMxr`; operations used: GET /me, GET /workspaces (via `client.listAll`), GET /forms list, POST /forms, GET /forms/{id} ×3, PATCH via the real command, DELETE, GET 404, list absence. Deleted and absence-confirmed. No leftovers; nothing else touched.

## Known limitations

- Live proof exercised `emailThreading` only per G7c; the other three writable fields are proven at the stubbed boundary plus the prior G7a probe (real PATCH of `emailThreading` + `customSpamWords`).
- `update` does not check workspace plan/quota (that gate stays provision-specific); membership is the update contract.
- Concurrent same-key updates are last-writer-wins, same as provision's receipt writes.


## check.repair B — 2026-10-18

Repaired head `9a6ef70ea5adccef08ee5413cdd38e540ac0862e`, same base, no refresh. B F1 (workspace), B F2 / A F1 (intent identity and schema), and B F3 (receipt-based delta) are repaired in separate test/fix commit pairs. See review-B.md for fail-before/pass-after commands and logs.

Current planned update tests: 44 pass / 0 fail (`check repair-b-update-tests: 0 implementation/check-repair-b-update-tests-1792324188314-2085574.log`). Current unchanged G7c harness: real update passed and disposable yEzOgIqdN was deleted with GET 404 and list absence confirmed (`check repair-b-g7c-proof: 0 implementation/check-repair-b-g7c-proof-1792324204560-2094104.log`). Required akrogon verify: green (`verify cheap: 0 implementation/check-cheap-1792324238909-2096445.log`). No merge checks run here. No handoff, operator action or leftover fixture.
