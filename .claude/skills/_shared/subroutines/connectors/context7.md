---
name: connectors/context7
type: shared
version: "1.0.0"
description: |
  Documentation lookup contract via context7 with primary-URL fallback.
  Inputs library, query, version (latest allowed), optional source_url.
  Outputs one JSON evidence block or DOCS_UNAVAILABLE; warns and continues on failure.
---

# Context7 Documentation Lookup Contract

## Purpose

Single documentation lookup for the framework. Skills call this contract when they need current library docs. It queries context7, pins versions, falls back to a primary URL when the index has no versions, and always returns either evidence or an unavailable marker. It warns and continues, never stops the run.

## Inputs

| Input | Required | Description |
|-------|----------|-------------|
| library | Yes | Library name, for example astro |
| query | Yes | Topic to search, for example routing |
| version | Yes | Requested version, for example 6.3.1, or literal latest for no constraint |
| source_url | No | Primary documentation page used only when the selected result has empty versions |

Env names: LIBRARY, QUERY, VERSION, SOURCE_URL (optional), CONTEXT7_API_KEY (optional).

## Output

One of:

- JSON evidence block on stdout:

```json
{
  "source_id": "/withastro/astro/astro_6.3.1",
  "source_url": "https://context7.com/withastro/astro/astro_6.3.1",
  "requested_version": "6.3.1",
  "evidence_version": "astro_6.3.1",
  "fetched_at": "2026-09-18T00:00:00Z",
  "excerpt": "fetched text"
}
```

Fields: source_id is the context7 library id with version suffix when pinned, or primary for the URL path. source_url is https://context7.com plus the id, or the fetched URL. requested_version echoes input verbatim. evidence_version is the matched entry or unversioned, never the requested string on fallback paths. fetched_at is UTC ISO8601 from date -u. excerpt is fetched text.

- DOCS_UNAVAILABLE:library/query on stdout with a WARN: line on stderr naming the cause.

Exit 0 always. Warnings go to stderr. Evidence lives in context for one run. No cache files. No workspace writes.

## Version matching

Search GET /api/v2/libs/search with libraryName and query. Pick the first result whose versions contains the requested version, else the first result.

Against the selected result versions:

- latest with non-empty versions: pin highest entry by numeric-tuple compare (sort -V semantics). Empty: unversioned or primary path.
- Exact entry present: fetch libraryId=id/entry.
- Non-empty without exact: fetch id/nearest where nearest is highest entry less than or equal to requested, else lowest entry.
- Empty plus source_url: primary-URL path.
- Empty without source_url: unversioned fetch with libraryId=id.

evidence_version is the matched entry or unversioned.

## Primary-URL path

curl -fSL the source_url. HTML to text: break tags onto separate lines, drop script, style, nav, header, footer, form blocks, strip tags, decode &amp; &lt; &gt; &quot; &#39; &nbsp;, drop blank lines. Reject to unavailable on non-2xx after retry, on login or error markers (sign in, log in, password, 404, not found in title or first 20 lines, case-insensitive), or on empty extraction. Success uses source_id=primary, source_url=fetched URL, evidence_version=unversioned.

## Retry and auth

One retry only on curl transport failure (exit non-zero, except 22 from -f) or HTTP 429. Retry emits WARN: retrying library/query to stderr and honors Retry-After capped at 5 seconds (default 1, non-numeric defaults to 1). Second failure, any other HTTP error, or error JSON where text is required goes to unavailable with a stderr warning. CONTEXT7_API_KEY is sent as Authorization: Bearer only when set. The value is never logged. All query params use curl -G --data-urlencode.

## Procedure

```bash
set -u
LIBRARY="${LIBRARY:-}"
QUERY="${QUERY:-}"
VERSION="${VERSION:-}"
SOURCE_URL="${SOURCE_URL:-}"
API_KEY="${CONTEXT7_API_KEY:-}"
unavailable() {
reason="$1"
lib="${LIBRARY:-unknown}"
q="${QUERY:-unknown}"
echo "WARN: $lib/$q: $reason" >&2
echo "DOCS_UNAVAILABLE:$lib/$q"
exit 0
}
if [ -z "$LIBRARY" ] || [ -z "$QUERY" ] || [ -z "$VERSION" ]; then
unavailable "missing required inputs"
fi
TMP_SEARCH_BODY="$(mktemp)"
TMP_SEARCH_HEADERS="$(mktemp)"
TMP_CONTEXT_BODY="$(mktemp)"
TMP_CONTEXT_HEADERS="$(mktemp)"
TMP_PRIMARY_BODY="$(mktemp)"
TMP_PRIMARY_HEADERS="$(mktemp)"
TMP_PRIMARY_TEXT="$(mktemp)"
trap 'rm -f "$TMP_SEARCH_BODY" "$TMP_SEARCH_HEADERS" "$TMP_CONTEXT_BODY" "$TMP_CONTEXT_HEADERS" "$TMP_PRIMARY_BODY" "$TMP_PRIMARY_HEADERS" "$TMP_PRIMARY_TEXT"' EXIT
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
if [ "$curl_exit" -ne 0 ]; then
if [ "$curl_exit" -eq 22 ]; then
if [ "$http_code" = "429" ] && [ "$attempt" -lt 2 ]; then
retry_after="$(grep -i '^Retry-After:' "$headers_file" 2>/dev/null | sed -e 's/^[Rr][Ee][Tt][Rr][Yy]-[Aa][Ff][Tt][Ee][Rr]://' -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//' | sed -n '1p')"
sleep_secs=1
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
echo "WARN: retrying $LIBRARY/$QUERY after HTTP 429 (attempt $attempt/2)" >&2
sleep "$sleep_secs"
continue
fi
FETCH_HTTP_CODE="$http_code"
FETCH_CURL_EXIT="$curl_exit"
return 0
fi
if [ "$attempt" -lt 2 ]; then
echo "WARN: retrying $LIBRARY/$QUERY after curl exit $curl_exit (attempt $attempt/2)" >&2
sleep 1
continue
fi
FETCH_HTTP_CODE="$http_code"
FETCH_CURL_EXIT="$curl_exit"
return 0
fi
if [ "$http_code" = "429" ]; then
if [ "$attempt" -lt 2 ]; then
retry_after="$(grep -i '^Retry-After:' "$headers_file" 2>/dev/null | sed -e 's/^[Rr][Ee][Tt][Rr][Yy]-[Aa][Ff][Tt][Ee][Rr]://' -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//' | sed -n '1p')"
sleep_secs=1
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
echo "WARN: retrying $LIBRARY/$QUERY after HTTP 429 (attempt $attempt/2)" >&2
sleep "$sleep_secs"
continue
fi
fi
FETCH_HTTP_CODE="$http_code"
FETCH_CURL_EXIT=0
return 0
done
}
extract_ver() {
printf '%s' "$1" | grep -oE '[0-9]+([.][0-9]+)*' 2>/dev/null | sed -n '$p'
}
version_lte() {
a="$1"
b="$2"
if [ -z "$a" ]; then
a="0"
fi
if [ -z "$b" ]; then
b="0"
fi
first="$( { echo "$a"; echo "$b"; } | sort -V | sed -n '1p' )"
[ "$first" = "$a" ]
}
if [ -n "$API_KEY" ]; then
fetch_with_retry "$TMP_SEARCH_BODY" "$TMP_SEARCH_HEADERS" -G "https://context7.com/api/v2/libs/search" --data-urlencode "libraryName=$LIBRARY" --data-urlencode "query=$QUERY" -H "Authorization: Bearer $API_KEY"
else
fetch_with_retry "$TMP_SEARCH_BODY" "$TMP_SEARCH_HEADERS" -G "https://context7.com/api/v2/libs/search" --data-urlencode "libraryName=$LIBRARY" --data-urlencode "query=$QUERY"
fi
if [ "$FETCH_CURL_EXIT" -ne 0 ]; then
unavailable "search transport failure"
fi
if [ "$FETCH_HTTP_CODE" = "429" ]; then
unavailable "search rate limited"
fi
case "$FETCH_HTTP_CODE" in
2*)
;;
*)
unavailable "search HTTP $FETCH_HTTP_CODE"
;;
esac
if ! jq -e '.results' "$TMP_SEARCH_BODY" >/dev/null 2>&1; then
unavailable "search unparseable response"
fi
if [ "$VERSION" = "latest" ]; then
SELECTED="$(jq -c '.results[0] // empty' "$TMP_SEARCH_BODY")"
else
SELECTED="$(jq -c --arg req "$VERSION" '.results as $rs | (($rs | map(select((.versions // []) | map(select(. == $req or endswith($req))) | length > 0)) | .[0]) // $rs[0]) // empty' "$TMP_SEARCH_BODY")"
fi
if [ -z "$SELECTED" ]; then
unavailable "no library found"
fi
SELECTED_ID="$(printf '%s' "$SELECTED" | jq -r '.id // empty')"
if [ -z "$SELECTED_ID" ] || [ "$SELECTED_ID" = "null" ]; then
unavailable "no library found"
fi
VERSIONS_LEN="$(printf '%s' "$SELECTED" | jq -r '(.versions // []) | length')"
LIBRARY_ID=""
EVIDENCE_VERSION=""
NEED_PRIMARY="no"
if [ "$VERSION" = "latest" ]; then
if [ "$VERSIONS_LEN" != "0" ]; then
TMP_VMAP="$(mktemp)"
printf '%s' "$SELECTED" | jq -r '(.versions // [])[]' | while IFS= read -r entry; do
if [ -z "$entry" ]; then
continue
fi
ver="$(extract_ver "$entry")"
if [ -z "$ver" ]; then
ver="0"
fi
echo "$ver|$entry" >> "$TMP_VMAP"
done
HIGHEST_LINE="$(sort -t '|' -k1,1V "$TMP_VMAP" 2>/dev/null | sed -n '$p')"
rm -f "$TMP_VMAP"
PINNED_ENTRY="$(echo "$HIGHEST_LINE" | sed -e 's/^[^|]*|//')"
if [ -z "$PINNED_ENTRY" ]; then
unavailable "version match failed"
fi
LIBRARY_ID="$SELECTED_ID/$PINNED_ENTRY"
EVIDENCE_VERSION="$PINNED_ENTRY"
else
if [ -n "$SOURCE_URL" ]; then
NEED_PRIMARY="yes"
else
LIBRARY_ID="$SELECTED_ID"
EVIDENCE_VERSION="unversioned"
fi
fi
else
if [ "$VERSIONS_LEN" != "0" ]; then
EXACT_ENTRY=""
while IFS= read -r entry; do
if [ -z "$entry" ]; then
continue
fi
ever="$(extract_ver "$entry")"
if [ "$ever" = "$VERSION" ]; then
EXACT_ENTRY="$entry"
break
fi
done <<EOF_VERSIONS
$(printf '%s' "$SELECTED" | jq -r '(.versions // [])[]')
EOF_VERSIONS
if [ -n "$EXACT_ENTRY" ]; then
LIBRARY_ID="$SELECTED_ID/$EXACT_ENTRY"
EVIDENCE_VERSION="$EXACT_ENTRY"
else
TMP_VMAP2="$(mktemp)"
TMP_SORTED="$(mktemp)"
printf '%s' "$SELECTED" | jq -r '(.versions // [])[]' | while IFS= read -r entry; do
if [ -z "$entry" ]; then
continue
fi
ver="$(extract_ver "$entry")"
if [ -z "$ver" ]; then
ver="0"
fi
echo "$ver|$entry" >> "$TMP_VMAP2"
done
sort -t '|' -k1,1V "$TMP_VMAP2" > "$TMP_SORTED" 2>/dev/null
rm -f "$TMP_VMAP2"
LOWEST="$(sed -n '1p' "$TMP_SORTED" | sed -e 's/^[^|]*|//')"
NEAREST=""
while IFS='|' read -r cver centry; do
if [ -z "$cver" ]; then
continue
fi
if version_lte "$cver" "$VERSION"; then
NEAREST="$centry"
fi
done < "$TMP_SORTED"
rm -f "$TMP_SORTED"
if [ -n "$NEAREST" ]; then
PINNED_ENTRY="$NEAREST"
else
PINNED_ENTRY="$LOWEST"
fi
if [ -z "$PINNED_ENTRY" ]; then
unavailable "version match failed"
fi
LIBRARY_ID="$SELECTED_ID/$PINNED_ENTRY"
EVIDENCE_VERSION="$PINNED_ENTRY"
fi
else
if [ -n "$SOURCE_URL" ]; then
NEED_PRIMARY="yes"
else
LIBRARY_ID="$SELECTED_ID"
EVIDENCE_VERSION="unversioned"
fi
fi
fi
if [ "$NEED_PRIMARY" = "yes" ]; then
fetch_with_retry "$TMP_PRIMARY_BODY" "$TMP_PRIMARY_HEADERS" -fSL "$SOURCE_URL"
if [ "$FETCH_CURL_EXIT" -ne 0 ] && [ "$FETCH_CURL_EXIT" -ne 22 ]; then
unavailable "primary transport failure"
fi
if [ "$FETCH_HTTP_CODE" = "429" ]; then
unavailable "primary rate limited"
fi
case "$FETCH_HTTP_CODE" in
2*)
;;
*)
unavailable "primary HTTP $FETCH_HTTP_CODE"
;;
esac
sed -e 's/>/>\n/g' "$TMP_PRIMARY_BODY" | sed -e '/<script/I,/<\/script>/Id' -e '/<style/I,/<\/style>/Id' -e '/<nav/I,/<\/nav>/Id' -e '/<header/I,/<\/header>/Id' -e '/<footer/I,/<\/footer>/Id' -e '/<form/I,/<\/form>/Id' | sed -e 's/<[^>]*>//g' -e 's/&amp;/\&/g' -e 's/&lt;/</g' -e 's/&gt;/>/g' -e 's/&quot;/"/g' -e "s/&#39;/'/g" -e 's/&nbsp;/ /g' | sed -e '/^[[:space:]]*$/d' > "$TMP_PRIMARY_TEXT"
if [ ! -s "$TMP_PRIMARY_TEXT" ]; then
unavailable "primary empty extraction"
fi
TITLE_TEXT="$(grep -i -o '<title[^>]*>.*</title>' "$TMP_PRIMARY_BODY" 2>/dev/null | sed -e 's/<[^>]*>//g' || true)"
if printf '%s' "$TITLE_TEXT" | grep -qiE 'sign in|log in|password|404|not found'; then
unavailable "primary login or error page"
fi
if sed -n '1,20p' "$TMP_PRIMARY_TEXT" | grep -qiE 'sign in|log in|password|404|not found'; then
unavailable "primary login or error page"
fi
FETCHED_AT="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
jq -n --arg source_id "primary" --arg source_url "$SOURCE_URL" --arg requested_version "$VERSION" --arg evidence_version "unversioned" --arg fetched_at "$FETCHED_AT" --rawfile excerpt "$TMP_PRIMARY_TEXT" '{source_id: $source_id, source_url: $source_url, requested_version: $requested_version, evidence_version: $evidence_version, fetched_at: $fetched_at, excerpt: $excerpt}'
exit 0
fi
if [ -n "$API_KEY" ]; then
fetch_with_retry "$TMP_CONTEXT_BODY" "$TMP_CONTEXT_HEADERS" -G "https://context7.com/api/v2/context" --data-urlencode "libraryId=$LIBRARY_ID" --data-urlencode "query=$QUERY" --data-urlencode "type=txt" -H "Authorization: Bearer $API_KEY"
else
fetch_with_retry "$TMP_CONTEXT_BODY" "$TMP_CONTEXT_HEADERS" -G "https://context7.com/api/v2/context" --data-urlencode "libraryId=$LIBRARY_ID" --data-urlencode "query=$QUERY" --data-urlencode "type=txt"
fi
if [ "$FETCH_CURL_EXIT" -ne 0 ]; then
unavailable "context transport failure"
fi
if [ "$FETCH_HTTP_CODE" = "429" ]; then
unavailable "context rate limited"
fi
case "$FETCH_HTTP_CODE" in
2*)
;;
*)
unavailable "context HTTP $FETCH_HTTP_CODE"
;;
esac
if jq -e 'type == "object" and has("error")' "$TMP_CONTEXT_BODY" >/dev/null 2>&1; then
unavailable "context error response"
fi
if ! grep -q '[^[:space:]]' "$TMP_CONTEXT_BODY" 2>/dev/null; then
unavailable "context empty response"
fi
FETCHED_AT="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
CONTEXT_SOURCE_URL="https://context7.com$LIBRARY_ID"
jq -n --arg source_id "$LIBRARY_ID" --arg source_url "$CONTEXT_SOURCE_URL" --arg requested_version "$VERSION" --arg evidence_version "$EVIDENCE_VERSION" --arg fetched_at "$FETCHED_AT" --rawfile excerpt "$TMP_CONTEXT_BODY" '{source_id: $source_id, source_url: $source_url, requested_version: $requested_version, evidence_version: $evidence_version, fetched_at: $fetched_at, excerpt: $excerpt}'
exit 0
```
