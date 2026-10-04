---
name: dev-index-urls
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Submits approved URL lists to Monkey Indexer API v1 for SEO indexing. Direct Mode accepts operator-provided URLs from any source; Blueprint Mode uses the sitemap subroutine to validate canonical hosts first. The Bun runner owns credentials, health and credit preflights, batching, rate pacing, and one parseable JSON result.
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: development
inputs:
  optional:
    - key: urls
      type: array
      description: "Direct Mode URL list to submit."
    - key: canonical_domain
      type: string
      description: "Canonical domain used by phases/index-from-sitemap."
    - key: sitemap_url
      type: string
      description: "Optional absolute sitemap URL. Defaults to https://<canonical_domain>/sitemap.xml."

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
Submit URL lists to Monkey Indexer through a credential-boundary Bun runner. The skill supports Direct Mode any-source URL input and a blueprint-pinned sitemap path that validates absolute canonical-host URLs before submission.

## Startup
1. Read the handoff JSON from `$ARGUMENTS` when invoked by the framework.
2. Validate required inputs for the chosen path.
3. Record the selected local plan and rationale in the execution log.
4. Never write or log the resolved `MONKEY_INDEXER_API_KEY` value.

## Dispatch
If the resolved route carries entries, execute each listed target exactly in order. Do not replace, reorder, or infer sibling targets.

If no targets are supplied, use Direct Mode when `handoff.inputs.urls` contains the URL list. Write `{ "mode": "direct", "urls": [...] }` to a temporary request JSON file and run:

```bash
bun .claude/skills/dev-index-urls/scripts/run-index-urls.ts --request <request-json>
```

If Direct Mode inputs are missing, halt with `NEEDS_CLARIFICATION`.

## Runner Contract
The runner prints exactly one line to stdout: `JSON.stringify(result)`. All progress and warnings go to stderr. Subroutines must parse stdout as JSON and halt when `result.status == "halted"`.

`mode` is provenance metadata only — the runner never fetches or expands sitemaps. An empty `urls` array halts with `EMPTY_URL_LIST` before any network request, alongside the existing preflight and submit-loop halt behaviors.

The result always includes:

- `status: "accepted" | "halted"`
- `mode: "direct" | "sitemap"`
- `input.url_count`
- `input.batches`
- `submitted` accepted URL array
- `rejected` rejected URL count
- `invalid_urls`
- `tracking_ids`
- `credits_remaining`
- `rate_limit.remaining_minute`
- `rate_limit.remaining_hour`
- `rate_limit.remaining_day`
- `secret_refs: ["MONKEY_INDEXER_API_KEY"]`
- `halt: null | object`

When a submit-loop halt occurs after batching begins, `halt.remaining_urls` contains the exact current and future batch URLs to retry. Accepted URLs and their tracking IDs stay in the top-level `submitted` and `tracking_ids` arrays.

## Logging And Secrets
Logs may include `secret_refs: ["MONKEY_INDEXER_API_KEY"]`. Logs must not include the resolved key, request authorization header, or unredacted error bodies. Error bodies surfaced from the runner are redacted by the shared secret-env helper.

## Subroutines

| id | purpose | use when | key inputs/outputs | multi-subroutine fit |
|---|---|---|---|---|
| `phases/whole-skill-default` | Submit operator-provided URLs from any source. | Direct Mode has a URL list and no explicit target. | Input: `urls`; output: runner JSON contract and log summary. | ordered-only |
| `phases/index-from-sitemap` | Fetch `sitemap.xml`, require absolute canonical-host URLs, then submit them. | Blueprint phases need canonical sitemap indexing. | Input: `canonical_domain`, optional `sitemap_url`; output: runner JSON contract and log summary. | ordered-only |

## Validation Checklist
- [ ] Startup read the handoff before any work.
- [ ] Explicit targets executed exactly when supplied.
- [ ] Direct Mode wrote a bundled request JSON with `mode` and `urls`.
- [ ] Sitemap mode rejected relative URLs and host mismatches before runner dispatch.
- [ ] Runner stdout contained exactly one parseable JSON object.
- [ ] No secret value was logged or written.
