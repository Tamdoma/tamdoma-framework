---
name: connectors/provision
parent_skill: dev-lens-connector
version: "1.0.0"
description: |
  Provision the Lens project surface for a client: ensure-project, the
  operator id-paste pause, ensure-mockup-host, operator CNAME pause,
  refresh-mockup-host, ensure-domain, and mint-key —
  idempotent across re-runs.
inputs:
  required:
    - key: project_name
      type: string
      description: "Lens project name; ensure-project matches by name or client_slug."
    - key: mockup_host
      type: string
      description: "Host for ensure-mockup-host --host; provisioning reports the CNAME target before refresh promotes it."
outputs:
  - key: provision_report
    type: log
    description: "Per-command outcomes, the project id, and the client_slug."
---

# Subroutine: connectors/provision

## Purpose

Take the partner from "project doesn't exist" to "key minted and domain registered" through the guarded provisioning lane, modeling the operator id-paste and CNAME pauses explicitly instead of pretending provisioning is one uninterrupted pass. Idempotent: every command in the lane is safe to re-run. This is a leaf-static executable subroutine.

## Env Preconditions Per Command

| Command | Needs `LENS_PARTNER_API_KEY_PROD` | Needs `LENS_PROJECT_ID_PROD` | Needs `LENS_PROJECT_API_KEY_PROD` |
|---|---|---|---|
| `ensure-project` | yes | no (runs before it exists) | no |
| `ensure-mockup-host` | yes | no | no |
| `refresh-mockup-host` | yes | no | no |
| `ensure-domain` | yes | yes | no |
| `mint-key` | yes | yes | no (produces it) |

A missing env precondition surfaces as the runner's own typed error; propagate it as `HALT: LENS_RUNNER_COMMAND_FAILED` naming the env var and the paste/bootstrap step that produces it. Never invent or write env values — the operator owns the root `.env`.

## Process

### Step 1: Ensure Project

```bash
bun run integration lens ensure-project --name "<project_name>" --agent-acknowledged-write true --connector-handoff "<handoff_json_path>"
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

End the run here: write the log with `result: PARTIAL` and `coverage: { residue: [...] }` naming Step 3, Step 4, Step 5, Step 6, Step 7 and Step 8 as not run, and start the reply with `HALT: LENS_PROJECT_ID_PASTE_REQUIRED`.

### Step 3: Ensure Mockup Host

```bash
bun run integration lens ensure-mockup-host --host "<mockup_host>" --agent-acknowledged-write true --connector-handoff "<handoff_json_path>"
```

The command reports the lifecycle `status`, requested `hostname`, and `dnsTarget`. When an active `mockup_host` already exists, it exits without mutating. When a different pending hostname exists, propagate the command failure as `HALT: LENS_RUNNER_COMMAND_FAILED`; replacement is an operator/dashboard action.

### Step 4: Operator CNAME Pause (HALT/WAIT)

When Step 3 reports a pending hostname, continue to [Refresh Mockup Host](#step-5-refresh-mockup-host) if the operator confirms on re-invocation that they saved the reported CNAME for this hostname. Without that confirmation, report the exact CNAME and HALT in a wait state:

```text
Lens mockup host <mockup_host> is provisioned but not active yet.
Add this DNS record at your DNS provider:

  <mockup_host>.  300  IN  CNAME  <dnsTarget>

Re-invoke connectors/provision and confirm that you saved this CNAME. Completed steps are idempotent no-ops.
```

This pause is a first-class contract step. The subroutine never automates DNS and never retries on a timer.

At this pause, end the run: write the log with `result: PARTIAL` and `coverage: { residue: [...] }` naming Step 5, Step 6, Step 7 and Step 8 as not run, and start the reply with `HALT: MOCKUP_HOST_CNAME_REQUIRED`.

### Step 5: Refresh Mockup Host

```bash
bun run integration lens refresh-mockup-host --agent-acknowledged-write true --connector-handoff "<handoff_json_path>"
```

When the command returns `promoted: false`, report the lifecycle status and tell the operator to wait for DNS or certificate propagation, then re-invoke provision and confirm that the CNAME is already saved for this hostname. Write the log with `result: PARTIAL` and `coverage: { residue: [...] }` naming Step 6, Step 7 and Step 8 as not run, and start the reply with `HALT: MOCKUP_HOST_PROPAGATION_PENDING`. This wait is a contract step, not an error. When it returns `promoted: true`, continue. When it throws for parsed lifecycle `failed` or propagates a `LensHttpError`, surface it as `HALT: LENS_RUNNER_COMMAND_FAILED` with the route/status/code context. Do not map refresh failure to `MOCKUP_HOST_UNREACHABLE`; that code is reserved for the HTTPS probe.

### Step 6: Ensure Domain

```bash
bun run integration lens ensure-domain --agent-acknowledged-write true --connector-handoff "<handoff_json_path>"
```

Reads the active partner `mockup_host` and registers it on the configured project with `mode: exact`. A 409 `DOMAIN_EXISTS` is idempotent success. A failure naming the provision → CNAME → refresh prerequisite means Step 5 has not promoted the host; propagate as `HALT: LENS_RUNNER_COMMAND_FAILED`.

### Step 7: Mint Project Key

```bash
bun run integration lens mint-key
```

- Fresh mint → the plaintext prints once; instruct the operator to store it as `LENS_PROJECT_API_KEY_PROD` in the root `.env`. Never copy the reveal into any artifact or log.
- Already-active key → masked metadata only; if the operator has lost the plaintext, name `rotate-key --agent-acknowledged-write true --connector-handoff "<handoff_json_path>"` as the remedy without dispatching it.

### Step 8: Review-State Write

Record the provisioned facts this subroutine owns through `scripts/libraries/review-state.ts`: `project_id`, `client_slug`, `mockup_host` into `<deliverable_dir>/_lens-review/session.json` whenever `handoff.inputs.deliverable_dir` is present (it always is in the ordered client-review trio); when it is absent, report the values in the execution log — publish will seed the session from this same-invocation report, never from `.temp/` artifacts. Atomic whole-file rewrite; no secret values.

### Final Step: Report

Log per-command outcomes (no-op vs created/updated), the project id, the `client_slug`, and any wait state entered. A completed run logs `result: DONE` and `coverage: complete`. A run ended at a pause (Step 2, 4 or 5) logs `result: PARTIAL` with `coverage: { residue: [...] }` naming each step not run and starts its reply with `HALT: <CODE>`.

## Return

Completed run:

```
DONE
Log: [handoff.outputs.log_path]
```

At a pause, write `result: PARTIAL` and `coverage: { residue: [...] }` naming each step not run. Start the reply with the step's halt code:

```
HALT: <CODE>
Log: [handoff.outputs.log_path]
```
