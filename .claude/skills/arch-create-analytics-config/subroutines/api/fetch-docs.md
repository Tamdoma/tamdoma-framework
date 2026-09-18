---
name: api/fetch-docs
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Fetches implementation documentation using context7 connector.
  Retrieves GTM dataLayer docs, consent mode docs, and SPA tracking docs.
inputs:
  required:
    - key: container_type
      type: string
      description: "Container type from decisions (e.g., 'gtm')"
    - key: tracking_spa_mode
      type: boolean
      description: "Whether SPA tracking is enabled (from analyze-requirements)"
    - key: consent_mode
      type: string
      description: "Consent configuration mode (from analyze-requirements)"
outputs:
  - key: fetched_docs
    type: array
    description: "Successfully fetched documentation entries"
  - key: fetch_errors
    type: array
    description: "Documentation queries that failed to fetch"
  - key: docs_to_fetch
    type: array
    description: "List of all documentation queries attempted"
---

# Fetch Documentation

## Purpose

Retrieves relevant implementation documentation from external sources (via context7) to include in the implementation guide. Fetches docs based on the configuration being created.

## When to Use

- After decisions are made
- Before desired-state generation
- Documentation improves desired-state choices and build skill output quality

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `container.type` | From decisions | Container type |
| `tracking.spa_mode` | From analyze-requirements | SPA tracking enabled |
| `consent.mode` | From analyze-requirements | Consent configuration |

## Process

### Step 1: Determine Required Documentation

This subroutine is the skill's declared-list preload, run once per run before desired-state generation.

```
docs_to_fetch = []

# docs_to_fetch is the skill's declared `docs:` frontmatter list.
# Each entry resolves `version` from its `version_source`
# (`literal:<value>` → the value verbatim) and carries
# {library, query, version, source_url?, reason}.
FOR each entry in skill.docs:
  version = entry.version_source after the "literal:" prefix
  docs_to_fetch.push({
    library: entry.library,
    query: entry.query,
    version: version,
    source_url: entry.source_url,
    reason: "Declared docs entry {entry.library}/{entry.query}"
  })

Log: "Documentation to fetch: {docs_to_fetch.length} queries"
```

### Step 2: Fetch Each Documentation Set

```
fetched_docs = []
fetch_errors = []

FOR each doc in docs_to_fetch:
  TRY:
    Invoke subroutine: connectors/context7
      library: {doc.library}
      query: {doc.query}
      version: {doc.version}
      source_url: {doc.source_url}

    IF result is DOCS_UNAVAILABLE:
      fetch_errors.push({
        library: doc.library,
        query: doc.query,
        error: "DOCS_UNAVAILABLE"
      })
      Log: "WARNING: DOCS_UNAVAILABLE for {doc.library}/{doc.query}"
    ELSE:
      fetched_docs.push({
        library: doc.library,
        query: doc.query,
        evidence: result
      })
      Log: "Fetched: {doc.library}/{doc.query}"

  CATCH error:
    fetch_errors.push({
      library: doc.library,
      query: doc.query,
      error: error.message
    })
    Log: "WARNING: Failed to fetch {doc.library}/{doc.query}: {error.message}"
```

### Step 3: Handle Fetch Failures

```
# Documentation fetching is NOT blocking
# If fetches fail, log and continue - implementation guide will note unavailability

IF fetch_errors.length > 0:
  Log: "Documentation fetch warnings: {fetch_errors.length} queries unavailable"
  Log: "Build skill may need to use training knowledge or request manual docs"
```

### Step 4: Return Fetched Documentation

`implementation-guide.md` and the execution log cite `source_id`/`source_url`/`evidence_version`/`fetched_at` per entry — the excerpt stays in context and is never written into a deliverable or `log_path`. The consuming `output/write-deliverables` step uses the in-context evidence, not a persisted copy.

```
DOCS_FETCHED
============
Fetched: {fetched_docs.length} / {docs_to_fetch.length}
Errors: {fetch_errors.length}

--- FETCHED_DOCS ---
{FOR each doc in fetched_docs:}
## {doc.library}/{doc.query}
source_id: {doc.evidence.source_id}
source_url: {doc.evidence.source_url}
evidence_version: {doc.evidence.evidence_version}
fetched_at: {doc.evidence.fetched_at}
---
{END FOR}
--- END FETCHED_DOCS ---

--- FETCH_ERRORS ---
{FOR each err in fetch_errors:}
- {err.library}/{err.query}: {err.error}
{END FOR}
--- END FETCH_ERRORS ---
```

## Output

| Field | Type | Description |
|-------|------|-------------|
| `fetched_docs` | array | Successfully fetched documentation |
| `fetch_errors` | array | Documentation that failed to fetch |
| `docs_to_fetch` | array | List of attempted fetches |

## Documentation Topics

The declared `docs:` list provides the API evidence for desired-state generation:

| Library | Query |
|-------|-------|
| `gtm` | container and tag API representation |
| `ga4` | property and data stream admin API |

## Failure Handling

Documentation fetching is **non-blocking**:

1. If context7 is unavailable → Log warning, continue
2. If specific query fails → Log warning, continue
3. Implementation guide notes what docs were unavailable
4. Build skill can invoke context7 directly if needed

## Error Handling

| Condition | Action |
|-----------|--------|
| Network error | Log warning, add to fetch_errors |
| No content returned | Log warning, add to fetch_errors |
| context7 unavailable | Log warning, return empty fetched_docs |

**No HALT conditions** - documentation is supplementary.

## Validation

- [ ] Required docs list determined from declared `docs:`
- [ ] Each doc fetch attempted
- [ ] Successes and failures logged
- [ ] fetch_errors array populated for failures
- [ ] Non-blocking execution maintained
