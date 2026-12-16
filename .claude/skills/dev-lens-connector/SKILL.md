---
name: dev-lens-connector
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Consumes the Lens annotation integration through partitioned connector subroutines for mockup and built-site review: doctor, provision, publish, gallery restyle, site-host registration, site-round opening, pull, resolve, and closure verification. Every Lens byte flows through the integration runner (`bun run integration lens ...`); the skill owns operator gates, durable review round artifacts, and typed halt codes.
model: claude-opus-5-5
effort: medium
output-type: artifact
workspace: development
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
user-invocable: true
argument-hint: "[handoff-json-path]"
argument-kind: handoff
kit: {}
libraries:
  required: []
routes:
  default:
    - connectors/doctor
    - connectors/provision
    - connectors/publish
  site-review:
    - connectors/register-site-host
    - connectors/open-site-round
  pull:
    - connectors/pull
  restyle:
    - connectors/restyle
  resolve:
    - connectors/resolve
  verify-closures:
    - connectors/verify-closures
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-lens-connector "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-lens-connector "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-lens-connector "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-lens-connector "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-lens-connector "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-lens-connector "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-lens-connector "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-lens-connector "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-lens-connector "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-lens-connector "$ARGUMENTS" --page 10`


# Lens Connector

## Purpose

Take either audited mockup variants or a deployed built site to a client-ready Lens review link, keep the annotation loop moving with durable subject-specific round artifacts, and close it with a confirmed batch resolve. The skill consumes the Lens integration exclusively through `bun run integration lens <command>`; it never fetches a Lens API URL directly, never injects widget markup or CSP meta tags, never automates DNS, and never sends client-facing notifications — the operator shares the review link.

## Subroutines

| id | purpose | use when | multi-fit |
|---|---|---|---|
| `connectors/doctor` | Verify partner identity (YAML gate + read-only `partner` record), runner health, and mockup-host reachability; prompt exact DNS records and wait when the host is dead. | Before provisioning or any review round. | yes |
| `connectors/provision` | Ensure project → operator id-paste pause → mockup host → CNAME wait → refresh → domain → project key; idempotent across re-runs. | The Lens project surface for a client is not fully provisioned. | yes |
| `connectors/publish` | Generate the deterministic gallery, compose the upload, ensure one review link starting at the gallery, verify identity round-trip, write round state. | The live variants when no pick is recorded, or the refined canon when the active round published `final.html`, are ready for client review. | yes |
| `connectors/restyle` | Repaint the active round's published gallery in place from a new presentation; re-upload the round, verify the served restyle, rewrite `publish.json`. | An already-published gallery needs new brand styling. | yes |
| `connectors/register-site-host` | Register an exact built-site staging host through the guarded Lens integration command. | A workers.dev staging deployment is ready for Lens review. | yes |
| `connectors/open-site-round` | Verify the served build and exactly-once widget markers, ensure the root review link, and open durable site review state. | A successful review deployment is ready to share. | yes |
| `connectors/pull` | Run the integration pull and copy the snapshot byte-identically into `_lens-review/round-NNN/annotations.json`; report that path for refine's `annotations_path`. | The client has annotated and refine needs a fresh snapshot. | yes |
| `connectors/resolve` | Consume leaf 03's `_applied-annotations.json` and any operator closures, collect one batch confirmation covering both kinds, dispatch N single-id guarded resolves by edit proof or operator reason, record per-id outcomes, continue-then-HALT on partial failure. | A refine round is applied and its annotations should close in Lens. | yes |
| `connectors/verify-closures` | Audit resolved Lens annotations against one supplied proof manifest without mutating Lens or review state. | A resolved-state proof coverage report is needed. | yes |

When the resolved route carries no entries, plan locally from `handoff.objective` plus resolved `handoff.inputs.*`: a mockup client-review objective maps to `connectors/doctor` → `connectors/provision` → `connectors/publish`; a built-site review objective maps to `connectors/register-site-host` → `connectors/open-site-round`; a gallery-restyle objective maps to `connectors/restyle`; a snapshot-shaped objective maps to `connectors/pull`; a close-out-shaped objective maps to `connectors/resolve`; an audit-shaped objective maps to `connectors/verify-closures`. Record the chosen plan and rationale in the execution log. Halt with `INVALID_HANDOFF` when no safe mapping exists or required inputs for the planned targets are missing.

## Dispatch

Run startup before dispatch. A resolved route with entries executes exact targets in order; never reorder, skip, substitute, or use a singular target field. A resolved route with no entries delegates local planning to this skill body per the block above. Each selected `subroutines/connectors/<name>.md` file is read and executed inline within this single invocation.

## Startup

1. Read handoff JSON from `$ARGUMENTS`. If `$ARGUMENTS` is empty: `HALT: INVALID_HANDOFF`.
2. Require `$schema: handoff-v1` through canonical envelope validation; `data/lens-connector-handoff.schema.json` validates the skill-owned `inputs` only.
3. Resolve `handoff.outputs.log_path` (required).
4. Resolve the per-target required inputs declared in each selected subroutine's own front matter `inputs` for every target that will run. Never invent defaults for missing inputs.
5. Halt with `INVALID_HANDOFF` before any runner dispatch if any required field is missing.

## Halt Codes

The inventory lives in `scripts/libraries/connector-halt-codes.ts`; prose and code must never diverge. Every halt report carries: the runner command that failed (when one was involved), sanitized args (no key material), status/error output when available, and the next operator action. Runner failures propagate `LensHttpError` context (status, code, route, method) verbatim — never wrapped success-shaped.

| code | meaning | next operator action |
|---|---|---|
| `INVALID_HANDOFF` | Handoff missing/malformed, required inputs absent, or no safe local plan. | Fix the handoff and re-invoke. |
| `MISSING_PARTNER_IDENTITY` | `.spec/shared/infrastructure/partner.yaml` is absent. | Run `/admin-activate-partner`. |
| `INVALID_PARTNER_IDENTITY` | Partner YAML present but fails its schema (`_schema_version`, non-empty `name`). | Repair via `/admin-activate-partner`. |
| `LENS_DOCTOR_FAILED` | `bun run integration lens doctor` reported failing steps (pre-provisioning, a missing project credential is informational when the objective is provisioning — see `connectors/doctor` Step 2). | Fix the named step (config/env/schema/session) and re-run doctor. |
| `MOCKUP_HOST_UNREACHABLE` | HTTPS probe of the active partner `mockup_host` failed at the DNS/TLS/HTTP layer. It is not used for lifecycle refresh failures. | Apply the exact DNS records printed in the prompt; re-run doctor after propagation. Wait state — no DNS automation. |
| `MOCKUP_CONTENT_NOT_SERVED` | The mockup host answered, but the served content was missing or mismatched against the verified upload. | Consult the serving contract in the Lens integration guide and the `miss_class` context value when present. |
| `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` | Upload pre-validation found an in-scope single-slash root-absolute reference or a non-relative `<base href>` that can escape the published client prefix. | Convert the named file/tag/attribute/reference occurrences to prefix-safe relative URLs and rerun publish. |
| `SITE_HOST_UNREACHABLE` | The registered staging host failed DNS, TLS, transport, or HTTP reachability. | Restore the review deployment and retry the site-round opening. |
| `SITE_CONTENT_NOT_SERVED` | The staging host answered but its title, description, or first H1 did not match the known local built page. | Redeploy the expected source commit and retry identity verification. |
| `WIDGET_NOT_INJECTED` | The served HTML did not contain exactly one Lens runtime marker and exactly one Lens widget marker. | Repair the review wrapper/config deployment and rerun `review_deploy`. |
| `UPLOAD_COMMAND_UNAVAILABLE` | The upload command is not declared in `integrations/lens/config.yaml`. | Restore `upload` in the config's `commands` list; publish cannot mock upload success. |
| `MISSING_APPLIED_ANNOTATIONS` | Neither a readable `applied_annotations_path` manifest nor any `operator_closures` entry is present. | Run the refine round first (design-create-mockup `phases/whole-skill-mockup-refine`), or supply the operator-confirmed closures. |
| `RESOLVE_CONFIRMATION_REQUIRED` | No explicit operator confirmation covering the enumerated id set. | Confirm the current list of comments and proofs or reasons, then re-invoke with `resolve_confirmed: true` and the full `confirmed_ids` set. |
| `LENS_RUNNER_COMMAND_FAILED` | A dispatched runner command failed (env precondition, HTTP error, partial batch failure). | Follow the propagated error context; partial resolve retries revalidate every id and keep every non-2xx as a typed failure until one exact already-resolved response code is live-verified and fixture-covered. |
| `REVIEW_EVIDENCE_MISSING` | Round-1 publish has no variant-review summary, or the staged set holds no variant HTML. | Run the rendered-variants review and re-publish from the reviewed set. |
| `REVIEW_EVIDENCE_STALE` | The staged publish set differs from the accepted summary `files[]` hashes, or the summary is not accepted. | Re-stage from the reviewed variants and re-run the evidence check. |
| `LENS_PROJECT_ID_PASTE_REQUIRED` | Provision created the Lens project; `LENS_PROJECT_ID_PROD` and the one-time `LENS_PROJECT_API_KEY_PROD` are not saved yet. Planned pause, not a failure. | Paste both into the root `.env`, then re-invoke `connectors/provision`. Wait state. |
| `MOCKUP_HOST_CNAME_REQUIRED` | `ensure-mockup-host` reported a pending hostname and its `dnsTarget`. Planned pause, not a failure. | Add the printed CNAME at the DNS provider, then re-invoke `connectors/provision` and confirm that you saved the CNAME for this hostname. Wait state — no DNS automation. |
| `MOCKUP_HOST_PROPAGATION_PENDING` | `refresh-mockup-host` returned `promoted: false`: DNS or certificate propagation is not finished. Planned pause, not a failure. | Wait for propagation, then re-invoke `connectors/provision` and confirm that the CNAME is already saved for this hostname. Wait state. |

## Review State

Mockup state lives in `<deliverable_dir>/_lens-review/`; built-site state lives in `<deliverable_dir>/site-review/`. Both use `session.json` validated by `data/review-state.schema.json` and `round-NNN/` artifacts. Mockup publish also owns `review-link.latest.json`; built-site review keeps its root `review_link` only in `site-review/session.json` and does not create a parallel latest-link artifact. Each fact is written by its owning subroutine through `scripts/libraries/review-state.ts` (atomic temp-file + rename, whole-file rewrite). Session rows reference the relevant applied-annotations manifest and never duplicate its dispositions. `.temp/integrations/lens/` remains integration-owned scratch storage.

## Invariants

- Every Lens byte flows through `bun run integration lens ...`. No file in this skill carries a Lens API URL; the grep gate over the repo proves no Lens API URL exists outside `integrations/lens/`.
- Write commands are always dispatched with `--agent-acknowledged-write true --connector-handoff "<current handoff path>"`; `resolve` closes an id by edit proof (`--applied-annotations`) or by a confirmed operator reason (`--operator-reason`), never both for one id, and takes exactly one `--id` per dispatch. Batch resolution is one operator confirmation followed by N single-id dispatches with per-id outcome recording.
- One managed review link per review subject: a mockup gallery starts under `/<client_slug>/`, while a built-site review starts at the staging host root `/`. Duplicate active normalized matches halt instead of choosing one. Prod-only Lens.
- The generated gallery links every variant and contains zero artifact injection signatures: no `<script>` tags, no CSP meta tags, and no `lens.tamdoma.ai/widget.js` reference. Visible Lens/widget copy is not a serving hazard by itself.
- The gallery and staged publish set equal the active set: only the recorded selected artifact when a selection exists in workspace state, the live set (the declared plan minus `retired_designs`) when none does. A later round with a recorded pick publishes `final.html`; with no pick it publishes the live variants.
- Before transport, publish requires the authoritative HTML prefix-compatibility contract in `integrations/lens/README.md` under "Mockup mirror upload"; the runner enforces that contract before session exchange, so a rejection makes zero network calls.
- Two-tier liveness: doctor asserts reachability only (HTTPS succeeds at the TLS/HTTP layer, any status — a root 404 proves reachability, never Worker identity) and halts as `MOCKUP_HOST_UNREACHABLE`; publish asserts identity by fetching one uploaded URL post-upload and confirming content round-trip, halting as `MOCKUP_CONTENT_NOT_SERVED` when known content is missing or mismatched.
- Provisioning models the operator id-paste pause and the DNS CNAME pause explicitly: after `ensure-project` creates a project, the subroutine waits for `LENS_PROJECT_ID_PROD`; after `ensure-mockup-host` reports `dns_target`, it waits for the operator CNAME before running `refresh-mockup-host`. These pauses, and refresh's `promoted: false` wait, halt as `LENS_PROJECT_ID_PASTE_REQUIRED`, `MOCKUP_HOST_CNAME_REQUIRED` and `MOCKUP_HOST_PROPAGATION_PENDING` with a `result: PARTIAL` log.
- No secret values (API keys, tokens, reveal blocks) in any `_lens-review/` artifact, fixture, or log.
- Scripts own deterministic transforms only; subroutine markdown owns sequencing, HALT/wait contracts, and operator interaction points. No script sequences subroutines.

## Validation Checklist

- [ ] Handoff loaded and schema-validated before dispatch.
- [ ] Resolved route entries executed exactly in order; an empty resolved route local-planned with logged rationale.
- [ ] Every runner dispatch used `bun run integration lens ...`; no direct Lens fetch.
- [ ] Review-state writes went through `scripts/libraries/review-state.ts`; partial rounds reported, not repaired.
- [ ] Halts carried the runner command, sanitized args, error context, and next operator action.
- [ ] Execution log written to `handoff.outputs.log_path`.

## Handoff Requirements

For a planned provision pause, use the pause reply in [connectors/provision](subroutines/connectors/provision.md#return).

For a completed run, return only:

```text
DONE
Log: [handoff.outputs.log_path]
```
