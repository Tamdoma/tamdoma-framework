---
name: api/fetch-docs
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Fetches implementation documentation using context7 connector.
  Preloads the skill's declared docs: list before desired-state generation.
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
| `skill.docs` | Skill frontmatter `docs:` list | Declared docs entries (library, query, version_source, source_url, optional subject) to preload |

## Process

### Step 1: Determine Required Documentation

This subroutine is the skill's declared-list preload, run once per run before desired-state generation.

```
docs_to_fetch = []

# docs_to_fetch is the skill's declared `docs:` frontmatter list.
# Each entry resolves `version` from its `version_source`
# (`literal:<value>` → the value verbatim) and carries
# {library, query, version, subject, source_url?, reason}.
# subject is the identity of what the docs describe: the entry's
# `subject` frontmatter field when present, otherwise the resolved
# package name + version.
FOR each entry in skill.docs:
  version = entry.version_source after the "literal:" prefix
  subject = entry.subject if present, else "{entry.library} {version}"
  docs_to_fetch.push({
    library: entry.library,
    query: entry.query,
    version: version,
    subject: subject,
    source_url: entry.source_url,
    reason: "Declared docs entry {entry.library}/{entry.query}"
  })

Log: "Documentation to fetch: {docs_to_fetch.length} queries"
```

### Step 2: Fetch Each Documentation Set

```
fetched_docs = []
rejected_candidates = []
fetch_errors = []

FOR each doc in docs_to_fetch:
  TRY:
    Invoke subroutine: connectors/context7 in search mode
      library: {doc.library}
      query: {doc.query}

    IF result is DOCS_UNAVAILABLE:
      Log: "WARNING: Context7 search unavailable for {doc.library}/{doc.query} ({cause}); trying web search"
      candidates = []
    ELSE:
      candidates = result

    # The agent judges the returned candidates against the doc's subject
    # identity. Rejected candidates are recorded to lookup diagnostics as
    # { subject, candidate, reason_rejected }, never into evidence.
    FOR each candidate in candidates not matching the doc's subject or {doc.version}:
      rejected_candidates.push({
        subject: doc.subject,
        candidate: candidate.id,
        reason_rejected: <why the candidate does not serve the subject/version>
      })

    IF the requested version or API revision is unestablished OR no acceptable candidate:
      Run WebSearch for the publisher's versioned docs, release notes,
      changelog, or API reference for the revision actually used.
      Judge web results against the doc's subject and topic, recording
      rejected hits in rejected_candidates. Consult acceptable results
      with WebFetch and keep their real served_version labels.

      IF accepted, consulted web content is found:
        fetched_docs.push({
          library: doc.library,
          query: doc.query,
          evidence: {
            subject: doc.subject,
            source_identity: <identity of the accepted web source>,
            final_url: <final fetched URL>,
            requested_version: doc.version,
            served_version: <served release label, or unversioned>,
            fetched_at: <UTC fetch time>,
            reason: <one-line identity and topic reason>,
            proof: <yes only if served_version equals requested_version verbatim, else no>,
            excerpt: <consulted content, kept in context only>
          }
        })
        Log: "Fetched: {doc.library}/{doc.query} (web)"
      ELSE:
        fetch_errors.push({
          library: doc.library,
          query: doc.query,
          error: "DOCS_UNAVAILABLE: no acceptable candidate"
        })
        Log: "WARNING: DOCS_UNAVAILABLE for {doc.library}/{doc.query} (no acceptable candidate)"
      CONTINUE

    # Only an accepted Context7 candidate reaches this fetch.
    Invoke subroutine: connectors/context7 in fetch mode
      library_id: {picked LIBRARY_ID}
      query: {doc.query}
      requested_version: {doc.version}
      subject: {doc.subject}
      reason: {doc.reason}

    IF result is DOCS_UNAVAILABLE:
      fetch_errors.push({
        library: doc.library,
        query: doc.query,
        error: "DOCS_UNAVAILABLE: {cause}"
      })
      Log: "WARNING: DOCS_UNAVAILABLE for {doc.library}/{doc.query} ({cause})"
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

`implementation-guide.md` and the execution log cite the canonical evidence row per entry (`subject`, `source_identity`, `final_url`, `requested_version`, `served_version`, `fetched_at`, `reason`, `proof`) — the excerpt stays in context and is never written into a deliverable or `log_path`. `proof` is `yes` only when `served_version` equals `requested_version` verbatim; content served for another release keeps its real `served_version` label and is marked `proof: no`, and unversioned content keeps `unversioned`. The consuming `output/write-deliverables` step uses the in-context evidence, not a persisted copy.

```
DOCS_FETCHED
============
Fetched: {fetched_docs.length} / {docs_to_fetch.length}
Errors: {fetch_errors.length}

--- FETCHED_DOCS ---
{FOR each doc in fetched_docs:}
## {doc.library}/{doc.query}
subject: {doc.evidence.subject}
source_identity: {doc.evidence.source_identity}
final_url: {doc.evidence.final_url}
requested_version: {doc.evidence.requested_version}
served_version: {doc.evidence.served_version}
fetched_at: {doc.evidence.fetched_at}
reason: {doc.evidence.reason}
proof: {yes if served_version equals requested_version verbatim, else no}
---
{END FOR}
--- END FETCHED_DOCS ---

--- REJECTED_CANDIDATES ---
{FOR each rej in rejected_candidates:}
- subject: {rej.subject}
  candidate: {rej.candidate}
  reason_rejected: {rej.reason_rejected}
{END FOR}
--- END REJECTED_CANDIDATES ---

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
