# Formspark integration

Form provisioning and diagnosis for client sites through the Formspark public API: creates one named form per declared purpose with the standard agency settings (recipients, custom spam words, automatic spam filter, threading) and records the result in the client receipt.

## Commands

- `bun run integration formspark doctor` — config, env, token scope, and workspace checks (credential-tolerant); reports every workspace the token sees with plan, remaining `submissionsQuota` and form count, and adds non-blocking `info` notes at 1–4,999 submissions remaining or 90+ forms — notes change neither `ok` nor the exit code, so a reader must read `info`
- `bun run integration formspark provision --input <path> --agent-acknowledged-write true` — validate the input file, create the missing forms, apply settings, and write the receipt entries (write)
- `bun run integration formspark update --key <form key> --change <JSON> --agent-acknowledged-write true` — PATCH provider-writable settings (`notificationEmails`, `customSpamWords`, `automaticSpamFilter`, `emailThreading`) on one recorded form and update its receipt entry (write)

## Credentials

All names are read from the `prod` profile and settings; values come from the root `.env`:

- `FORMSPARK_TOKEN` — Formspark API token, sent as `Authorization: Bearer` (no session exchange; this integration declares no `auth` block)
- `FORMSPARK_WORKSPACE_ID` — target workspace
- `BOTPOISON_PUBLIC_KEY` — Botpoison public key recorded per form

## Receipt

`provision` writes `.spec/shared/business/integrations/formspark.yaml` (`formspark-receipt-v1`): one entry per form key with owner, form id, workspace id, protection state, and the applied settings snapshot.

## Troubleshooting

A `action-needed` result prints every problem and pending action as JSON on stdout; fix the named input fields or do the listed dashboard paste and rerun — provision is resumable.
