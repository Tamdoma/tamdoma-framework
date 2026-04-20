---
name: connectors/context7
type: shared
version: "1.0.0"
description: |
  Fetches current library documentation from context7.com API.
  Returns documentation content for the calling skill to use inline.
---

# Context7 Documentation Fetcher

## Purpose

Fetches up-to-date library documentation from context7.com API. Skills invoke this subroutine when they need current API documentation, patterns, or examples for a specific library and topic.

## Inputs

| Input | Required | Description |
|-------|----------|-------------|
| `library` | Yes | Library name (e.g., "astro", "react", "gtm") |
| `topic` | Yes | Topic to search (e.g., "routing", "dataLayer", "view-transitions") |

## Process

### Step 1: Search for Library ID

Search context7 for the library and topic to get the library ID.

```bash
SEARCH_RESULT=$(curl -s "https://context7.com/api/v2/libs/search?libraryName=${library}&query=${topic}")
LIBRARY_ID=$(echo "$SEARCH_RESULT" | jq -r '.results[0].id')
```

**Validation:**
- If `LIBRARY_ID` is empty, null, or "null": `HALT: NO_LIBRARY_FOUND: ${library}`
- Log the library ID found for audit trail

### Step 2: Fetch Documentation

Fetch the documentation for the topic from the identified library.

```bash
DOCS=$(curl -s "https://context7.com/api/v2/context?libraryId=${LIBRARY_ID}&query=${topic}&type=txt")
```

**Validation:**
- If `DOCS` is empty: `HALT: NO_DOCS_FOUND: ${library}/${topic}`
- If response contains error: `HALT: API_ERROR: [error message]`

### Step 3: Return Documentation

Return the documentation content to the calling skill.

**Return format:**
```
CONTEXT7_FETCH
==============
Library: ${library}
Topic: ${topic}
Library ID: ${LIBRARY_ID}

--- DOCUMENTATION ---
${DOCS}
--- END DOCUMENTATION ---
```

## Error Handling

| Error | Response |
|-------|----------|
| Network failure | `HALT: NETWORK_ERROR: Unable to reach context7.com` |
| No library found | `HALT: NO_LIBRARY_FOUND: ${library}` |
| No docs for topic | `HALT: NO_DOCS_FOUND: ${library}/${topic}` |
| Rate limited | `HALT: RATE_LIMITED: Retry after delay` |
| Malformed response | `HALT: PARSE_ERROR: [raw response snippet]` |

## Usage from Skills

Skills invoke this subroutine when they need external documentation:

```markdown
### Step N: Fetch Implementation Documentation

IF container.type == "gtm":
  Invoke subroutine: connectors/context7
  - library: gtm
  - topic: dataLayer

Store fetched docs for inclusion in deliverable.
```

**Invocation pattern:**
```markdown
Invoke subroutine: connectors/context7
- library: astro
- topic: view-transitions
```

## Example: Fetching Astro View Transitions Docs

**Input:**
- library: `astro`
- topic: `view-transitions`

**Step 1 command:**
```bash
curl -s "https://context7.com/api/v2/libs/search?libraryName=astro&query=view-transitions"
```

**Step 2 command (with library ID from step 1):**
```bash
curl -s "https://context7.com/api/v2/context?libraryId=abc123&query=view-transitions&type=txt"
```

**Return:**
```
CONTEXT7_FETCH
==============
Library: astro
Topic: view-transitions
Library ID: abc123

--- DOCUMENTATION ---
[documentation content from context7]
--- END DOCUMENTATION ---
```

## Optional: Caching

Skills may optionally cache fetched docs to avoid repeated API calls:

**Cache path:** `/.spec/connectors/cache/context7/${library}-${topic}.md`

**Check cache before fetching:**
```markdown
1. Check if cache file exists
2. Check if cache is < 24 hours old (frontmatter.fetched_at)
3. If valid cache exists, use cached content
4. Otherwise, fetch fresh and optionally write cache
```

Caching is optional and skill-dependent. The default is inline fetch without caching.

## Notes

- context7.com is a public API, no authentication required
- Rate limits may apply; respect 429 responses
- Documentation content varies by library; some may be sparse
- Always verify fetched docs are relevant before including in deliverables
