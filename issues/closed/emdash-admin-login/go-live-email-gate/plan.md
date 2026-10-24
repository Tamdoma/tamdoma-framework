# Plan: go-live-email-gate

Debate is off (`debate: "no"` in state.yaml); synthesis is direct from brief + locked design + live surfaces.

## Read-first

- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — `parseArgs`, `cliMain`, `runLaunch` (lines ~600-700 hold the registry/deploy parse, `gate:admin-email` lookup, `workers_dev_url` strip, `readEnvFileValue`, `envelopeData`)
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` — `setupFixture`, `stubFetchFor`, `captureCoded`, `LaunchCliDeps` injection pattern (new cases land here per design)
- `.claude/skills/dev-build-emdash/subroutines/launch/go-live-ready.md` — current frontmatter + callback-confirmation body
- `.claude/skills/dev-build-emdash/subroutines/launch/launch.md` and `launch-preflight.md` — `registry_path` input shape to mirror
- `.claude/skills/dev-build-emdash/SKILL.md` lines ~92-93, ~143 — `go-live-ready` route entry and subroutines table row
- `issues/chart/emdash-admin-login/forks/email-proof/post.json` — recorded success body the fake fetch serves (on main)
- `/home/ivan/Work/personal/Stopsol/node_modules/emdash/src/astro/routes/api/settings/email.ts` lines 97-103 + `src/api/error.ts` — literal `503 {"success":false,"error":{"code":"EMAIL_NOT_CONFIGURED","message":"No email provider is configured. Install and activate an email provider plugin."}}` body

## Decisions

- **D1** `--email-ready` joins `LaunchCliMode` as `"email-ready"`. `parseArgs` requires exactly `--project --registry --deploy-config` for it and refuses `--evidence-dir`, `--conversion-receipt`, `--handoffs`, `--composition-maps`. The shared mode-count error names all four flags.
- **D2** The `gate:admin-email` block inside `runLaunch` (account-entry find, `emdash.admin_email_env` check, `readSecret`, `LAUNCH_GUARD_FAILED` errors) extracts to one private helper `resolveLaunchAdmin(registry, config): { adminEmail }`; `runLaunch` and the new mode both call it. Same for the `workers_dev_url` trailing-slash strip: one private helper `launchBaseUrl(config): string`.
- **D3** `runEmailReady(input: { projectRoot; registryPath; deployConfigPath }, deps?: { fetch?: typeof globalThis.fetch })`: validates registry + deploy config through `validateRegistry`/`validateDeployConfig`/`parseYamlFile` (same reads `runLaunch` makes), resolves `adminEmail` via D2, reads `EMDASH_TOKEN` from `<project>/.env` via `readEnvFileValue`, calls `registerSecret(token)` so any downstream redaction covers it.
- **D4** Missing `.env` or absent `EMDASH_TOKEN` throws `CodedError("EMAIL_READY_FAILED", ...)` with `status=none` and the missing-key detail — the same one coded error the POST paths use. No fallback to `process.env`.
- **D5** One POST to `launchBaseUrl(config) + "/_emdash/api/settings/email"` with `Authorization: Bearer <token>`, `X-EmDash-Request: 1`, `Content-Type: application/json`, body `JSON.stringify({ to: adminEmail })`. Pass requires `res.ok` AND `envelopeData(parseJsonBody(bodyText))["success"] === true`. Success prints `email-ready: ok` and returns.
- **D6** Anything else throws `EMAIL_READY_FAILED` carrying `method=POST`, `url=<full URL>`, `status=<number|none>`, `body=<response text|thrown message>`; a fetch throw records `status=none` and the thrown message as body. The token never enters the detail (URL and body carry no credential per the recorded EmDash responses).
- **D7** `cliMain` gains an `email-ready` branch between `launch` and the recover fallthrough: it builds `{ projectRoot, registryPath, deployConfigPath }` from resolved args and calls `runEmailReady` with `deps?.fetch`. `LaunchCliDeps.fetch` already exists; no new dep seam.
- **D8** `go-live-ready.md` gains required input `registry_path` (description mirrors launch.md's), keeps the launch.json/callback confirmation, gains the run line `bun .claude/skills/dev-build-emdash/scripts/launch-core.ts --email-ready --project <project_path> --registry <registry_path> --deploy-config <deploy_config_path>` (run before the callback confirmation, halt on non-zero), the operator question "did the EmDash test email arrive?", and the two statements: workers.dev passkeys stop at cutover; a passkey is registered on the domain after `go-live-checks`. `SKILL.md` `launch/go-live-ready` row lists `registry_path` in key inputs.
- **D9** Open for the plan (resolved): the phase runner supplies `registry_path` the same way it does for `launch`/`launch-preflight` — as a handoff `verified_inputs` entry bound to the site's deploy-accounts registry (`.spec/shared/infrastructure/deploy-accounts.yaml` layout). The subroutine only declares the input; no resolution code is added.
- **D10** Brief/design alignment: brief (B) and design both restrict to "proves the selected provider delivers, not that it is `cloudflare-email`" — accepted narrowing, no `selectedProviderId` check anywhere.

## Interfaces

- `runEmailReady(input: EmailReadyInput, deps?: Pick<LaunchDeps, "fetch">): Promise<void>` — new export from `launch-core.ts`.
- Private: `resolveLaunchAdmin(registry, config)`, `launchBaseUrl(config)` — shared by `runLaunch` and `runEmailReady`.
- Reused unchanged: `validateRegistry`, `validateDeployConfig`, `parseYamlFile`, `readEnvFileValue`, `envelopeData`, `parseJsonBody`, `registerSecret`, `CodedError`, `cliMain`, `parseArgs`, `LaunchCliDeps.fetch`.

## Waves

| wave | unit | paths | prerequisite |
|---|---|---|---|
| 1 | U1 launch-core mode + tests | `.claude/skills/dev-build-emdash/scripts/launch-core.ts`, `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` | planned tests committed red (done in this pass) |
| 1 | U2 go-live-ready doc | `.claude/skills/dev-build-emdash/subroutines/launch/go-live-ready.md`, `.claude/skills/dev-build-emdash/SKILL.md` | none |

Disjoint paths, no shared test resource, no ordering — one wave of 2.

Docs affected: `subroutines/launch/go-live-ready.md` and `SKILL.md` (the only agent/human docs naming `go-live-ready`); no other doc names the new mode or input.

## Criterion → proof map

| criterion | observation | command | size | rerun trigger |
|---|---|---|---|---|
| 1 (exactly one POST, headers, body, exit 0) | `cliMain(["--email-ready", ...])` with injected fetch serving the committed `test/recordings/emdash-launch/email-ready-post.json` body verbatim resolves; the single recorded call is `POST <base>/_emdash/api/settings/email` with `Authorization: Bearer <token>`, `X-EmDash-Request: 1` and JSON body `{to: <admin email>}`; `email-ready: ok` printed. Catches: wrong URL join (trailing slash), missing bearer, wrong `to` source. | `akrogon run-check --name email-ready-ok -- bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t "email-ready: posts"` | seconds | any diff touching `launch-core.ts` or the test |
| 2 (503 / non-2xx success / thrown fetch → EMAIL_READY_FAILED, no token) | same harness; three sub-cases assert `code === "EMAIL_READY_FAILED"`, message carries `POST`, URL, `status` (`503`/`500`/`none`), body detail, and neither message nor console output contains `TEST-EMDASH-TOKEN-*`. Catches: passing on 503, swallowing fetch throws, leaking the token. | `akrogon run-check --name email-ready-fail -- bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t "email-ready: halts"` | seconds | any diff touching `launch-core.ts` or the test |
| 3 (subroutine input, run, receipt question, passkey statements; SKILL.md row) | Mechanical: `go-live-ready.md` declares `registry_path` and contains the `--email-ready` run line `--registry <registry_path>`; `SKILL.md` row `launch/go-live-ready` lists `registry_path`. Seat-judged, recorded in `implementation/report.md`: the doc asks the operator to confirm the email arrived and states both passkey facts. Catches: the checkpoint shipping without the gate step or the input undeclared. | `akrogon run-check --name email-ready-doc -- bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t "go-live-ready doc"` | seconds | any diff touching `go-live-ready.md` or `SKILL.md` |

Repo runner `bun test` (toolkit `bun:test`, suite `test:emdash-launch`); each command is one direct invocation of an existing runner over cases in the commit.

No human-only blockers: the design names no env credential for this leaf (`EMDASH_TOKEN` is read from the site's `.env` at run time, not by this seat); `akrogon status` shows no `Missing:` entries.

## Planned tests (red at plan time)

In `launch-sequence.test.ts`, reusing `setupFixture()`:

- `email-ready: posts one authenticated test-email request and prints ok` — `.env` gets `EMDASH_TOKEN=<TEST_TOKEN>`; fake fetch returns `post.json`'s body; asserts one call, URL, method, `Authorization`, `X-EmDash-Request: 1`, parsed body `{to: ADMIN_EMAIL}`, log contains `email-ready: ok`, no token in output.
- `email-ready: halts EMAIL_READY_FAILED on 503, non-2xx success and thrown fetch` — three sub-cases as mapped above.
- `go-live-ready doc declares registry_path, runs --email-ready and states the cutover rules` — reads the two doc files (tracked paths in repo) and asserts the criterion-3 content.

Expected red: all three fail today — `parseArgs` throws `USAGE: unknown argument "--email-ready"` for the first two; the doc test finds no `registry_path`/`--email-ready`/receipt/passkey text.

Recorded red output:

- `email-ready-ok` (check log `implementation/check-email-ready-ok-1792655636655-3560047.log`): `CodedError: USAGE: unknown argument "--email-ready"` at `parseArgs` — the mode does not exist yet.
- `email-ready-fail` (check log `implementation/check-email-ready-fail-1792655639340-3560962.log`): `Expected: "EMAIL_READY_FAILED" Received: "USAGE"` — the mode does not exist yet.
- `email-ready-doc` (check log `implementation/check-email-ready-doc-1792655645248-3561639.log`): `Expected to contain: "registry_path"` — the subroutine declares no such input today.

## Implementation notes

2026-10-22 (check.fix, from review-B):

- F1: criterion 1's fake fetch serves the recorded chart POST body verbatim, committed as `test/recordings/emdash-launch/email-ready-post.json` (the chart's `post.json` unedited); the 503 case likewise serves the committed `email-ready-503.json` carrying EmDash 1.0.1's literal `apiError` body. Corrected rule: recordings are consumed unchanged, never reconstructed — standing-design's recorded-output rule.
- F2: criterion 3's mechanical proof checks only fixed references that run literally — `registry_path`, `--email-ready`, `--registry <registry_path>`, and the `launch/go-live-ready` SKILL.md row — while the receipt-question and passkey statements are judged by the reviewing seat's read of the doc and recorded in `implementation/report.md`. Corrected rule: no prose-format gates; function over form.
