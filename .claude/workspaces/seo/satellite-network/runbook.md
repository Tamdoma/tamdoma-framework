# Satellite Network Runbook

## Entry

1. Run `/admin-activate-workspace seo`.
2. Run `/admin-select-blueprint satellite-network`.
3. Provide `satellite-network-config.json` when phase `foundation-init` asks for the network config. Every `partner_business` site must include complete operator-supplied `entity_intake` (NAP, geo, hours, relationship, authorization note). The framework does not invent business identity.

## Prerequisites

- Workspace: `seo`.
- Blueprint: `.claude/workspaces/seo/blueprints/satellite-network.md`.
- Network config: `satellite-network-config.json` with `strategy.audit_evidence_ttl_days`, optional `network_concurrency_cap`, and `entity_intake` on each partner property.
- Operator design system: prepared by `admin-bootstrap-operator-ds` before every status-report invocation.
- Prerequisite skill-version convention: pin each upstream leaf skill version in the operator handoff notes before Stage B; v1 records this convention in the runbook rather than enforcing it in the manifest.

## State Machine

```text
pending -> planning -> building -> audited -> awaiting_approval -> approved
approved -> deploying -> live -> tearing_down -> cooldown -> archived
any active state -> halted
halted -> building
tearing_down|cooldown -> aborted
```

The diagram above is the network machine. The site machine is defined by `SITE_STATE_TRANSITIONS` in `lib/site-state.ts`, which is the site-state authority; `domain_ready` precedes `deploying`.

## Phase Reference

| # | Phase | Skill | Checkpoint | Operator note |
|---|---|---|---|---|
| 1 | `foundation-init` | `manual` | no | Load the network config and initialize the ledger; seed each `sites[].domain` from `config.sites[].domain` with `status: 'planned'`. |
| 2 | `network-provider-discovery` | `arch-discover-providers` | no | Builds the frozen provider dossier once per network; writes `00-network/providers.json` and `00-network/provider-observations.json`. |
| 3 | `per-site-persona` | `arch-define-entity` | no | Runs per site; can parallelize with IA/design setup. |
| 4 | `per-site-ia` | `arch-differentiate-satellite-anatomy` | no | Generates `03-ia/sitemap.json`. |
| 5 | `per-site-design-system` | `design-create-design-system` | no | Produces per-site tokens. |
| 6 | `per-site-design-system-impeccable-audit` | `test-audit-design-impeccable` | no | Audits the design system for AI design smells. |
| 7 | `per-site-schema-discovery` | `arch-discover-page-schema` | no | Binds operator entity intake into JSON-LD; never invents NAP. |
| 8 | `per-site-authority-links` | `write-network-link-plan` | no | Plans primary-client referrals and outbound authority citations. |
| 9 | `per-site-image-bootstrap` | `design-bootstrap-image-slots` | no | Resolve handoff inputs with `bun .claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts image-bootstrap-handoff-inputs <network-id> <site-id>` and assign its JSON output to `handoff.inputs` before dispatch. |
| 10 | `per-site-image-bootstrap-impeccable-audit` | `test-audit-design-impeccable` | no | Audits image bootstrap output for AI design smells. |
| 11 | `per-site-content-weave` | `write-satellite-content` | no | Produces content pages. Resolve handoff inputs with `bun .claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts content-weave-handoff-inputs <network-id> <site-id>` and assign its JSON output to `handoff.inputs` before dispatch. |
| 12 | `per-site-build` | `dev-build-astro` | no | Resolve handoff inputs with `bun .claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts dev-build-astro-handoff-inputs <network-id> <site-id>` and assign its JSON output to `handoff.inputs` before dispatch. Stage A may use the fixture Astro builder; Stage B uses real Astro. |
| 13 | `per-site-dom-anonymize` | `dev-anonymize-dom` | no | Per-property DOM differentiation; can run beside build where inputs allow. |
| 14 | `per-site-audit` | `test-audit-satellite-network` | no | Writes deploy-readiness evidence. |
| 15 | `network-preapproval-status` | `cast-satellite-status-report` | no | Regenerates `STATUS.html` before the human gate. |
| 16 | `network-human-gate` | `manual` | yes | Operator approves or rejects through the checkpoint gate. |
| 17 | `per-site-domain-purchase` | `dev-cf-domain-purchase` | no | Uses sequential default ordering unless a concurrency-safe account plan is present. |
| 18 | `per-site-deploy` | `dev-cf-pages-deploy` | no | Partial deploys leave successful sites recorded. |
| 19 | `network-status-and-drip` | `cast-satellite-status-report` | no | Final status refresh and publish-cadence handoff. |

## Commands

| Command | Intent | Preconditions | Writes |
|---|---|---|---|
| `/satellite-status` | status | Active network exists | None |
| `/satellite-resume` | resume | Halted site, or non-live reset target | Phase log and archived failed evidence |
| `/satellite-approve` | approve | Rollup pass, fresh audit, checkpoint gate open | `gate_opened_at`, `current_state: approved`, or `--from-recorded-intent` |
| `/satellite-reject` | reject_or_halt | Checkpoint gate open | Per-site `halt_reason`, or stopped gate, or 0.4.0 intent plus discard receipt |
| `/satellite-discard` | discard_update | Open update entry, no pending deploy, no pre-gate v2 run | Restored artifacts, reconciled site entry |
| `/satellite-publish-cadence` | drip | At least one live or handed-off site | `drip_history` |
| `/satellite-decommission` | teardown stage1 | Network live, `--confirm` | `current_state: tearing_down` |
| `/satellite-decommission-stage2` | teardown stage2 | Cooldown elapsed | `current_state: archived` |
| `/satellite-decommission-abort` | teardown abort | Teardown before stage2 | Abort event |
| `/satellite-mark-handoff` | mark_handoff | Site live | Site `handed_off` |
| `/satellite-republish` | republish | Site live, `--confirm` | `current_state: built`, republish phase-log event |
| `/satellite-help` | documentation | None | None |

Alias-smoke-check status: the integration runner verifies that `getSkillByName('satellite-status')` resolves through the live skill registry alias map. Canonical commands are `/admin-satellite-*`. Deprecated `/pbn-*` aliases still resolve during the migration window.

## Failure Modes

| Phase | Common failure | Recovery |
|---|---|---|
| `foundation-init` | Missing or schema-invalid config | Fix `satellite-network-config.json`, then resume from phase 1. |
| `network-provider-discovery` | Provider search insufficient or client not strictly first (`PROVIDER_SEARCH_INSUFFICIENT`, `CLIENT_NOT_RANKABLE`) | Supply an `operator_ranking` override with one evidence entry per provider, or correct provider observations, then rerun the phase. |
| `per-site-persona` | Persona seed invalid | Correct seed input, then resume the halted site. |
| `per-site-ia` | Site tree cannot be derived | Correct persona/IA inputs, then resume. |
| `per-site-design-system` | Token output invalid | Regenerate the site design system. |
| `per-site-schema-discovery` | Page schema incomplete or missing entity intake | Supply complete `entity_intake` for partner_business; correct IA/persona; resume. |
| `per-site-authority-links` | Link target unsatisfied | Update network link plan inputs. |
| `per-site-image-bootstrap` | Image slot inventory missing | Recreate slot manifest. |
| `per-site-content-weave` | Authority-citation or link-plan mismatch | Fix content inputs and rerun content weave. |
| `per-site-build` | Astro build failure | Fix content/design inputs; Stage A can replay with fixture builder. |
| `per-site-dom-anonymize` | DOM anonymization drift | Rerun after build output is corrected. |
| `per-site-audit` | Deploy-readiness fails | Review `08-audit/deploy-readiness.json`; use force-reset only for intentional invalidation. |
| `network-preapproval-status` | Status renderer halt | Bootstrap operator DS, then rerun status generation. |
| `network-human-gate` | Stale audit evidence | Rerun audit/status before `/satellite-approve`. |
| `per-site-domain-purchase` | Registrar failure | Resume the failed site; purchases run sequential by default. |
| `per-site-deploy` | Partial deploy | Preserve successful deploy logs and resume only failed sites. |
| `network-status-and-drip` | Final status or drip handoff failure | Rerun final status after correcting ledger/readiness inputs. |

## Resume And Force Reset

Default resume re-enters a halted site after its upstream prerequisites validate.

Force reset is deliberate invalidation:

```bash
/satellite-resume --from-phase per-site-audit --confirm-reset
```

The force-reset script refuses `live` or `handed_off` sites, refuses unknown phase ids with the allowed phase list, archives `08-audit/` to `08-audit.failed.event-<N>/`, and appends a `phase_log` event with `event_type: force_reset`. Live sites return to `built` through `/satellite-republish`, not force-reset.

## Legacy Old-Contract Rebuild

This section applies when resuming an old-contract network built before this release.

1. Remove the site's `07-build/` outputs.
2. Rerun `per-site-build`, `per-site-dom-anonymize`, and `per-site-audit` on this release.
3. Deploy only after the deploy preflight passes.

#53 stays open for any old output not rebuilt and re-audited this way.

## Partial Deploy Recovery

When phase 18 (`per-site-deploy`) deploys some sites and halts others, keep successful `deployed_at` and deploy-log entries in place. Resume targets only the halted site ids, then final status regeneration reflects mixed progress without rebuilding already-live sites.

## Cooldown Recovery

If teardown cooldown is overdue, run `/satellite-decommission-stage2` after confirming the cooldown window. If the operator aborts before stage 2, run `/satellite-decommission-abort`; do not re-enter build phases from teardown commands.

## Idempotency

Phase preconditions hash one deterministic aggregate over canonical input paths. JSON and YAML are parsed and key-sorted before hashing, Markdown normalizes line endings and trailing whitespace, and unknown binary extensions hash raw bytes. Unchanged completed phases append `"skipped: already complete"` phase-log entries; changed inputs rerun the affected phase.

## Status Refresh

`cast-satellite-status-report` remains deterministic when called directly. The satellite-network wrapper debounces ledger-transition-triggered refreshes with a two-second stable window and a thirty-second hard cap.

Before each status-report invocation, the orchestrator pre-invokes `admin-bootstrap-operator-ds`. Repeated invocations are expected to be an idempotent no-op when the operator design-system deliverable already exists.

## Approval

Approval requires `09-network/network-deploy-readiness.json` to report `overall_status: pass`. `network_audit_completed_at` must be within `strategy.audit_evidence_ttl_days`. `/satellite-approve` delegates to `resolveCheckpointGate({ action: 'approve' })`; `/satellite-reject` writes per-site halt reasons and delegates to the same framework checkpoint-gate primitive.

## Domain Purchase

`dev-cf-domain-purchase` runs after approval. The orchestrator uses the sequential default purchase order unless the network config supplies a concurrency-safe account plan.

## Fixture Replay

Run Stage A with:

```bash
bun run test:satellite-network-blueprint
```

Stage B uses the real Astro builder and is reserved for nightly or labeled hardening verification.

## Satellite Network v2 Route

`.claude/workspaces/seo/blueprints/satellite-network-v2.md` (`version: "2.0.0"`) is the current route for new networks. Select it with `/admin-select-blueprint satellite-network-v2` and enter through `enter-blueprint.ts --bind network_id=<id>`; declared `entry_phases` allow re-entry at `review-prep` for an existing network.

Networks already running under `satellite-network.md` (`version: "1.0.0"`) stay on v1. The legacy manifest, wrapper, phase-input map, and per-site CLIs are unchanged, and a recorded 1.0.0 state resumes its own phase list.

In the v2 route the pre-gate STATUS (written by `network-review-verify`) shows each site's planned domain name and its assigned account. The operator approves those names and accounts together with the purchase spend caps at the human gate: `/satellite-approve` takes `--max-network-spend` and `--max-account-spend`, and the approval prints the sites and caps before recording them. `per-site-domain-purchase` buys exactly the approved names or halts, and nothing is rebuilt after the gate. Final STATUS is written by `network-deploy`.

Live replay of this route (fixture network, halt at pending `network-human-gate`):

```bash
bun .claude/workflow/scripts/run-satellite-live-replay.ts
```

Evidence lands under `.temp/satellite-live-replay/<revision>/` (consumer tree, receipt.json, trap.log, sites.json, e2e traces). The run's E2E leg invokes `test:e2e:satellite-live-replay`, which serves each site dist plus STATUS.html headless and retains Playwright traces under `<evidence>/e2e`.
