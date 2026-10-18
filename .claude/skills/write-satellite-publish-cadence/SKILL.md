---
name: write-satellite-publish-cadence
aliases:
  - write-pbn-drip-cadence
version: "0.1.0"
_schema_version: "3.0.1"
description: Emits per-site quarterly maintenance idea bundles and cycle commits for satellite-network sites. Invoked with `--network-id`, it reads the control-root network config, ledger, personas, sitemap pages intersected with the weave manifest, drip history, and approved authority/dilutor pools, plus the `banned_outbound_domains` policy from that config; produces five-class drip-suggestions artifacts plus a network audit log. Enforces no satellite sibling targets, no self-targets, banned-domain exclusions, hard caps, prompt-version provenance, and dry-run/apply ledger boundaries.
model: claude-sonnet-5-5
effort: high
tools: Read, Write, Bash
output-type: artifact
workspace: development
context: fork
allowed-tools: [Read, Write, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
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

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-publish-cadence "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-publish-cadence "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-publish-cadence "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-publish-cadence "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-publish-cadence "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-publish-cadence "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-publish-cadence "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-publish-cadence "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-publish-cadence "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-publish-cadence "$ARGUMENTS" --page 10`


# Write satellite network Drip Cadence

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `phases/per-network` | Run drip ideation over a network's eligible sites. | Standard network invocation. | ordered-only | network id, config, ledger, pools | per-site artifacts, audit entry |
| `phases/per-site` | Build one site's five-class suggestion bundle. | A site is eligible for full or typed-empty output. | yes | site state, persona, site pages, pools | site suggestion bundle |
| `phases/dry-run` | Produce the same proposal without final writes. | Operator previews or tests a run. | ordered-only | network inputs | proposed JSON and summary |
| `prep/load-network-config` | Merge cadence defaults with network overrides. | Before classifier or mapping runs. | ordered-only | config, defaults | resolved cadence config |
| `prep/load-ledger` | Read ledger and classify site eligibility without mutation. | Before per-site work. | ordered-only | ledger | classified sites |
| `prep/load-persona-state` | Load persona state and provenance hashes. | Eligible sites need persona-aware suggestions. | yes | persona path | persona, hash, schema version |
| `prep/load-site-pages` | Derive site pages from sitemap and weave manifest. | Eligible sites need page context. | yes | sitemap, weave manifest, page files | site pages |
| `prep/load-drip-history` | Derive recency maps from prior drip output. | Suggestions must avoid recent repeats. | yes | prior artifacts | recency maps |
| `prep/load-approved-pools` | Load approved authority and dilutor pools. | Mapping and validation need approved targets. | ordered-only | pool files, config ban policy, ledger | approved pools |
| `mapping/suggest-new-article` | Emit quarterly new-article topic ideas. | Full suggestions are needed. | yes | persona, site pages, history | new-article suggestions |
| `mapping/suggest-refresh-without-rewrite` | Emit refresh angles for existing pages. | Full suggestions are needed. | yes | pages, recency map | refresh suggestions |
| `mapping/suggest-internal-linking` | Emit within-site page-to-page link ideas. | Full suggestions are needed. | yes | pages, link history | internal-link suggestions |
| `mapping/suggest-outbound-authority-linking` | Emit external authority-link ideas from approved pool. | Full suggestions are needed. | yes | approved authority pool | outbound suggestions |
| `mapping/suggest-dilutor-refresh` | Emit dilutor swap proposals from approved pool. | Full suggestions are needed. | yes | approved dilutor pool, history | dilutor suggestions |
| `validation/preflight` | Reject missing inputs before mapping. | Every invocation. | ordered-only | config, ledger, persona, sitemap, manifest, pools | validated inputs |
| `validation/post-suggest` | Enforce all seven suggestion invariants. | Before any artifact write. | ordered-only | proposed suggestions | validated suggestions |
| `finalize/atomic-write-per-site` | Atomically write per-site drip-suggestions.json. | Wet runs only. | ordered-only | site bundle, path | artifact file |
| `finalize/append-log` | Append one structured network JSONL audit entry. | Every completed wet run. | ordered-only | run summary | audit log entry |
| `analytics/summarize-run` | Print one fixed-field run summary line. | End of every invocation. | ordered-only | run summary | stdout summary |

When the resolved route carries no entries, load the handoff, resolve the requested network, run `phases/per-network`, and route finalization through the dry-run or wet-write boundary selected by the handoff inputs. A resolved route with entries executes exactly in order.

## Dispatch

Read handoff JSON from `$ARGUMENTS` first. Validate `$schema: handoff-v1`, resolve the network id, pool and output paths, then run the selected subroutine path. Halt with `MISSING_INPUT` when the handoff does not identify a network id and the required pool paths.

## Contract

The engine writes only per-site `09-maintenance/drip-suggestions.json` files and one per-network `drip-cadence.log.jsonl` audit log; every other update path goes through the ledger. On a 0.4.0 ledger, `--apply` commits one update cycle and the drip patch atomically under the ledger lock before any bundle bytes land. On a frozen 0.3.0 ledger, `--apply` refuses with `DRIP_APPLY_FROZEN_LEDGER` and writes nothing; `--dry-run` still reads and reports.

Satellite-network sites are never linked to each other. Internal linking means within a single site's own pages. Outbound authority linking uses only the approved external authority pool and excludes sibling-network domains.

## Validation

Preflight rejects a missing approved-authority pool, approved-dilutor pool, sitemap, weave manifest, ledger, persona, or `drip_cadence.banned_outbound_domains` policy key. Post-suggest enforces schema conformance, persona provenance, no sibling targets, no self-targets, no self-replacements, banned-domain exclusions, and cap conformance.

