# Live Smoke Evidence — Lens Provisioning Commands

Date: 2026-07-05. Operator-confirmed production writes (`--confirmed-by-user true` on every write), run from the `lens-runner-commands` worktree against production Lens (`/v1`). All identifiers below are non-secret; key material appears as masked metadata only.

## ensure-project

- Run 1 (create): `created: true`, projectId `d7e54204-9815-42a1-b017-992302b25eb3`, clientSlug `smoketest`, masked key metadata `lenspk_bawfu…LQxA`. One-time key plaintext revealed once to the operator terminal; operator pasted key and project id into the root `.env`. Result and artifact JSON carried masked metadata only.
- Runs 2 and 3 (idempotence): both `created: false` with identical projectId/clientSlug and the explicit no-key-material console line.
- Artifact: `.temp/integrations/lens/d7e54204-9815-42a1-b017-992302b25eb3/ensure-project.latest.json` (project-scoped path confirmed).

## ensure-mockup-host

- Both runs reported `updated: false`, `mockupHost: mockups.mdconsultingny.com` — the partner record already carried this exact value before the smoke, so the absent→set PATCH lane could not be exercised live (it remains covered by unit tests). The never-overwrite guard was exercised twice, non-mutating, with the documented correction-lane message.
- Artifact: `.temp/integrations/lens/ensure-mockup-host.latest.json` (unscoped path confirmed — no projectId in payload).

## ensure-domain

- Run 1: `created: true`, domainId `c34b9c32-c11e-420b-bbda-c70eb9628bd8`, host `mockups.mdconsultingny.com`, mode `exact`.
- Run 2: `created: false` via the code-checked 409 `DOMAIN_EXISTS` recovery, same domainId.
- Artifact: `.temp/integrations/lens/d7e54204-9815-42a1-b017-992302b25eb3/ensure-domain.latest.json`.

## ensure-review-link

- Run 1: `created: true`, reviewLinkId `176cc8b1-2e2f-4b90-995d-a4dd25e8890f`, startUrl `https://mockups.mdconsultingny.com/`, shareable url returned. `reviewToken` absent from result and artifact.
- Run 2: `created: false`, reused the same reviewLinkId via normalized-startUrl matching.
- Artifact: `.temp/integrations/lens/d7e54204-9815-42a1-b017-992302b25eb3/ensure-review-link.latest.json`.

## Incident Note

During the first `ensure-domain` attempt the operator's `.env` had the project API key pasted into `LENS_PROJECT_ID_PROD`. Lens answered 404 `PROJECT_NOT_FOUND` and nothing was written, but the typed error's route echoed the key plaintext into error text (the command's own reveal discipline was not at fault — the secret arrived via the project-id env var). Remediation recorded: operator corrected `.env`, and a `rotate-key` run is recommended to invalidate the exposed key. Observation for future hardening: `getLensProjectId` consumers could shape-check the id before embedding it in routes.

## Cleanup

- The `SmokeTest` project either becomes the real buildout project or is archived manually in the Lens UI (no runner archive command by design).
- The temporary `.env` copy inside the worktree must be deleted before merge (operator-run; the file is gitignored).
