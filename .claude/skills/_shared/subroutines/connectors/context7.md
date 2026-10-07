---
name: connectors/context7
type: shared
version: "2.0.0"
description: |
  Two-call documentation contract for context7: search emits candidates,
  fetch emits a pinned-library evidence block. The agent owns subject
  identity and candidate judgment; the script performs raw HTTP only.
  Outputs search candidate lines, a fetch evidence block, or
  DOCS_UNAVAILABLE; warns and continues on failure.
---

# Context7 Documentation Lookup Contract

## Purpose

Single documentation lookup for the framework. The script performs raw HTTP only, in two modes selected by MODE. MODE=search runs GET https://context7.com/api/v2/libs/search and emits one compact JSON candidate per result. MODE=fetch runs GET https://context7.com/api/v2/context for a caller-chosen libraryId and emits one JSON evidence block. All identity judgment sits with the calling agent: the script never picks a result, never picks a version, and never guesses a doc URL. Failures emit DOCS_UNAVAILABLE plus a WARN cause on stderr and exit 0.

## Inputs

Env names:

| Input | Mode | Required | Description |
|-------|------|----------|-------------|
| MODE | both | Yes | Literal search or fetch |
| LIBRARY | search | Yes | Library name for libs/search, for example astro |
| QUERY | both | Yes | Topic string, for example routing |
| LIBRARY_ID | fetch | Yes | Caller-chosen context7 libraryId: bare id (/withastro/docs) or id plus a versions entry (/withastro/astro/astro_6.3.1) |
| REQUESTED_VERSION | fetch | Yes | The subject version the caller claims, echoed verbatim |
| SUBJECT | fetch | No | One-line subject identity recorded in evidence |
| REASON | fetch | No | One-line lookup reason recorded in evidence |

No authentication: all context7 calls are anonymous and unconditional. There is no API key input.

## Output

MODE=search stdout, on 2xx with parseable .results: one compact JSON object per result:

```json
{"id":"/withastro/astro","title":"Astro","description":"Astro web framework","versions":["astro_6.3.1","astro_5.9.0"],"trustScore":9.4,"state":"active"}
```

Fields: id, title, description, versions, trustScore, state, in that order. Fields missing upstream serialize as null. One line per result, in upstream order, with no selection applied.

MODE=fetch stdout, on 2xx with a non-error-object nonempty body: one JSON evidence block:

```json
{
  "subject": "astro 6.3.1 routing",
  "source_identity": "/withastro/astro/astro_6.3.1",
  "final_url": "https://context7.com/withastro/astro/astro_6.3.1",
  "requested_version": "astro_6.3.1",
  "served_version": "astro_6.3.1",
  "fetched_at": "2026-09-18T00:00:00Z",
  "reason": "routing reference",
  "proof": "yes",
  "excerpt": "fetched text"
}
```

served_version is the entry suffix of LIBRARY_ID when the id carries a third segment (/org/name/entry), else the literal unversioned. The entry string is kept verbatim. proof is yes only when served_version equals REQUESTED_VERSION verbatim, else no. excerpt is the raw fetched text for in-context use only.

DOCS_UNAVAILABLE:library-or-LIBRARY_ID/query on stdout plus WARN: cause on stderr for: missing inputs, transport failure, non-2xx after retry, unparseable search JSON, empty search results, error-object fetch body, or empty fetch body. Exit 0 always. Warnings go to stderr only. Evidence lives in context for one run. No cache files. No workspace writes.

## Identity judgment (agent)

The agent performs all identity judgment; the script performs none.

- Fix the subject identity before calling: package name plus the exact installed or planned version for libraries; publisher plus product plus API revision for vendor docs such as GTM, GA4, or Clarity.
- Run MODE=search when the libraryId is not yet established. Judge candidates against the subject; one candidate is acceptable only when its identity matches the subject, not merely the topic.
- Call MODE=fetch for the accepted candidate. When a version is established, pin by setting LIBRARY_ID to id plus the chosen versions entry, so the entry label stays verbatim in the evidence.
- When no version entry applies, call fetch with the bare id; served_version then reports unversioned.
- When nothing acceptable is found, return DOCS_UNAVAILABLE with a cause instead of fetching an approximate match.

## Evidence row

The evidence row contract delivered to callers is:

{ subject, source_identity, final_url, requested_version, served_version, fetched_at, reason, proof }

MODE=fetch emits this shape plus excerpt. proof is yes only when served_version equals requested_version verbatim; proof no is honest evidence of a version mismatch and stays usable. Never relabel served_version to match the request. Evidence from the Web-search step is recorded in the same row shape; callers accept it.

## Lookup diagnostics

The lookup diagnostics contract records rejected candidates as entries of:

{ subject, candidate, reason_rejected }

The agent logs one entry per rejected candidate to the run's lookup diagnostics, and records a one-line subject identity plus topic reason for the accepted call via SUBJECT and REASON.

## Web-search step

When the requested version is not established, or no candidate is acceptable, the agent runs WebSearch for the publisher's versioned docs, release notes, changelog, or API reference, then uses WebFetch to consult acceptable results. This replaces the deleted script-owned doc-URL machinery: no doc URL is fetched by this script. The fetched page is recorded as an evidence row in the contract above. When the web step also finds nothing acceptable, the agent returns DOCS_UNAVAILABLE with a cause.

## Retry

One retry on curl transport failure or HTTP 429, honoring Retry-After capped at 5 seconds (default 1, non-numeric treated as 1), with a WARN: retrying line on stderr. Same behavior in both modes. Any other HTTP error, or a second failure, goes to DOCS_UNAVAILABLE. Exit 0 always.

## Procedure

```bash
set -u
MODE="${MODE:-}"
LIBRARY="${LIBRARY:-}"
QUERY="${QUERY:-}"
LIBRARY_ID="${LIBRARY_ID:-}"
REQUESTED_VERSION="${REQUESTED_VERSION:-}"
SUBJECT="${SUBJECT:-}"
REASON="${REASON:-}"
unavailable() {
reason="$1"
slug="${LIBRARY:-unknown}"
if [ "$MODE" = "fetch" ]; then
slug="${LIBRARY_ID:-unknown}"
fi
q="${QUERY:-unknown}"
echo "WARN: $slug/$q: $reason" >&2
echo "DOCS_UNAVAILABLE:$slug/$q"
exit 0
}
if [ "$MODE" != "search" ] && [ "$MODE" != "fetch" ]; then
unavailable "unknown or missing MODE"
fi
if [ "$MODE" = "search" ]; then
if [ -z "$LIBRARY" ] || [ -z "$QUERY" ]; then
unavailable "missing required inputs"
fi
else
if [ -z "$LIBRARY_ID" ] || [ -z "$QUERY" ] || [ -z "$REQUESTED_VERSION" ]; then
unavailable "missing required inputs"
fi
fi
TMP_BODY="$(mktemp)"
TMP_HEADERS="$(mktemp)"
trap 'rm -f "$TMP_BODY" "$TMP_HEADERS"' EXIT
FETCH_HTTP_CODE=""
FETCH_CURL_EXIT=0
fetch_with_retry() {
body_file="$1"
headers_file="$2"
shift 2
attempt=0
http_code=""
curl_exit=0
while [ "$attempt" -lt 2 ]; do
attempt=$((attempt + 1))
http_code="$(curl -sS -o "$body_file" -D "$headers_file" -w '%{http_code}' "$@" 2>/dev/null)"
curl_exit=$?
if [ "$curl_exit" -ne 0 ] || [ "$http_code" = "429" ]; then
if [ "$attempt" -lt 2 ]; then
sleep_secs=1
if [ "$curl_exit" -eq 0 ]; then
retry_after="$(grep -i '^Retry-After:' "$headers_file" 2>/dev/null | sed -e 's/^[^:]*://' -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//' | sed -n '1p')"
case "$retry_after" in
''|*[!0-9]*)
sleep_secs=1
;;
*)
if [ "$retry_after" -gt 5 ]; then
sleep_secs=5
else
sleep_secs="$retry_after"
fi
;;
esac
fi
if [ "$curl_exit" -ne 0 ]; then
echo "WARN: retrying after curl exit $curl_exit (attempt $attempt/2)" >&2
else
echo "WARN: retrying after HTTP 429 (attempt $attempt/2)" >&2
fi
sleep "$sleep_secs"
continue
fi
break
fi
break
done
FETCH_HTTP_CODE="$http_code"
FETCH_CURL_EXIT="$curl_exit"
}
if [ "$MODE" = "search" ]; then
fetch_with_retry "$TMP_BODY" "$TMP_HEADERS" -G "https://context7.com/api/v2/libs/search" --data-urlencode "libraryName=$LIBRARY" --data-urlencode "query=$QUERY"
if [ "$FETCH_CURL_EXIT" -ne 0 ]; then
unavailable "search transport failure"
fi
case "$FETCH_HTTP_CODE" in
2*)
;;
*)
unavailable "search HTTP $FETCH_HTTP_CODE"
;;
esac
if ! jq -e '.results' "$TMP_BODY" >/dev/null 2>&1; then
unavailable "search unparseable response"
fi
if [ "$(jq -r '.results | length' "$TMP_BODY" 2>/dev/null)" = "0" ]; then
unavailable "no library found"
fi
jq -c '.results[] | {id: .id, title: .title, description: .description, versions: .versions, trustScore: .trustScore, state: .state}' "$TMP_BODY"
exit 0
fi
fetch_with_retry "$TMP_BODY" "$TMP_HEADERS" -G "https://context7.com/api/v2/context" --data-urlencode "libraryId=$LIBRARY_ID" --data-urlencode "query=$QUERY" --data-urlencode "type=txt"
if [ "$FETCH_CURL_EXIT" -ne 0 ]; then
unavailable "context transport failure"
fi
case "$FETCH_HTTP_CODE" in
2*)
;;
*)
unavailable "context HTTP $FETCH_HTTP_CODE"
;;
esac
if jq -e 'type == "object" and has("error")' "$TMP_BODY" >/dev/null 2>&1; then
unavailable "context error response"
fi
if ! grep -q '[^[:space:]]' "$TMP_BODY" 2>/dev/null; then
unavailable "context empty response"
fi
SERVED_VERSION="unversioned"
case "$LIBRARY_ID" in
/*/*/*)
SERVED_VERSION="${LIBRARY_ID##*/}"
;;
esac
if [ -z "$SERVED_VERSION" ]; then
SERVED_VERSION="unversioned"
fi
PROOF="no"
if [ "$SERVED_VERSION" = "$REQUESTED_VERSION" ]; then
PROOF="yes"
fi
FETCHED_AT="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
FINAL_URL="https://context7.com$LIBRARY_ID"
jq -n --arg subject "$SUBJECT" --arg source_identity "$LIBRARY_ID" --arg final_url "$FINAL_URL" --arg requested_version "$REQUESTED_VERSION" --arg served_version "$SERVED_VERSION" --arg fetched_at "$FETCHED_AT" --arg reason "$REASON" --arg proof "$PROOF" --rawfile excerpt "$TMP_BODY" '{subject: $subject, source_identity: $source_identity, final_url: $final_url, requested_version: $requested_version, served_version: $served_version, fetched_at: $fetched_at, reason: $reason, proof: $proof, excerpt: $excerpt}'
exit 0
```
