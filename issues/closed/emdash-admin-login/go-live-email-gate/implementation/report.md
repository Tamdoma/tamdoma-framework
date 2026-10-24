# Implementation report: go-live-email-gate

Base: `c0d1796ddbef8b1ab4a5a68156ad58add408bfec` (AKROGON_BASE, origin/main at refresh).
Committed head: `bcf6837da41709130307f8eee81c26bb7f42bcad`.
Mode: delegated (config `implement: subagents`), one wave of two workers, worktrees `go-live-email-gate-u1`/`u2`, both removed after landing.

## Changed files and reasons

- `791950ef0` test(launch): `launch-sequence.test.ts` — red criterion tests written at plan.synthesis (`Test-Change` trailer on the commit).
- `f7a0999ce` feat(launch): `launch-core.ts` — D1–D7: `--email-ready` in `LaunchCliMode`/`parseArgs`/`cliMain`; `runEmailReady` reusing `validateRegistry`/`validateDeployConfig`/`parseYamlFile`, `readEnvFileValue(<project>/.env,"EMDASH_TOKEN")`, `envelopeData`/`parseJsonBody`; extracted `resolveLaunchAdmin` and `launchBaseUrl` shared with `runLaunch` (no behavior change; `runLaunch` passes `config.worker.workers_dev_url` to `workerGatePlan` inline, same value).
- `bcf6837da` docs(launch): `go-live-ready.md` — `registry_path` required input, `--email-ready` run block + halt wording before the callback confirmation, receipt question, two passkey statements; `SKILL.md` — `launch/go-live-ready` row lists `registry_path`. (D8)

Worker returns: U1 commit `5962a747` → cherry-picked as `f7a0999ce`; U2 commit `2f090dc0` → cherry-picked as `bcf6837da`. U1's whole-file run showed 35 pass / 1 fail where the fail was U2's doc test (`launch-sequence-u1` log); green after U2 landed (`launch-sequence-u2` log).

## Commands run and proof results

| proof | command | commit | result |
|---|---|---|---|
| changed-tests after U1 pick | `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` (`check launch-sequence-u1`) | `f7a0999ce` | 1 (35 pass, doc test red — U2 not yet landed) — log `implementation/check-launch-sequence-u1-1792655909397-3574765.log` |
| changed-tests after U2 pick | same (`check launch-sequence-u2`) | `bcf6837da` | 0 (36 pass) — log `implementation/check-launch-sequence-u2-1792655912719-3575126.log` |
| criterion 1 | `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t "email-ready: posts"` (`check email-ready-ok`) | `bcf6837da` | 0 — log `implementation/check-email-ready-ok-1792655926225-3576826.log` |
| criterion 2 | `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t "email-ready: halts"` (`check email-ready-fail`) | `bcf6837da` | 0 — log `implementation/check-email-ready-fail-1792655926576-3576914.log` |
| criterion 3 | `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t "go-live-ready doc"` (`check email-ready-doc`) | `bcf6837da` | 0 — log `implementation/check-email-ready-doc-1792655926871-3577000.log` |
| `akrogon verify` (all `checks`, fresh checkout) | head `bcf6837da` | green — receipt `implementation/check-cheap-1792655963551-3579646.log`, wall time ~1 min for the visible tail; full receipt records the run |

Refresh: fetched `origin`, rebased `go-live-email-gate` onto `origin/main` — already up to date; no conflicts; `AKROGON_BASE` unchanged (`c0d1796dd`). No fetch or refresh errors.

## Criterion mapping

1. Exactly one POST with `Authorization: Bearer`, `X-EmDash-Request: 1`, body `{to: admin}` — `email-ready: posts` green on `bcf6837da` (asserts call count, URL join, headers, body, `email-ready: ok`, no token in output).
2. 503 `EMAIL_NOT_CONFIGURED`, non-2xx success envelope, thrown fetch → `EMAIL_READY_FAILED` with method/URL/status-or-none/body, token absent — `email-ready: halts` green on `bcf6837da`.
3. Subroutine input + run line + receipt question + passkey statements; SKILL.md row — `go-live-ready doc` green on `bcf6837da`.

## check.fix 2026-10-22 (review-B F1, F2)

Prior reviewed base/head: `c0d1796dd` / `bcf6837da`. Handed-off base/head: `c0d1796dd` / `09f2a259f61306c36616c3a560eda51163ef5c4d`. Refresh reran fetch + rebase — still up to date; no branch move, no conflicts.

Plan corrections: two dated `## Implementation notes` lines appended to `plan.md` — F1's corrected rule (recordings consumed verbatim, committed under `test/recordings/emdash-launch/`) and F2's corrected rule (fixed-reference mechanical checks only; meaning judged by seat and recorded here). The criterion-map rows for 1 and 3 were updated to match.

Repairs (one commit each):

- F1 `46e4cc6ae`: criterion-1's fake fetch now serves `test/recordings/emdash-launch/email-ready-post.json` — the chart's `post.json` copied byte-identical (200, `Test email sent to <TAMDOMA_EMDASH_ADMIN_EMAIL redacted>`); the 503 case serves committed `email-ready-503.json`, EmDash 1.0.1's literal `apiError` body with provenance recorded in-file. The outgoing `to` assertion still derives only from the fixture registry's `admin_email_env`. `Test-Change` trailer cites the finding.
- F2 `09f2a259f`: doc test drops the three `toContain` prose assertions; keeps `registry_path`, `--email-ready`, `--registry <registry_path>` and the SKILL.md row checks; title updated. `Test-Change` trailer cites the finding.

Proofs rerun on `09f2a259f` (each changed since its last green — test file and new fixtures are inputs of all three):

- `check email-ready-ok: 0` — `implementation/check-email-ready-ok-1792656317020-3794228.log`
- `check email-ready-fail: 0` — `implementation/check-email-ready-fail-1792656317403-3794314.log`
- `check email-ready-doc: 0` — `implementation/check-email-ready-doc-1792656317738-3794394.log`
- whole file: `check launch-sequence-full: 0` (36 pass) — `implementation/check-launch-sequence-full-1792656320171-3794592.log`
- `akrogon verify` green on `09f2a259f` — receipt `implementation/check-cheap-1792656350727-3794963.log`

## Criterion-3 seat assessment (F2's required record)

Read `go-live-ready.md` on `09f2a259f` as a consumer would. Assessment: the file (a) declares `registry_path` as a required path input with the launch.md description; (b) runs `launch-core.ts --email-ready` with `--project`/`--registry`/`--deploy-config` before the `launch.json` callback confirmation and says "Halt on non-zero with its code and detail" — failure of the mode halts the checkpoint; (c) asks the operator to confirm the email arrived in the admin inbox and halts when it did not — the receipt question exists and gates go-live; (d) states to the operator that passkeys registered on workers.dev stop at cutover and that a passkey is registered on the domain after `go-live-checks` — both locked statements present. The `emdash-go-live-ready` phase still runs last (extension.yaml untouched); `go-live-checks` still carries the domain sign-in. Criterion 3's intent is met by meaning, not just substring.

## Known limitations

- Pass verifies `res.ok` plus `data.success === true`; a 2xx with the same envelope shape but `success` nested differently fails as designed.
- Error body is truncated at 400 chars in the `EMAIL_READY_FAILED` detail — sufficient for the recorded EmDash bodies; the full body is not persisted anywhere (design: no evidence file).
- The check proves the selected provider delivers, not that it is `cloudflare-email` (accepted narrowing B,C).

## Unverified criteria

None.
