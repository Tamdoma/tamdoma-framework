---
name: write-satellite-publish-cadence
aliases:
  - write-pbn-drip-cadence
version: "0.1.0"
_schema_version: "3.0.1"
description: Produces one network-level drip proposal for satellite-network sites. Invoked with `--network-id`, it loads the engine-derived proposal context, the resolved cadence config, the ledger, personas, sitemap pages intersected with the weave manifest, and the network's citation URLs, judges the five suggestion classes plus dilutor fit for appended pages, and atomic-writes `<controlRoot>/drip-proposal.json` bound to the run's `config_hash` and `ledger_updated_at`. It refuses to overwrite a proposal while an update cycle is open, never runs the cadence engine, and never touches per-site artifacts, the audit log, or the ledger.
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
| `phases/per-network` | Judge every engine-processed site and assemble one proposal document. | Standard network invocation. | ordered-only | network id, proposal context, config, ledger | proposal document |
| `phases/per-site` | Judge one site's five classes and its `output_mode` entry. | A site is classified `full` or `typed_empty`. | yes | classification, persona, site pages, citations, recency keys | one proposal site entry |
| `phases/dry-run` | Produce the same proposal without the write. | Operator previews or tests a run. | ordered-only | assembled proposal | proposed JSON and summary |
| `prep/load-network-config` | Read the control config and cadence defaults. | Before judging class counts. | ordered-only | config, defaults | resolved cadence config |
| `prep/load-ledger` | Read `ledger_updated_at` and handed-off `drip_history` without mutation. | Before building the binding. | ordered-only | ledger | binding value, handed-off history |
| `prep/load-proposal-context` | Run `scripts/proposal-context.ts` and take its output verbatim. | Every invocation, before mapping. | ordered-only | network id | binding fields, classifications, recency keys, citations, banned/sibling domains |
| `prep/load-persona-state` | Load each site's persona id and schema version. | Every processed site. | yes | persona path | `persona_id`, `persona_schema_version`, hash |
| `prep/load-site-pages` | Derive site pages from sitemap and weave manifest. | Full-output sites need page context. | yes | sitemap, weave manifest, page files | site pages |
| `prep/load-drip-history` | Consume per-class recency keys. | Suggestions must avoid recent repeats. | yes | recency keys from the context | recency gates |
| `mapping/suggest-new-article` | Judge new-article ideas with `dilutor_fit`. | Full-output sites. | yes | persona, site pages, citations | new-article ideas |
| `mapping/suggest-refresh-without-rewrite` | Judge refresh angles for existing pages. | Full-output sites. | yes | pages, refresh recency | refresh ideas |
| `mapping/suggest-internal-linking` | Judge within-site page-to-page links. | Full-output sites. | yes | pages, link recency | internal-link ideas |
| `mapping/suggest-outbound-authority-linking` | Judge external authority links from citations. | Full-output sites. | yes | citation URLs, banned/sibling domains | outbound ideas |
| `mapping/suggest-dilutor-refresh` | Judge dilutor swap candidates from citations. | Full-output sites. | yes | citation URLs, current dilutors | dilutor ideas |
| `validation/preflight` | Refuse an open cycle, a missing binding value, or a missing input. | Every invocation. | ordered-only | ledger, proposal context | validated inputs |
| `validation/post-suggest` | Self-check the assembled proposal before the write. | Before the atomic write. | ordered-only | proposal document, schema | validated proposal |
| `finalize/atomic-write-proposal` | Atomically write `drip-proposal.json`. | Wet runs only. | ordered-only | proposal document, path | proposal file |
| `analytics/summarize-run` | Print one fixed-field run summary line. | End of every invocation. | ordered-only | run summary | stdout summary |

When the resolved route carries no entries, load the handoff, resolve the requested network, run `phases/per-network`, and stop at the dry-run or wet-write boundary selected by the handoff inputs. A resolved route with entries executes exactly in order.

## Dispatch

Read handoff JSON from `$ARGUMENTS` first. Validate `$schema: handoff-v1`, resolve the network id, then run the selected subroutine path. Halt with `MISSING_INPUT` when the handoff does not identify a network id.

## Contract

The producer writes exactly one file: `<networkControlRoot>/drip-proposal.json`, resolved through `networkProposalPath(network_id)`. It does not run `run-drip-cadence.ts`, write per-site `09-maintenance` artifacts, append `drip-cadence.log.jsonl`, or touch the ledger.

`admin-satellite-publish-cadence` owns the run: it dispatches this skill, then runs the engine once with `--apply`. The engine validates the proposal in order — schema, then `input_binding`, then site-set and output-mode equality, then membership and domain rules, recency windows, caps, uniqueness, and the 3-sites-per-URL dilutor admission cap. A refusal names its code and leaves every file byte-unchanged. There is no template fallback for a missing or mismatched proposal.

The producer must not overwrite the proposal while the ledger holds an open `update_cycles` entry.

Satellite-network sites are never linked to each other. Internal linking means within a single site's own pages. Outbound authority and dilutor targets are citation URLs from `00-network/citations.json`, minus the banned and sibling domain sets.

## Validation

Preflight refuses an open update cycle, a missing `config_hash` or `ledger_updated_at`, a missing ledger, persona, sitemap, weave manifest or page file, and a network id disagreement. Use the proposal context's resolved `banned_domains`, including `[]`, and stop with its code if it refuses the configured ban source. Post-suggest self-checks the assembled proposal against `data/drip-proposal.schema.json` and the class invariants before the atomic write.
