---
name: write-satellite-publish-cadence
aliases:
  - write-pbn-drip-cadence
version: "0.1.0"
_schema_version: "3.0.1"
description: Emits per-site quarterly maintenance idea bundles for satellite-network sites. Reads network config, ledger, personas, page inventories, drip history, and approved authority/dilutor pools; produces five-class drip-suggestions artifacts plus a network audit log. Enforces no satellite sibling targets, no self-targets, banned-domain exclusions, hard caps, prompt-version provenance, and dry-run/wrapper ledger boundaries.
model: claude-opus-4-8
effort: medium
tools: Read, Write, Bash
output-type: artifact
workspace: development
context: fork
allowed-tools: [Read, Write, Bash]
argument-hint: "[handoff-json-path]"
kit:
  quickref: kit/quickref.md
routes:
  default:
    - phases/per-network
  per-site:
    - phases/per-site
  dry-run:
    - phases/dry-run
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-publish-cadence "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# Write satellite network Drip Cadence

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `phases/per-network` | Run drip ideation over a network's eligible sites. | Standard network invocation. | ordered-only | network root, config, ledger, pools | per-site artifacts, audit entry |
| `phases/per-site` | Build one site's five-class suggestion bundle. | A site is eligible for full or typed-empty output. | yes | site state, persona, inventory, pools | site suggestion bundle |
| `phases/dry-run` | Produce the same proposal without final writes. | Operator previews or tests a run. | ordered-only | network inputs | proposed JSON and summary |
| `prep/load-network-config` | Merge cadence defaults with network overrides. | Before classifier or mapping runs. | ordered-only | config, defaults | resolved cadence config |
| `prep/load-ledger` | Read ledger and classify site eligibility without mutation. | Before per-site work. | ordered-only | ledger | classified sites |
| `prep/load-persona-state` | Load persona state and provenance hashes. | Eligible sites need persona-aware suggestions. | yes | persona path | persona, hash, schema version |
| `prep/load-page-inventory` | Load page inventory and enforce freshness. | Eligible sites need page context. | yes | page inventory, threshold | page inventory |
| `prep/load-drip-history` | Derive recency maps from prior drip output. | Suggestions must avoid recent repeats. | yes | prior artifacts | recency maps |
| `prep/load-approved-pools` | Load authority, dilutor, banned, and sibling-domain pools. | Mapping and validation need approved targets. | ordered-only | pool files | approved pools |
| `mapping/suggest-new-article` | Emit quarterly new-article topic ideas. | Full suggestions are needed. | yes | persona, inventory, history | new-article suggestions |
| `mapping/suggest-refresh-without-rewrite` | Emit refresh angles for existing pages. | Full suggestions are needed. | yes | pages, recency map | refresh suggestions |
| `mapping/suggest-internal-linking` | Emit within-site page-to-page link ideas. | Full suggestions are needed. | yes | pages, link history | internal-link suggestions |
| `mapping/suggest-outbound-authority-linking` | Emit external authority-link ideas from approved pool. | Full suggestions are needed. | yes | approved authority pool | outbound suggestions |
| `mapping/suggest-dilutor-refresh` | Emit dilutor swap proposals from approved pool. | Full suggestions are needed. | yes | approved dilutor pool, history | dilutor suggestions |
| `validation/preflight` | Reject missing inputs before mapping. | Every invocation. | ordered-only | config, ledger, persona, inventory, pools | validated inputs |
| `validation/post-suggest` | Enforce all seven suggestion invariants. | Before any artifact write. | ordered-only | proposed suggestions | validated suggestions |
| `finalize/atomic-write-per-site` | Atomically write per-site drip-suggestions.json. | Wet runs only. | ordered-only | site bundle, path | artifact file |
| `finalize/append-log` | Append one structured network JSONL audit entry. | Every completed wet run. | ordered-only | run summary | audit log entry |
| `analytics/summarize-run` | Print one fixed-field run summary line. | End of every invocation. | ordered-only | run summary | stdout summary |

When `handoff.subroutines` is omitted or empty, load the handoff, resolve the requested network, run `phases/per-network`, and route finalization through the dry-run or wet-write boundary selected by the handoff inputs. Non-empty `handoff.subroutines` arrays execute exactly in order.

## Dispatch

Read handoff JSON from `$ARGUMENTS` first. Validate `$schema: handoff-v1`, resolve network config, ledger, pool, and output paths, then run the selected subroutine path. Halt with `MISSING_INPUT` when the handoff does not identify a network root, config path, ledger path, and required pool paths.

## Contract

The engine is read-only against foundation state. It writes only per-site `09-maintenance/drip-suggestions.json` files and one per-network `drip-cadence.log.jsonl` audit log. Ledger updates are proposed in the audit log and applied only by the wrapper with explicit `--apply`.

Satellite-network sites are never linked to each other. Internal linking means within a single site's own pages. Outbound authority linking uses only the approved external authority pool and excludes sibling-network domains.

## Validation

Preflight rejects missing approved-authority pool, approved-dilutor pool, banned-domain list, page inventory, ledger, or persona. Post-suggest enforces schema conformance, persona provenance, no sibling targets, no self-targets, no self-replacements, banned-domain exclusions, and cap conformance.

