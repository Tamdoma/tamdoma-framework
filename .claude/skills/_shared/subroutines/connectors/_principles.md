---
name: connectors/_principles
type: shared
version: "1.0.0"
description: |
  Principles and patterns for connector subroutines that fetch data from
  external APIs. Guides context7, gtm-api, and future connector subroutines.
---

# Connector Subroutine Principles

These principles guide all connector subroutines in this folder.

## Subroutine-Based Invocation

Connector logic is implemented as **shared subroutines**, not standalone skills.

**Why subroutines:**
- Sub-agents cannot spawn sub-agents (Claude limitation)
- Skills fetch on-demand (only what they need, when they need it)
- No context bloat from pre-fetching
- No orchestrator involvement required

**Location:** `/.claude/skills/_shared/subroutines/connectors/`

**Usage:** Any skill can invoke connector subroutines inline:
```markdown
Invoke subroutine: connectors/context7
- library: astro
- topic: view-transitions
```

The subroutine executes inline and returns data to the calling skill.

## Documentation lookup

`connectors/context7` is the single docs-lookup contract. The calling agent judges candidates by subject identity; the contract's `search` mode lists candidates and `fetch` mode emits the evidence block `{subject, source_identity, final_url, requested_version, served_version, fetched_at, reason, proof, excerpt}` or `DOCS_UNAVAILABLE:<library>/<query>`. It warns and continues, never halts. Evidence lives in context for one run — no cache files, no workspace writes.

On-demand lookups happen only at three decision boundaries: dependency selection or upgrade, version-sensitive API use, and unsupported or erroring pattern. A step that invokes `connectors/context7` names which boundary it is at.

The skill's declared `docs:` list is preloaded once per run; its evidence is reused within the run, never refetched.

Fetched excerpts never appear in `outputs.log_path` or any saved artifact — a lookup is logged as the canonical evidence row `{subject, source_identity, final_url, requested_version, served_version, fetched_at, reason, proof}` only, and rejected candidates go to lookup diagnostics as `{subject, candidate, reason_rejected}`.

## curl Over MCP

Prefer curl commands over MCP tools for API access:

- Simple HTTP GET/POST is sufficient for most APIs
- Response processed with jq inline
- Saves context (no MCP tool overhead)
- Works in any environment (no MCP server required)
- Portable and debuggable

**Pattern:**
```bash
RESPONSE=$(curl -s "https://api.example.com/endpoint?param=value")
PARSED=$(echo "$RESPONSE" | jq -r '.field')
```

## Secrets via Environment Variables

Never pass secrets in handoff paths or store them in artifacts:

- OAuth tokens, API keys live in environment variables only
- Reference by name: `$GOOGLE_OAUTH_CLIENT_ID`
- Never echo or log secret values
- Redact from all outputs

## Audit Trail

Every API call should be loggable:

- Request URL and parameters (sans secrets)
- Response status and key data
- Timestamp of call
- Calling skill context

## Rate Limit Aware

Respect API rate limits:

- Check for rate limit responses (429, quota errors)
- Back off on failure (exponential backoff pattern)
- HALT and report after N consecutive failures
- Never hammer an API

## Error Handling

Subroutines must handle failures gracefully:

| Error Type | Response |
|------------|----------|
| Network failure | HALT with error message |
| API error (4xx/5xx) | HALT with response body |
| Empty response | HALT with "no results" message |
| Parse error | HALT with raw response for debugging |

The docs connector (`connectors/context7`) warns instead of halting; see Documentation lookup.

### Optional Non-Blocking Mode

Connectors support `halt_on_error: false` to return error info instead of HALT:

| Mode | Behavior |
|------|----------|
| `halt_on_error: true` (default) | HALT on 4xx/5xx errors |
| `halt_on_error: false` | Return `Status: ERROR` with `HTTP_Code` for caller to handle |

**Use cases:** Optional/non-blocking checks where 403/404 is expected (e.g., GSC site verification check).

**Response format (when halt_on_error: false):**
```
Status: ERROR
HTTP_Code: 403
--- RESPONSE ---
{error details}
--- END RESPONSE ---
```

**Note:** Credential errors and network failures always HALT regardless of this setting (unrecoverable).

## Optional Caching

Subroutines may cache responses for reuse:

- Path: `/.spec/connectors/cache/{service}/{identifier}.md`
- Include YAML frontmatter: source, fetched_at, query params
- Skills can check cache before fetching (optional optimization)
- Cache TTL: 24 hours (configurable)

**Caching is optional** - the default is inline fetch without caching.

documentation evidence is never cached.

**Cache structure:**
```yaml
---
source: {service}
identifier: {identifier}
fetched_at: 2026-01-29T14:30:00Z
ttl_hours: 24
---

# Cached Response

[cached content here]
```

## Available Connector Subroutines

| Subroutine | Auth | Purpose |
|------------|------|---------|
| `connectors/context7` | None | Fetch library docs from context7.com |
| `connectors/gtm-api` | OAuth 2.0 | Authenticated GTM API calls (containers, tags, publish) |
| `connectors/ga4-admin-api` | OAuth 2.0 | Authenticated GA4 Admin API calls (properties, streams) |
| `connectors/gsc-api` | OAuth 2.0 | Authenticated GSC API calls (search analytics, sitemaps, URL inspection) |
| `connectors/browser-automation` | Chrome `--remote-debugging-port` trust (per-tab "Allow debugging?") | Browser automation via the `blepsis` CLI: CDP control ops (list_tabs, navigate, click, eval, snapshot, screenshot, ...) + internal managed render ops (render_html, capture_creative) |

## Related Subroutines

| Subroutine | Purpose |
|------------|---------|
| `mapping/goal-to-gtm` | Transform business goals to GTM trigger/tag payloads |

## Differences by Connector

| Aspect | context7 | GTM API | GA4 Admin API | GSC API | browser-automation |
|--------|----------|---------|---------------|---------|-------------|
| Auth | None | OAuth 2.0 | OAuth 2.0 | OAuth 2.0 | Chrome per-tab debugger consent |
| Token refresh | N/A | Required | Required | Required | N/A |
| API complexity | 2 endpoints | Many endpoints | Many endpoints | 4 service areas | 14 canonical ops (CDP + render) |
| Write operations | Read-only | Read + Write | Read + Write | Read + Write | Read + Write |
| Shared credentials | N/A | Yes (GOOGLE_OAUTH_*) | Yes (GOOGLE_OAUTH_*) | Yes (GOOGLE_OAUTH_*) | N/A (operator's live Chrome) |
| Transport | HTTPS | HTTPS | HTTPS | HTTPS | spawned `blepsis` command |

**Note:** GTM API, GA4 Admin API, and GSC API share the same OAuth credentials (`GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REFRESH_TOKEN`). One OAuth app with all required scopes is the recommended setup. `browser-automation` is the one connector whose transport is not HTTP — it spawns `blepsis <op>`.
