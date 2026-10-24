# Brief: go-live-email-gate

## What

A new `--email-ready` mode of `launch-core.ts`, run by the `go-live-ready` checkpoint before baseline go-live, sends one EmDash test email: `POST <workers_dev_url>/_emdash/api/settings/email` `{ "to": <agency admin email> }`, reusing the registry, deploy config, base URL and saved-token reads `runLaunch` already has. (C) Only a 2xx with `{ success: true, data: { success: true } }` passes; anything else halts with one coded error carrying method, URL, status and body and no credential. (B) EmDash answers `503 EMAIL_NOT_CONFIGURED` when no provider is active, so no separate provider check exists; the check proves the selected provider delivers, not that it is `cloudflare-email`. (B,C) `go-live-ready.md` runs it, asks the operator to confirm the email arrived, and states that passkeys registered on workers.dev stop at cutover and that a passkey is registered on the domain after `go-live-checks`.

## Why

Go-live moves `EMDASH_SITE_URL` to the domain and turns off workers.dev, so every passkey registered before cutover stops working. Magic-link email is then the only admin sign-in, and `magic-link/send` reports success even when the send fails. A site with broken CMS email locks its operator out after cutover (Tamdoma/tamdoma-framework#354, #353). Nothing checks email before the switch today.

## Done-criteria

1. `launch-core.ts --email-ready --project <path> --registry <path> --deploy-config <path>` run through `cliMain` with an injected fake fetch serving the POST response recorded at charting exits 0 after exactly one POST to `<workers_dev_url without trailing slash>/_emdash/api/settings/email` with `Authorization: Bearer <EMDASH_TOKEN from <project>/.env>`, `X-EmDash-Request: 1` and body `{ "to": <admin email> }`, the admin email resolved through registry `emdash.admin_email_env`. (C)
2. A POST answered with the recorded `503 EMAIL_NOT_CONFIGURED` body, a non-2xx status carrying a success envelope, or a fetch that throws halts with `EMAIL_READY_FAILED` carrying method, URL, status (or `none`) and body (or the thrown message), and no output contains the token value. (B)
3. `subroutines/launch/go-live-ready.md` takes a `registry_path` input, runs the mode, halts on its failure, asks the operator to confirm the email arrived before go-live, and states that workers.dev passkeys stop at cutover and that the operator registers a passkey on the domain after `go-live-checks`; the `SKILL.md` `launch/go-live-ready` row lists the new input.
