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
    description: "Documentation topics that failed to fetch"
  - key: docs_to_fetch
    type: array
    description: "List of all documentation topics attempted"
---

# Fetch Documentation

## Purpose

Retrieves relevant implementation documentation from external sources (via context7) to include in the implementation guide. Fetches docs based on the configuration being created.

## When to Use

- After configuration is determined
- Before writing implementation-guide.md
- Documentation improves build skill output quality

---

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `container.type` | From decisions | Container type |
| `tracking.spa_mode` | From analyze-requirements | SPA tracking enabled |
| `consent.mode` | From analyze-requirements | Consent configuration |

---

## Process

### Step 1: Determine Required Documentation

```
docs_to_fetch = []

# Always fetch GTM dataLayer docs for GTM containers
IF container.type == "gtm":
  docs_to_fetch.push({
    library: "gtm",
    topic: "dataLayer",
    reason: "GTM container requires dataLayer documentation"
  })

  docs_to_fetch.push({
    library: "gtm",
    topic: "consent-mode",
    reason: "Consent mode implementation patterns"
  })

# Fetch SPA tracking docs if enabled
IF tracking.spa_mode == true:
  docs_to_fetch.push({
    library: "astro",
    topic: "view-transitions",
    reason: "SPA page tracking with Astro view transitions"
  })

Log: "Documentation to fetch: {docs_to_fetch.length} topics"
```

### Step 2: Fetch Each Documentation Set

```
fetched_docs = []
fetch_errors = []

FOR each doc in docs_to_fetch:
  TRY:
    Invoke subroutine: _shared/connectors/context7
      library: {doc.library}
      topic: {doc.topic}

    IF result.success:
      fetched_docs.push({
        library: doc.library,
        topic: doc.topic,
        content: result.content,
        source: result.source
      })
      Log: "Fetched: {doc.library}/{doc.topic}"
    ELSE:
      fetch_errors.push({
        library: doc.library,
        topic: doc.topic,
        error: "No content returned"
      })
      Log: "WARNING: No content for {doc.library}/{doc.topic}"

  CATCH error:
    fetch_errors.push({
      library: doc.library,
      topic: doc.topic,
      error: error.message
    })
    Log: "WARNING: Failed to fetch {doc.library}/{doc.topic}: {error.message}"
```

### Step 3: Handle Fetch Failures

```
# Documentation fetching is NOT blocking
# If fetches fail, log and continue - implementation guide will note unavailability

IF fetch_errors.length > 0:
  Log: "Documentation fetch warnings: {fetch_errors.length} topics unavailable"
  Log: "Build skill may need to use training knowledge or request manual docs"
```

### Step 4: Return Fetched Documentation

```
DOCS_FETCHED
============
Fetched: {fetched_docs.length} / {docs_to_fetch.length}
Errors: {fetch_errors.length}

--- FETCHED_DOCS ---
{FOR each doc in fetched_docs:}
## {doc.library}/{doc.topic}
Source: {doc.source}

{doc.content}

---
{END FOR}
--- END FETCHED_DOCS ---

--- FETCH_ERRORS ---
{FOR each err in fetch_errors:}
- {err.library}/{err.topic}: {err.error}
{END FOR}
--- END FETCH_ERRORS ---
```

---

## Output

| Field | Type | Description |
|-------|------|-------------|
| `fetched_docs` | array | Successfully fetched documentation |
| `fetch_errors` | array | Documentation that failed to fetch |
| `docs_to_fetch` | array | List of attempted fetches |

---

## Documentation Topics

### GTM Documentation

| Topic | Content |
|-------|---------|
| `dataLayer` | dataLayer structure, push patterns, variable access |
| `consent-mode` | Consent Mode v2, default states, update patterns |

### Astro Documentation

| Topic | Content |
|-------|---------|
| `view-transitions` | astro:page-load event, SPA navigation tracking |

---

## Failure Handling

Documentation fetching is **non-blocking**:

1. If context7 is unavailable → Log warning, continue
2. If specific topic fails → Log warning, continue
3. Implementation guide notes what docs were unavailable
4. Build skill can invoke context7 directly if needed

---

## Error Handling

| Condition | Action |
|-----------|--------|
| Network error | Log warning, add to fetch_errors |
| No content returned | Log warning, add to fetch_errors |
| context7 unavailable | Log warning, return empty fetched_docs |

**No HALT conditions** - documentation is supplementary.

---

## Validation

- [ ] Required docs list determined from config
- [ ] Each doc fetch attempted
- [ ] Successes and failures logged
- [ ] fetch_errors array populated for failures
- [ ] Non-blocking execution maintained
