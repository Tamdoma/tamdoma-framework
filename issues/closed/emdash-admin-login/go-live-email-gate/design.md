# Design: go-live-email-gate

## Binding decisions, verbatim

### admin-continuity Q1 (issues/chart/emdash-admin-login/forks/admin-continuity.md), A's pick under autopilot, 2026-10-21: 1a, as corrected 2026-10-21 after the operator's elegance note (A,B,C)

Q1 1a (corrected): an `--email-ready` mode of `launch-core.ts` run by the `go-live-ready` checkpoint, reusing its registry and deploy-config parsing, the `gate:admin-email` lookup through registry `emdash.admin_email_env`, the `workers_dev_url` trailing-slash strip and the `EMDASH_TOKEN` read from `<project>/.env` that `runLaunch` already does (C), sends one POST `/_emdash/api/settings/email` `{ to: <admin email> }` with `Authorization: Bearer`, `X-EmDash-Request: 1` and `Content-Type: application/json`; only a 2xx with `{ success: true, data: { success: true } }` passes (B); anything else halts with one coded error carrying method, URL, status and response body and no credential. `go-live-ready.md` runs it, asks the operator to confirm the test email arrived before go-live, and states that workers.dev passkeys stop at cutover and a passkey is registered on the domain after `go-live-checks`, whose explicit domain sign-in step stays. Reason: email is the one sign-in path that survives the rpId change on every site, and this proves it while repair is still free; EmDash 1.0.1 POST already answers `503 EMAIL_NOT_CONFIGURED` when no provider is selected, so a GET adds code without catching a login failure the POST misses, and a mode in `launch-core.ts` reuses every read the check needs instead of a new script. Accepted narrowing (B,C): the check proves the selected provider delivers, not that it is `cloudflare-email`. Rejected: a GET precheck and a separate script with its own flags (more code, no extra failure caught), 1a2 deploy-core (no token there, workers-go-live's surface), 1b keep workers.dev, 1c canonical bring-up origin, 1d origin bridge (all keep no login alive), 1e docs only (detects nothing). Limits: binding acceptance plus operator receipt prove transport, not the post-cutover magic-link URL or a fresh domain login (B).

### admin-continuity Q2, A's pick under autopilot, 2026-10-21: 2a

Q2 2a: `EMDASH_ADMIN_PASSKEY` is left as is; nothing after go-live uses it. Rejected: 2b refusal (guards a call no consumer makes), 2c re-mint (needs a domain session that does not exist yet). Standing dissent C: 2b, a named `rpId` mismatch error before browser launch for future reruns pointed at the canonical host.

### admin-continuity Q3, A's pick under autopilot, 2026-10-21: 3a

Q3 3a: the lock stays (template ships `authProviders: [github()]`, go-live-checks keeps `GO_LIVE_OAUTH_UNLINKED`); a site that removes GitHub locally diverges and is recorded only; 1a covers such a site because it gates on email. Rejected: 3b provider-conditional OAuth check (changes an operator lock outside the handed work). Standing dissent C: a convert rerun restores `github()` on such a site, so the divergence returns; B: any lock change needs operator approval.

### Carried lock

issues/closed/emdash-cms/emdash-build/emdash-launch/design.md, operator 2026-09-29: 4a GitHub or Google first admin on workers.dev, passkeys after go-live; 2a per-site GitHub OAuth app with workers.dev and domain callbacks; 3a `cloudflareEmail()` gives magic links and recovery; go-live 3a: `EMDASH_SITE_URL` changes to the domain at go-live and admin and OAuth sign-in are checked after (verify-go-live.ts `GO_LIVE_OAUTH_UNLINKED`); setup claim is agent-owned with a CDP virtual passkey. Kept unchanged.

### Exclusions

- cms-sender Q1-Q2 (pattern `from` object, write-profile fill) belong to sibling leaf `cms-sender-name`. This leaf works with either sender form: on a site with a nameless sender the verifier's POST fails and halts, which is the intended detection.
- `deploy-core.ts` go-live preconditions belong to the handed-off workers-go-live chart.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation for this leaf: the outside call is proven once at charting against a live site (`readiness.yaml` `proofs`, raw responses at `issues/chart/emdash-admin-login/forks/email-proof/` on main). The leaf commits the recorded success body and EmDash's literal `503 EMAIL_NOT_CONFIGURED` error body as fixture input, and its criteria run the real `cliMain` with the fake fetch `LaunchCliDeps.fetch` already accepts. No live run, no machinery. The bearer header is sent for real and asserted, never bypassed.

## Leaf architecture

Owned surfaces:

- `.claude/skills/dev-build-emdash/scripts/launch-core.ts`: `--email-ready` joins `--preflight`, `--launch`, `--recover-gate-close` in `parseArgs` (requires `--project`, `--registry`, `--deploy-config`; refuses the other modes' flags) and `cliMain` dispatch. Its body reuses, never copies, what `runLaunch` already holds: registry and deploy-config parsing, the `gate:admin-email` lookup (its `LAUNCH_GUARD_FAILED` errors stay), the `workers_dev_url` trailing-slash strip, and `readEnvFileValue(<project>/.env, "EMDASH_TOKEN")`. Where those are inline in `runLaunch`, extract them into one private helper both paths call. (C) It throws `EMAIL_READY_FAILED` on anything but `res.ok` with `success: true` and `data.success: true` and prints `email-ready: ok`.
- `subroutines/launch/go-live-ready.md`: a `registry_path` input (as in `launch.md`), the run line `bun .claude/skills/dev-build-emdash/scripts/launch-core.ts --email-ready --project <project_path> --registry <registry_path> --deploy-config <deploy_config_path>`, the receipt question and the passkey cutover statement.
- `SKILL.md` `launch/go-live-ready` rows: the new input and email readiness beside the callback.
- Cases in the existing launch-core test files (`launch-sequence.test.ts` or `launch-preflight.test.ts`).

State consumers: the `emdash-go-live-ready` phase stays last with the same route name, so phase-order tests hold. Open for the plan: how the phase runner supplies `registry_path`; follow `launch` and `launch-preflight`.

Excluded: new script files, `verify-go-live.ts`, `deploy-core.ts`, `setup-claim.playwright.ts`, `admin-session.ts` (`EMDASH_ADMIN_PASSKEY` stays), the pattern and write-profile (sibling leaf).
