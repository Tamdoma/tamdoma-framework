---
name: connectors/doctor
parent_skill: dev-lens-connector
version: "1.0.0"
description: |
  Verify partner identity, integration health, the Lens partner record, and
  mockup-host reachability before any provisioning or review round.
handoff_output_mode: log-only
inputs:
  required: []
outputs:
  - key: doctor_report
    type: log
    description: "Pass/halt report per gate, written into the execution log."
---

# Subroutine: connectors/doctor

## Purpose

Prove the preconditions every other connector subroutine assumes: the install has a partner identity, the integration runner is healthy, the Lens partner record is readable, and the partner `mockup_host` is reachable. Doctor is read-only: it dispatches no write command and mutates nothing. This is a leaf-static executable subroutine.

## Process

### Step 1: Partner YAML Gate (BLOCKING)

Read `.spec/shared/infrastructure/partner.yaml`.

- Absent → `HALT: MISSING_PARTNER_IDENTITY` naming `/admin-activate-partner` as the next operator action.
- Present but failing its schema (`_schema_version` present, non-empty `name` holding the Lens partner id) → `HALT: INVALID_PARTNER_IDENTITY`, quoting the failing field and naming `/admin-activate-partner` for repair.

These two codes and their semantics are reused verbatim from the `admin-activate-partner` consumer contract. The executable owner of this gate is `scripts/verify-connector-fixtures.ts`.

### Step 2: Runner Doctor

Run:

```bash
bun run integration lens doctor
```

Doctor checks config loading, env presence, `GET /v1/schema`, and the session exchange. A failing step in the report → `HALT: LENS_DOCTOR_FAILED`, carrying the failing step names and the runner output. Note: in a pre-provisioning environment the `env`/`session` steps legitimately report the missing project credential — treat that as informational when the current objective is provisioning (the partner lane owns its own credentials), and as a halt when the objective needs project-scoped commands (`pull`, `resolve`, `project`).

### Step 3: Partner Record Read

Run the read-only partner command (credential-tolerant; needs only `LENS_PARTNER_API_KEY_PROD`):

```bash
bun run integration lens partner
```

It exchanges the partner key command-locally with scope `partner.read`, performs `GET /partner`, never mutates, and writes `.temp/integrations/lens/partner.latest.json`. A failure propagates as `HALT: LENS_RUNNER_COMMAND_FAILED` with the `LensHttpError` context. Confirm the returned partner record `id` matches the partner YAML `name` (the stored partner id). The returned display `name` is not an identity comparison field. An id mismatch is `HALT: INVALID_PARTNER_IDENTITY` naming both id values.

### Step 4: Mockup-Host Reachability Probe

From the partner record's `mockupHost`:

- When `mockupHost` is `null`, report that no active mockup host is promoted yet and name `connectors/provision` (`ensure-mockup-host` → operator CNAME → `refresh-mockup-host`) as the next step. This is a report, not a halt — a fresh install or pending DNS setup legitimately has no active host yet.
- When set, run:

```bash
bun .claude/skills/dev-lens-connector/scripts/probe-mockup-host.ts --host <mockupHost>
```

Reachability is two-tier by contract: this probe asserts only that HTTPS succeeds at the TLS/HTTP layer — ANY status passes, because the Mockups Worker legitimately serves 404 before the first upload. A root 404 proves reachability, never Worker identity; identity is asserted post-upload by `connectors/publish`.

### Step 5: Operator DNS Prompt (Wait State)

When the probe fails, `HALT: MOCKUP_HOST_UNREACHABLE` with the probe's classified cause (`dns` / `tls` / `timeout` / `other`) and this exact operator prompt:

```text
The Lens mockup host <mockupHost> is not reachable (cause: <cause>).
Add these DNS records at your DNS provider, then re-run doctor after propagation:

  <mockupHost>.  300  IN  CNAME  <lens-mockups-worker-hostname>

If the host is a Cloudflare Workers custom domain, attach <mockupHost> to the
tamdoma-lens Mockups Worker in the Lens-side Cloudflare account instead.
This subroutine waits; it never automates DNS and never retries on a timer.
```

No DNS automation of any kind. The subroutine ends in the wait state; the operator re-invokes doctor after acting.

### Final Step: Report

Write the per-gate outcomes (partner YAML, runner doctor, partner record, reachability) into the execution log with the artifact path from Step 3.

## Return

```
DONE
Log: [handoff.outputs.log_path]
```
