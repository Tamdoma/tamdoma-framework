# Unit U1: `--email-ready` mode in launch-core.ts

Worktree: `/home/ivan/.akrogon/worktrees/framework/go-live-email-gate-u1` (detached at the leaf's HEAD; install deps there before tests: `flock "$(git rev-parse --git-path akrogon-install.lock)" bun install --frozen-lockfile --backend=copyfile`).

## 1. Goal

Add an `--email-ready` mode to `launch-core.ts` that POSTs one EmDash test email to `<workers_dev_url>/_emdash/api/settings/email` and halts on anything but a 2xx `{success:true, data:{success:true}}` envelope. Plan decisions D1–D7, D10.

## 2. Acceptance criteria

1. `cliMain(["--email-ready","--project",P,"--registry",R,"--deploy-config",D], {fetch: fake})` sends exactly one `POST <workers_dev_url without trailing slashes>/_emdash/api/settings/email` with headers `Authorization: Bearer <EMDASH_TOKEN from <project>/.env>`, `X-EmDash-Request: 1`, `Content-Type: application/json`, body `{"to": <admin email>}` where the email comes from env var named by registry `emdash.admin_email_env`; prints `email-ready: ok` and returns.
2. A POST answered 503 `EMAIL_NOT_CONFIGURED`, a non-2xx status carrying a success envelope, or a throwing fetch throws `CodedError` code `EMAIL_READY_FAILED` carrying method `POST`, the URL, `status=<number|none>` and body/thrown message; the token value appears in no output.
3. `parseArgs` accepts `--email-ready` only with `--project --registry --deploy-config`, refusing `--evidence-dir`, `--conversion-receipt`, `--handoffs`, `--composition-maps`; the "exactly one mode" error names all four modes.

The already-committed tests are the proof: `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` cases `email-ready: posts …` and `email-ready: halts …` are red at HEAD (`USAGE: unknown argument "--email-ready"`) and must go green. You write and edit no test; if a planned test is wrong or stays red when your code is correct, return a mismatch.

## 3. Read-first

- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — `runLaunch` lines ~600–660 hold the registry/deploy parse, the `gate:admin-email` block (`LAUNCH_GUARD_FAILED` errors), the `workers_dev_url` trailing-slash strip and `readEnvFileValue(<project>/.env, "EMDASH_TOKEN")`; `envelopeData`/`parseJsonBody`/`registerSecret` exist; `parseArgs` and `cliMain` sit at the file end.
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` tail — the committed red tests with the exact fixture and assertions.
- Skill folder `ponytail.md` (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Only file owned: `.claude/skills/dev-build-emdash/scripts/launch-core.ts`.

- Extract the admin-email block inside `runLaunch` (account find + `emdash.admin_email_env` check + `readSecret` + both `LAUNCH_GUARD_FAILED` throws) into private `resolveLaunchAdmin(registry, config): { adminEmail }`; `runLaunch` keeps its behavior through the helper. Same for the URL strip → private `launchBaseUrl(config): string`.
- New export `runEmailReady(input: { projectRoot; registryPath; deployConfigPath }, deps?: { fetch?: typeof globalThis.fetch }): Promise<void>`: `validateRegistry`/`validateDeployConfig`/`parseYamlFile` on the two paths, `resolveLaunchAdmin`, `readEnvFileValue(env, "EMDASH_TOKEN")` (missing/absent → `EMAIL_READY_FAILED`, status `none`, missing-key detail; never process.env), `registerSecret(token)`, one POST as above. Pass requires `res.ok` AND `envelopeData(parseJsonBody(text))["success"] === true`. Else `EMAIL_READY_FAILED` with `method=POST`, `url`, `status=<number|none>`, `body=<text|thrown message>`. Success prints `email-ready: ok`. Token never enters the error detail.
- `parseArgs`: add `--email-ready`; `LaunchCliMode` gains `"email-ready"`; new validation branch requiring project/registry/deploy-config and refusing the other modes' flags.
- `cliMain`: `email-ready` branch before the recover fallthrough, calling `runEmailReady` with `deps?.fetch` (`LaunchCliDeps.fetch` exists).

No prerequisite units; no shared test resource (the test file is committed on the lane, you own none of it).

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file — planned tests are A's; a wrong/red one returns a mismatch with evidence.
- Do not touch `recoverGateClose`, `verify-go-live.ts`, `deploy-core.ts`, `.env` handling beyond the named read, or the SKILL/subroutine docs — outside this unit's scope.
- Do not add flags, retries, output files or evidence writes — design locks one POST, one error code, no evidence file.
- Do not fall back to `process.env` for the token — the design reads `<project>/.env` via `readEnvFileValue` only.
- Keep error detail free of the token value (skill invariant: names only).
- Exception for any of the above: a revised brief from A.

## 6. Ordered steps

1. Read the listed launch-core.ts regions and the new test cases; run the two failing tests once to confirm red.
2. Extract `resolveLaunchAdmin` + `launchBaseUrl`; wire `runLaunch` through them (no behavior change).
3. Add `runEmailReady`, the `--email-ready` parse branch and the `cliMain` dispatch.
4. Run the section-7 commands; iterate to green.
5. Commit only `launch-core.ts` with message `feat(launch): --email-ready mode sends one EmDash test email before go-live`; return the report.

Advisory size: 1 file, under 15 turns.

## 7. Commands

- `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t "email-ready"` (your targeted run; keep output via `akrogon run-check --name email-ready-u1 -- <cmd>`)
- `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` (whole file before committing — helper extraction must not regress)

## 8. Done-when, evidence and report

Green on both commands above on your committed head; commit ID returned with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
