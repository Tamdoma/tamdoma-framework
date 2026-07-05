---
name: connectors/provision
parent_skill: dev-lens-connector
version: "1.0.0"
description: |
  Provision the Lens project surface for a client: ensure-project, the
  operator id-paste pause, ensure-mockup-host, ensure-domain, and mint-key —
  idempotent across re-runs.
inputs:
  required:
    - key: project_name
      type: string
      description: "Lens project name; ensure-project matches by name or client_slug."
    - key: mockup_host
      type: string
      description: "Host for ensure-mockup-host --host; a no-op when the partner record already carries one."
outputs:
  - key: provision_report
    type: log
    description: "Per-command outcomes, the project id, and the client_slug."
---

# Subroutine: connectors/provision

## Purpose

Take the partner from "project doesn't exist" to "key minted and domain registered" through the guarded `ensure-*` lane, modeling the operator id-paste pause explicitly instead of pretending provisioning is one uninterrupted pass. Idempotent: every command in the lane is safe to re-run. This is a leaf-static executable subroutine.

## Env Preconditions Per Command

| Command | Needs `LENS_PARTNER_API_KEY_PROD` | Needs `LENS_PROJECT_ID_PROD` | Needs `LENS_PROJECT_API_KEY_PROD` |
|---|---|---|---|
| `ensure-project` | yes | no (runs before it exists) | no |
| `ensure-mockup-host` | yes | no | no |
| `ensure-domain` | yes | yes | no |
| `mint-key` | yes | yes | no (produces it) |

A missing env precondition surfaces as the runner's own typed error; propagate it as `HALT: LENS_RUNNER_COMMAND_FAILED` naming the env var and the paste/bootstrap step that produces it. Never invent or write env values — the operator owns the root `.env`.

## Process

### Step 1: Ensure Project

```bash
bun run integration lens ensure-project --name "<project_name>" --confirmed-by-user true
```

- Existing project (matched by name or `client_slug`) → no-op reporting the existing ids; continue to Step 3.
- Created project → the command prints the project API key plaintext once (never copy it into any artifact or log) and instructs pasting the project id into the root `.env` as `LENS_PROJECT_ID_PROD`. Continue to Step 2.

### Step 2: Operator Id-Paste Pause (HALT/WAIT)

When Step 1 created the project, report the new project id and HALT in a wait state:

```text
Lens project <project_id> was created for "<project_name>".
Paste the id into the root .env now:

  LENS_PROJECT_ID_PROD=<project_id>

Also store the one-time project API key printed above as LENS_PROJECT_API_KEY_PROD.
Re-invoke connectors/provision when both are saved; completed steps are idempotent no-ops.
```

`ensure-project` runs before `LENS_PROJECT_ID_PROD` exists; `ensure-domain` and `mint-key` require it. The pause is a first-class contract step, not an error. The re-invoked run passes through Step 1 as a no-op.

### Step 3: Ensure Mockup Host

```bash
bun run integration lens ensure-mockup-host --host "<mockup_host>" --confirmed-by-user true
```

When the partner record already carries a `mockup_host`, the command reports it and exits without mutating (it never overwrites). A reported value that differs from `handoff.inputs.mockup_host` is surfaced in the log verbatim with the command's own correction guidance; it is not a halt.

### Step 4: Ensure Domain

```bash
bun run integration lens ensure-domain --confirmed-by-user true
```

Reads the partner's `mockup_host` and registers it on the configured project with `mode: exact`. A 409 `DOMAIN_EXISTS` is idempotent success. A failure naming `ensure-mockup-host` means Step 3 has not landed; propagate as `HALT: LENS_RUNNER_COMMAND_FAILED` with that prerequisite named.

### Step 5: Mint Project Key

```bash
bun run integration lens mint-key
```

- Fresh mint → the plaintext prints once; instruct the operator to store it as `LENS_PROJECT_API_KEY_PROD` in the root `.env`. Never copy the reveal into any artifact or log.
- Already-active key → masked metadata only; if the operator has lost the plaintext, name `rotate-key --confirmed-by-user true` as the remedy without dispatching it.

### Step 6: Review-State Write

Record the provisioned facts this subroutine owns through `scripts/libraries/review-state.ts`: `project_id`, `client_slug`, `mockup_host` into `<deliverable_dir>/_lens-review/session.json` whenever `handoff.inputs.deliverable_dir` is present (it always is in the ordered client-review trio); when it is absent, report the values in the execution log — publish will seed the session from this same-invocation report, never from `.temp/` artifacts. Atomic whole-file rewrite; no secret values.

### Final Step: Report

Log per-command outcomes (no-op vs created/updated), the project id, the `client_slug`, and any wait state entered.

## Return

```
DONE
Log: [handoff.outputs.log_path]
```
