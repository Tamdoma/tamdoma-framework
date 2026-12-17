---
name: dev-index-urls
version: "1.1.0"
_schema_version: "3.0.1"
description: |
  Quotes and submits URL lists to Prime Indexer or Monkey Indexer for SEO indexing. One flow for both providers: a free quote (new pages, already-paid pages, duplicates dropped, cost, balance, chosen indexer, and for Prime the project name each batch will create) stops for approval, then a paid send spends only the approved quote against one record per site or network. The Bun runner owns credentials, the sitemap and CSV page sources, batching, pacing, and one parseable JSON result.
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: development
inputs:
  optional:
    - key: urls
      type: array
      description: "Direct Mode URL list to quote."
    - key: canonical_domain
      type: string
      description: "Canonical domain used by phases/index-from-sitemap."
    - key: sitemap_url
      type: string
      description: "Optional absolute sitemap URL. Defaults to https://<canonical_domain>/sitemap.xml."
    - key: deploy_log_path
      type: string
      description: "Latest live network-deploy execution log for satellite quotes."
    - key: indexer
      type: string
      description: "prime, monkey or none. No default; the quote halts naming the three choices when it is missing or other."
    - key: record_path
      type: string
      description: "Indexing record JSON path. Blueprint phases pass it as a phase input; Direct Mode names it in the request."
    - key: include_paid
      type: boolean
      description: "Direct Mode only. True quotes already-confirmed pages again, counted separately."
    - key: project_name
      type: string
      description: "Direct Mode only, `source.project_name` in the request: the whole Prime project name from the operator's words. Required when `indexer` is prime; ignored for monkey and none."

# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
routes:
  default:
    - phases/whole-skill-default
  index-from-sitemap:
    - phases/index-from-sitemap
  index-from-csv:
    - phases/index-from-csv
  submit-indexing:
    - phases/submit-indexing
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-index-urls "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-index-urls "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-index-urls "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-index-urls "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-index-urls "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-index-urls "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-index-urls "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-index-urls "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-index-urls "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-index-urls "$ARGUMENTS" --page 10`


# Index URLs

## Purpose
Submit approved URL lists to Prime Indexer or Monkey Indexer through a credential-boundary Bun runner, behind a free quote and an approval stop. One record per site or network holds quote batches in `quoted`, `sent`, `confirmed` and `superseded` states; the paid step reads the indexer from each batch and spends only the quote the operator approved.

## Startup
1. Read the handoff JSON from `$ARGUMENTS` when invoked by the framework.
2. Validate required inputs for the chosen route.
3. Record the selected local plan and rationale in the execution log.
4. Never write or log the resolved `PRIMEINDEXER_API_KEY` or `MONKEY_INDEXER_API_KEY` values.

## Dispatch
If the resolved route carries entries, execute each listed target exactly in order. Do not replace, reorder, or infer sibling targets.

If no targets are supplied, use Direct Mode (`phases/whole-skill-default`): quote the operator's URL list against the named record, show the quote in chat, and on the operator's yes dispatch the submit action on the same record.

Every route writes a request JSON file and runs:

```bash
bun .claude/skills/dev-index-urls/scripts/run-index-urls.ts --request <request-json>
```

Request: `{action: "quote"|"submit"|"resolve", record_path, indexer?, source?, approved_quote_id?, include_paid?, resolution?}`. `source` is a sitemap (`canonical_domain`, optional `sitemap_url`), a satellite CSV (`network_id`, `deploy_log_path`) or a Direct Mode URL list (`urls`, optional `project_name`). There is no replay of a sent batch: a POST is sent once, its batch is marked `sent` before the POST and `confirmed` after, and a lost reply leaves the batch `sent` for the resolution command (`phases/submit-indexing`).

## Runner Contract
The runner prints exactly one line to stdout: `JSON.stringify(result)`. All progress and warnings go to stderr. Subroutines parse stdout as JSON and halt when `result.status == "halted"`, printing exactly one halted line (method, path and redacted cause) when a fetch or body read throws.

A quote ok line names `quote_id, indexer, new_pages, already_confirmed, duplicates_dropped, requoted_paid, superseded_quoted, cost, balance, record_path, batches[{id,url_count,state,project_name on Prime batches}]`. Cost is one credit per new page; balance is Prime `GET /api/v1/balance` or Monkey `GET /api/v1/me` available credits. Prime batches hold at most 500 pages, Monkey batches at most 50. A new quote supersedes every earlier unsent `quoted` batch; a cost above the balance halts after superseding, leaving nothing spendable. `indexer: none` quotes no pages, supersedes quoted batches and makes no outside call.

Each Prime batch carries a readable project name fixed at quote time, stored on the batch as `project_name` and sent unchanged when the project is created at submit. The name base comes from the source: `PBN - <client.name>` from the bound network config for a CSV quote, `Website - <canonical host>` for a sitemap quote, and the whole `source.project_name` for a Direct Mode quote. The second and later batches of one quote add ` - part <n>`. A Prime quote with no name base halts `INVALID_INPUT` before any balance read; a submit whose approved quote holds an unnamed Prime batch halts the same way before any POST, and the operator quotes again. Monkey and none batches carry no name.

Submit and resolve print one line each with per-batch dispositions and `halt`. The paid step refuses any `approved_quote_id` other than the record's current quote. Any run that finds a `sent` batch stops before any POST and shows that batch with its balance before and the current balance of its indexer.

## Logging And Secrets
Logs may include `secret_refs: ["PRIMEINDEXER_API_KEY"]` or `["MONKEY_INDEXER_API_KEY"]`. Logs must not include resolved key values, request authorization headers, or unredacted error bodies. Error bodies surfaced from the runner are redacted by the shared secret-env helper.

The quote phase writes a `quote_id: <id>` line into its execution log; checkpoint approval records this ID from the completed dispatch log. Blueprint submit passes only the record path and action. The runner checks the approved checkpoint outcome. Direct Mode takes the id from the quote run's printed line after the operator says yes. The agent never invents or carries the page list or the indexer into payment.

## Subroutines

| id | purpose | use when | multi-subroutine fit |
|---|---|---|---|
| `phases/whole-skill-default` | Direct Mode: quote an operator URL list, ask in chat, then submit on the same record. | No explicit target and `urls` supplied. | ordered-only |
| `phases/index-from-sitemap` | Website quote: the script reads the live sitemap under the canonical-host guard and writes the quote. | Blueprint `url-indexing-quote` on a website. | ordered-only |
| `phases/index-from-csv` | Satellite quote: quote the bound network's latest live deploy `indexable-urls.csv`. | Blueprint `url-indexing-quote` on a satellite network. | ordered-only |
| `phases/submit-indexing` | Paid step and resolution: spend the approved quote under each Prime batch's stored `project_name`, stop on a `sent` batch or an unnamed Prime batch, record the operator's answer. | Blueprint `url-indexing`, and Direct Mode after a yes. | ordered-only |

## Validation Checklist
- [ ] Startup read the handoff before any work.
- [ ] Explicit targets executed exactly when supplied.
- [ ] Quote request carried `action`, `record_path`, `indexer` and `source`; the log carries its `quote_id`.
- [ ] For Prime, the operator saw each batch's `project_name` before approval.
- [ ] Submit used the approved checkpoint outcome or the operator-approved Direct Mode ID.
- [ ] Runner stdout contained exactly one parseable JSON object.
- [ ] No secret value was logged or written.
