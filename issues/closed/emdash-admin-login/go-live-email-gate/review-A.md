# Review A: go-live-email-gate

Base: `c0d1796ddbef8b1ab4a5a68156ad58add408bfec`. Reviewed head: `bcf6837da41709130307f8eee81c26bb7f42bcad`.
Debate: `no` — no positions/rebuttals expected.

## Diff inspected

`git diff c0d1796dd..bcf6837da` — three commits:

- `791950ef0` test(launch): adds `email-ready` cases + the doc-content test to `launch-sequence.test.ts` (`Test-Change` trailer present on the commit).
- `f7a0999ce` feat(launch): `--email-ready` mode — `LaunchCliMode` union + `takeMode` branch + dedicated `parseArgs` validation (project/registry/deploy-config only), `cliMain` dispatch passing `deps?.fetch`, exported `runEmailReady`, extracted `resolveLaunchAdmin`/`launchBaseUrl` shared with `runLaunch`.
- `bcf6837da` docs(launch): `go-live-ready.md` (`registry_path` input, `--email-ready` run block + halt wording before the callback confirmation, receipt question, two passkey statements) and the `SKILL.md` subroutines-table row.

## Verification evidence

- Criterion proofs on `bcf6837da`: `email-ready-ok` 0, `email-ready-fail` 0, `email-ready-doc` 0 (logs `implementation/check-email-ready-ok-1792655926225-3576826.log`, `check-email-ready-fail-1792655926576-3576914.log`, `check-email-ready-doc-1792655926871-3577000.log`).
- `akrogon verify` green on `bcf6837da` — receipt `implementation/check-cheap-1792655963551-3579646.log`.
- I re-ran nothing: no code change since A's green runs, no missing evidence, no specific concern. Diff read in full against plan D1–D10.

## Judgments

- D1–D7 implemented as planned. Helper extraction is verbatim: `resolveLaunchAdmin` reproduces the `LAUNCH_GUARD_FAILED` block (`adminEnvName` string/empty check, `readSecret` gate); `launchBaseUrl` is the same strip; `runLaunch` now passes `config.worker.workers_dev_url` to `workerGatePlan` where it previously passed the same-stripped-value local — the gate plan field was the un-stripped `baseUrl` variable at base, and at base `workerGatePlan` received `baseUrl` (un-stripped); diff confirms `workerGatePlan(workerTag, adminEmail, config.worker.workers_dev_url)` — same field value, no behavior change.
- Criterion 1: one POST, URL built on the stripped base, `Authorization: Bearer` from `readEnvFileValue(<project>/.env, "EMDASH_TOKEN")`, `X-EmDash-Request: 1`, `Content-Type: application/json`, body `{to: admin}` resolved via registry `admin_email_env` env name — test asserts the real header (standing-design's real-bearer rule), call count, and no token in output.
- Criterion 2: `res.ok` AND `envelopeData(...)["success"] === true` pass check — a non-2xx carrying a success envelope fails because `res.ok` is false, matching "only a 2xx with … passes". `status=none` on thrown fetch and missing token; `body=` carries response text (truncated at 400) or thrown message; token never enters detail and `registerSecret` covers any incidental occurrence.
- Criterion 3: doc input declared, run line, receipt question, both passkey statements, SKILL.md row updated; `emdash-go-live-ready` phase stays last in `extension.yaml` (unchanged).
- Exclusions held: no new script files, no changes to `verify-go-live.ts`, `deploy-core.ts`, `setup-claim.playwright.ts`, `admin-session.ts`, no `merge_checks` added.
- `Test-Change:` trailer on `791950ef0` names the added cases and that no existing expectation changed — matches the path rule for `test/launch-sequence.test.ts`.
- No `AREA.md` touched. No `learnings/LESSONS.md` line removed.
- Report gaps: none material. U1's `launch-sequence-u1` red on the doc test is explained by wave order and the post-land rerun is green.

## Findings

### Fixes

None.

### Nits

- N1 — `SKILL.md` routes table (line ~166) describes `go-live-ready` as "Confirms the OAuth callback before go-live" but the route now also halts on `--email-ready` failure. Reproduction: read the row beside the subroutines-table row which lists `registry_path`. Deferred because the row links the subroutine doc which is the authoritative contract and the description is a summary, not a claim of exclusivity. Would promote to a Fix if a dispatch/selection consumer ever matches on this one-liner rather than the subroutine frontmatter — `skills:scan` and `scan-skill-shape` check frontmatter shape, not prose, so no mechanical consumer exists today.

## Verdict

nits
