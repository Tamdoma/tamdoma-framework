# Satellite Network Foundation

This folder is the contract umbrella for the `satellite-network` blueprint in the existing `seo` workspace. It is source material for downstream leaves, not a runnable blueprint manifest.

## Artifacts

The foundation ships these artifacts:

| Artifact | Purpose |
|---|---|
| `schemas/satellite-network-config.schema.json` | Draft 2020-12 schema for operator-supplied network config (includes `entity_intake` for partner properties). |
| `schemas/ledger.schema.json` | Draft 2020-12 schema for the per-network ledger. |
| `schemas/page-inventory.schema.json` | Draft 2020-12 schema for per-site page inventories. Publish cadence does not consume it. |
| `schemas/site-domains.schema.json` | Draft 2020-12 schema for the per-network site-domain list. Publish cadence derives sibling domains from the ledger instead. |
| `examples/satellite-network-config.example.json` | Valid 5-site Chicago HVAC 2026-Q2 network config. |
| `examples/ledger.example.json` | Initial post-init ledger for the example config. |
| `per-site-template/` | Read-only source template copied into each runtime site artifact folder by Leaf 17. |
| `README.md` | Canonical prose contract for paths, states, ownership, and operator intents. |

## Slug Rule

`network_id` is valid only when all four predicates pass:

- Kebab lexical form: `^[a-z0-9](?:[a-z0-9-]{1,62}[a-z0-9])$`
- At least one hyphen: `^.*-.*$`
- No double hyphen: `^(?:[^-]|-(?!-))*$`
- Terminal time token: `^.*-(?:\d{4}-q[1-4]|\d{4}-(?:0[1-9]|1[0-2]))$`

Valid examples:

- `chicago-hvac-2026-q2`
- `denver-plumbing-2026-03`

Invalid examples:

- `Chicago-HVAC-2026-Q2`
- `chicago-hvac`
- `chicago--hvac-2026-q2`
- `chicago-hvac-2026q2`

## Schema Version

Foundation schema versions are migration boundaries. Current versions:

- `schemas/satellite-network-config.schema.json`: `_schema_version: "0.6.0"`
- `schemas/ledger.schema.json`: `_schema_version: "0.3.0"` / `"0.4.0"` (`0.4.0` adds `update_cycles`; `newLedgerHeader()` writes `0.4.0`; recorded frozen ledgers remain at `0.3.0`)
- `schemas/page-inventory.schema.json`: `_schema_version: "1.0.0"`
- `schemas/site-domains.schema.json`: `_schema_version: "1.0.0"`

The ledger root also accepts optional `withdrawn_dilutors` entries (`url`, `withdrawn_at`, `cycle_id` or `null`), written only by `predeploy-dilutor-swap`. It also accepts optional `dilutor_attestations` rows (`url`, `attested_at`, `note`), written only by `attest-dilutor.ts` and removed by `predeploy-dilutor-swap` when it withdraws the URL. A row records the operator's claim.

Downstream leaves must treat each schema version as a migration boundary: changes that reshape field names, enums, path semantics, or required fields require an explicit version bump and a migration note in the owning issue.

At `_schema_version` 0.6.0 the config schema still accepts the four deprecated pre-dda95eaaa `drip_cadence` keys (`banned_outbound_domains_path`, `site_domain_list_path`, `page_inventory_path_pattern`, `page_inventory_freshness_threshold_days`), of which only `banned_outbound_domains_path` is still read.

## Runtime Roots

The framework uses two separate runtime roots:

| Root | Purpose |
|---|---|
| `.spec/workspaces/seo/satellite-network/<network_id>/` | Control state, orchestration records, ledgers, approvals, and run metadata. |
| `seo/satellite-network/<network_id>/<site_id>/` | Hard project-root SEO artifacts: generated site files, content, images, build output, audits, and handoff assets. |

The per-site template under `.claude/workspaces/seo/satellite-network/per-site-template/` is read-only source material. Runtime writes go to `seo/satellite-network/<network_id>/<site_id>/`.

## Init-Time Invariants

Leaf 17 phase 1 enforces invariants that are not cleanly expressible in JSON Schema:

- `sites.length` equals `package.size`.
- `sites[].site_id` values are exactly `site-1` through `site-N`.
- Every `per_site_overrides[].site_id` references a declared site.
- `strategy.site_type_distribution` sums to `package.size`.

## Ledger Network States

| State | Producer |
|---|---|
| `pending` | Leaf 17 phase 1 init. |
| `planning` | Leaf 17 orchestration when site planning begins. |
| `building` | Leaf 17 orchestration while build leaves are active. |
| `audited` | Leaf 9 quality audit rollup. |
| `awaiting_approval` | Leaf 17 checkpoint before operator decision. |
| `approved` | Operator intent `approve`. |
| `deploying` | Leaf 17 orchestration when deploy leaves run. |
| `live` | Leaf 17 after deployment completion. |
| `halted` | Operator intent `reject_or_halt`. |
| `tearing_down` | Leaf 16 tear-down. |
| `cooldown` | Leaf 16 tear-down cooldown. |
| `archived` | Leaf 16 archival. |
| `aborted` | Registered for downstream leaves; not produced by foundation tooling. |

## Ledger Site States

| State | Producer |
|---|---|
| `planned` | Leaf 17 phase 1 init. |
| `building` | Leaf 17 orchestration when per-site build starts. |
| `built` | Leaf 8 DOM/build completion. |
| `audited` | Leaf 9 quality audit. |
| `awaiting_approval` | Leaf 17 checkpoint before operator decision. |
| `approved` | Operator intent `approve`. |
| `domain_ready` | Leaf 12 domain purchaser. |
| `deploying` | Leaf 11 deployer. |
| `live` | Leaf 11 deployer completion. |
| `handed_off` | Operator intent `mark_handoff`. |
| `halted` | Operator intent `reject_or_halt`. |
| `tearing_down` | Leaf 16 tear-down. |
| `archived` | Leaf 16 archival. |
| `aborted` | Registered for downstream leaves; not produced by foundation tooling. |

## Per-Site Folder Ownership

| Template path | Owning leaf | Primary artifacts |
|---|---:|---|
| `01-persona/` | 2 | Persona brief, audience notes, trust signals. |
| `02-schema/` | 3 | Site-type schema, structured data notes, technical SEO discovery. |
| `03-ia/` | 4 | Page anatomy, internal navigation, sitemap plan. |
| `04-content/pages/` | 5, 10, 15 | Authority links, launch content, drip content. |
| `05-design-system/` | 7, 14 | Site design-system choice and operator tooling design-system references. |
| `06-images/pages/` | 6 | Image bootstrap folders, image prompts, page media inventory. |
| `07-build/` | 8 | Static site source, build output references. |
| `08-domain/` | 12 | Domain purchase logs, dry-run availability logs, and operator-supplied domain candidates. |
| `08-audit/` | 9 | Quality audit reports, remediation notes, approval evidence. |
| `09-deploy/` | 11 | Cloudflare Pages deploy logs, deploy errors, custom-domain attachment evidence; failed runs quarantined to `09-deploy.failed.<ISO>/`. |
| `09-maintenance/` | 15, 16 | Maintenance-state evidence; tear-down archives this folder with the rest of the per-site footprint. |

`05-design-system/` is the sole satellite token home. A `design-scratch/` or layout folder is not a valid phase result and is not a downstream token source. `05-design-system/site-design/` is the whole-site design package (`manifest.json` plus the declared `templates/`, `chrome.html`, `site.css`, `logo.svg`, `mark.svg`, `fonts/`) the design check validates. `05-design-system/homepage-design/` is the optional saved homepage design (`manifest.json`, `home.html`, `home.css`, `fonts/`) the renderer binds, plus `binding-repair.json` when a build halts on a broken binding.

## Operator Intent Vocabulary

Downstream leaves reference these stable `intent_id` strings. They do not embed final slash-command filenames in foundation artifacts.

| `intent_id` | Description | `ledger_reads` | `ledger_writes` | `state_transitions` | `preconditions` |
|---|---|---|---|---|---|
| `init` | Initialize a network from a validated config. | config, schema version | ledger, site records, phase log | `{from: null, to: "pending", scope: "network"}` and `{from: null, to: "planned", scope: "site"}` | Config validates; runtime roots do not contain a divergent network. |
| `status` | Report network, site, approval, deploy, drip, and teardown state. | full ledger | none | none | Ledger exists. |
| `resume` | Resume a halted or incomplete network from ledger state. | current_state, phase_log, site states | phase log | `{from: "halted", to: "planning", scope: "network"}` or the next valid incomplete state | Ledger exists; unresolved blocking error has been addressed. |
| `approve` | Approve the network or selected sites for deploy. | approval checkpoint, audit records | current_state, site states, operator_intents | `{from: "awaiting_approval", to: "approved", scope: "network"}` and `{from: "awaiting_approval", to: "approved", scope: "site"}` | Required audit evidence exists. |
| `reject_or_halt` | Reject approval or halt work. | current_state, audit records | current_state, site states, operator_intents | `{from: "*", to: "halted", scope: "network"}` and `{from: "*", to: "halted", scope: "site"}` | Operator supplies a reason. |
| `mark_handoff` | Mark live sites as handed off to the operator or client. | live site states, deploy records | site states, operator_intents | `{from: "live", to: "handed_off", scope: "site"}` | Target sites are live. |
| `republish` | Open an update-cycle entry for a live site for rebuild and redeploy. | live site states, deployed snapshot, update_cycles | update_cycles, phase_log | none | Target site is live with a deployed snapshot; operator confirms. |
| `drip` | Add scheduled follow-up content to live sites. | live site states, drip_history | drip_history, phase_log | none | Target sites are live or handed off. |
| `teardown` | Start network removal, cooldown, and archive flow. | current_state, live site records | teardown, current_state, site states | `{from: "*", to: "tearing_down", scope: "network"}` and `{from: "*", to: "tearing_down", scope: "site"}` | Operator confirms destructive intent. |

## Drip Cadence Contract

Leaf 15 reads `drip_cadence` from `.spec/workspaces/seo/satellite-network/<network_id>/satellite-network-config.json`. The block declares cadence caps, recency windows, and the `banned_outbound_domains` policy. The cadence input is `<network_id>/drip-proposal.json` at that same control root, written by `write-satellite-publish-cadence` and bound to the run's `config_hash` and `ledger_updated_at`. Authority and dilutor candidates come from the network's `00-network/citations.json`. Sibling exclusion derives from the site domains recorded in `ledger.json`. Each site's page set derives from `03-ia/sitemap.json` entries intersected with `04-content/weave-manifest.json` slugs, checked against the site's deployed snapshot, and page bodies hash from `04-content/pages/<slug>.md`.

Every ledger site carries:

- `drip_state`: `pending | active | paused | archived`
- `drip_last_run_ts`: ISO timestamp or `null`

The drip cadence engine writes to the ledger under `--apply` on a 0.4.0 ledger only. There it commits one update cycle plus the drip patch when at least one live site carries ideas, and otherwise opens no cycle and appends only the handed-off sites' drip history. On a frozen 0.3.0 ledger `--apply` refuses `DRIP_APPLY_FROZEN_LEDGER` before any write and writes nothing, while `--dry-run` still reads the ledger and projects the sites. No other path sets `drip_state` or `drip_last_run_ts`, and writes happen only after explicit operator apply. A run refuses `MISSING_INPUT` when `drip-proposal.json` is absent, `PROPOSAL_BINDING_MISMATCH` when its `input_binding` disagrees with the ledger, and `UPDATE_CYCLE_OPEN` when a cycle is already open. A refusal leaves every file byte-unchanged.

## Blueprint Generation

Leaf 17 generates the runnable blueprint manifest at `.claude/workspaces/seo/blueprints/satellite-network-v2.md` via `meta-create-blueprint`. It also absorbs per-network initialization as phase 1, matching the existing `backlink-preflight` precedent. This foundation issue does not ship a bootstrap skill, a stub manifest, slash commands, JSON contract files, a validator wrapper, a smoke test, or a blueprint-local verifier.

## Coordination Notes

Leaf 12 (`dev-cf-domain-purchase`) writes `08-domain/purchase_log.json` per site and `09-network/purchase-index.json` per network before Cloudflare Pages deployment. The purchaser requires future schema sync for the 31 domain-purchase config fields, and uses the existing `domain_ready` site state before Leaf 11 deployment.
