Report 1: context7 connector contract plus scripted test

Changed files and reasons:
- .claude/skills/_shared/subroutines/connectors/context7.md - rewrite to single docs lookup contract, one runnable bash block, warn and continue, version pinning, primary URL fallback, single retry with capped Retry-After, optional Bearer auth
- .claude/hooks/tests/context7-connector.test.ts - new harness, extracts the one bash block, writes script plus stub curl to .temp, chmod 0755 both, spawns with stub first on PATH, 10 tests
- .claude/hooks/tests/fixtures/context7-connector/exact-version - search with 6.3.1 5.9.0 plus context, pins 6.3.1
- .claude/hooks/tests/fixtures/context7-connector/nearest-version - same search, request 6.0.0 falls to 5.9.0
- .claude/hooks/tests/fixtures/context7-connector/primary-url - empty versions plus source_url, guide HTML to primary unversioned
- .claude/hooks/tests/fixtures/context7-connector/unversioned-no-source - empty versions no source, unversioned context fetch
- .claude/hooks/tests/fixtures/context7-connector/rate-limit - search 429 then 200 then context, one WARN retry
- .claude/hooks/tests/fixtures/context7-connector/network-failure - netfail twice to unavailable
- .claude/hooks/tests/fixtures/context7-connector/error-body - empty versions, context error JSON plus login HTML, both to unavailable

Tests run:
- bun test ./.claude/hooks/tests/context7-connector.test.ts against OLD context7.md - red, 0 pass 10 fail, no bash extraction plus HALT present, see red output below
- bun test ./.claude/hooks/tests/context7-connector.test.ts after rewrite - green, 10 pass 0 fail, see green output below
- manual rate-limit run of extracted block with stub - exit 0, one WARN retrying after 429, requests.log order search search context with pinned 6.3.1, see manual section below

Known limitations:
- HTML to text is heuristic sed pipeline, client rendered pages yield thin excerpts beyond login markers, per plan D14
- Nearest ignores prerelease labels, numeric tuple only via sort -V
- Retry-After date form not parsed, defaults to 1s, numeric capped at 5s
- Search pick uses suffix match, exact uses numeric extraction, edge overlap like 16.3.1 vs 6.3.1 could mismatch, single result fixtures unaffected

Unverified criteria:
- none

Fixture file list:
- error-body/error.json error-body/login.html error-body/requests.json error-body/search.json
- exact-version/context.txt exact-version/requests.json exact-version/search.json
- nearest-version/context.txt nearest-version/requests.json nearest-version/search.json
- network-failure/requests.json
- primary-url/guide.html primary-url/requests.json primary-url/search.json
- rate-limit/context.txt rate-limit/rate.json rate-limit/requests.json rate-limit/search.json
- unversioned-no-source/context.txt unversioned-no-source/requests.json unversioned-no-source/search.json

Red output follows:

bun test v1.4.2 (744846f84)

.claude/hooks/tests/context7-connector.test.ts:
162 | expect(v.charAt(10)).toBe('T');
163 | expect(v.charAt(19)).toBe('Z');
164 | }
165 | test('contract doc has exactly one bash block and no halt marker', function () {
166 | const md = fs.readFileSync(CONTEXT7_MD, 'utf8');
167 | expect(md).not.toContain('HALT');
                     ^
error: expect(received).not.toContain(expected)

Expected to not contain: "HALT"
Received: "---\nname: connectors/context7\ntype: shared\nversion: \"1.0.0\"\ndescription: |\n  Fetches current library documentation from context7.com API.\n  Returns documentation content for the calling skill to use inline.\n---\n\n# Context7 Documentation Fetcher\n\n## Purpose\n\nFetches up-to-date library documentation from context7.com API. Skills invoke this subroutine when they need current API documentation, patterns, or examples for a specific library and topic.\n\n## Inputs\n\n| Input | Required | Description |\n|-------|----------|-------------|\n| `library` | Yes | Library name (e.g., \"astro\", \"react\", \"gtm\") |\n| `topic` | Yes | Topic to search (e.g., \"routing\", \"dataLayer\", \"view-transitions\") |\n\n## Process\n\n### Step 1: Search for Library ID\n\nSearch context7 for the library and topic to get the library ID.\n\n```bash\nSEARCH_RESULT=$(curl -s \"https://context7.com/api/v2/libs/search?libraryName=${library}&query=${topic}\")\nLIBRARY_ID=$(echo \"$SEARCH_RESULT\" | jq -r '.results[0].id')\n```\n\n**Validation:**\n- If `LIBRARY_ID` is empty, null, or \"null\": `HALT: NO_LIBRARY_FOUND: ${library}`\n- Log the library ID found for audit trail\n\n### Step 2: Fetch Documentation\n\nFetch the documentation for the topic from the identified library.\n\n```bash\nDOCS=$(curl -s \"https://context7.com/api/v2/context?libraryId=${LIBRARY_ID}&query=${topic}&type=txt\")\n```\n\n**Validation:**\n- If `DOCS` is empty: `HALT: NO_DOCS_FOUND: ${library}/${topic}`\n- If response contains error: `HALT: API_ERROR: [error message]`\n\n### Step 3: Return Documentation\n\nReturn the documentation content to the calling skill.\n\n**Return format:**\n```\nCONTEXT7_FETCH\n==============\nLibrary: ${library}\nTopic: ${topic}\nLibrary ID: ${LIBRARY_ID}\n\n--- DOCUMENTATION ---\n${DOCS}\n--- END DOCUMENTATION ---\n```\n\n## Error Handling\n\n| Error | Response |\n|-------|----------|\n| Network failure | `HALT: NETWORK_ERROR: Unable to reach context7.com` |\n| No library found | `HALT: NO_LIBRARY_FOUND: ${library}` |\n| No docs for topic | `HALT: NO_DOCS_FOUND: ${library}/${topic}` |\n| Rate limited | `HALT: RATE_LIMITED: Retry after delay` |\n| Malformed response | `HALT: PARSE_ERROR: [raw response snippet]` |\n\n## Usage from Skills\n\nSkills invoke this subroutine when they need external documentation:\n\n```markdown\n### Step N: Fetch Implementation Documentation\n\nIF container.type == \"gtm\":\n  Invoke subroutine: connectors/context7\n  - library: gtm\n  - topic: dataLayer\n\nStore fetched docs for inclusion in deliverable.\n```\n\n**Invocation pattern:**\n```markdown\nInvoke subroutine: connectors/context7\n- library: astro\n- topic: view-transitions\n```\n\n## Example: Fetching Astro View Transitions Docs\n\n**Input:**\n- library: `astro`\n- topic: `view-transitions`\n\n**Step 1 command:**\n```bash\ncurl -s \"https://context7.com/api/v2/libs/search?libraryName=astro&query=view-transitions\"\n```\n\n**Step 2 command (with library ID from step 1):**\n```bash\ncurl -s \"https://context7.com/api/v2/context?libraryId=abc123&query=view-transitions&type=txt\"\n```\n\n**Return:**\n```\nCONTEXT7_FETCH\n==============\nLibrary: astro\nTopic: view-transitions\nLibrary ID: abc123\n\n--- DOCUMENTATION ---\n[documentation content from context7]\n--- END DOCUMENTATION ---\n```\n\n## Optional: Caching\n\nSkills may optionally cache fetched docs to avoid repeated API calls:\n\n**Cache path:** `/.spec/connectors/cache/context7/${library}-${topic}.md`\n\n**Check cache before fetching:**\n```markdown\n1. Check if cache file exists\n2. Check if cache is < 24 hours old (frontmatter.fetched_at)\n3. If valid cache exists, use cached content\n4. Otherwise, fetch fresh and optionally write cache\n```\n\nCaching is optional and skill-dependent. The default is inline fetch without caching.\n\n## Notes\n\n- context7.com is a public API, no authentication required\n- Rate limits may apply; respect 429 responses\n- Documentation content varies by library; some may be sparse\n- Always verify fetched docs are relevant before including in deliverables\n"

      at <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:167:16)
(fail) contract doc has exactly one bash block and no halt marker [0.23ms]
105 | const found = md.indexOf(startMarker, pos);
106 | if (found === -1) { break; }
107 | count = count + 1;
108 | pos = found + startMarker.length;
109 | }
110 | expect(count).toBe(1);
                    ^
error: expect(received).toBe(expected)

Expected: 1
Received: 4

      at extractBashBlock (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:110:15)
      at runConnector (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:127:15)
      at async <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:180:17)
(fail) exact-version pins requested version [0.53ms]
105 | const found = md.indexOf(startMarker, pos);
106 | if (found === -1) { break; }
107 | count = count + 1;
108 | pos = found + startMarker.length;
109 | }
110 | expect(count).toBe(1);
                    ^
error: expect(received).toBe(expected)

Expected: 1
Received: 4

      at extractBashBlock (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:110:15)
      at runConnector (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:127:15)
      at async <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:196:17)
(fail) nearest-version falls back to highest below requested [0.17ms]
105 | const found = md.indexOf(startMarker, pos);
106 | if (found === -1) { break; }
107 | count = count + 1;
108 | pos = found + startMarker.length;
109 | }
110 | expect(count).toBe(1);
                    ^
error: expect(received).toBe(expected)

Expected: 1
Received: 4

      at extractBashBlock (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:110:15)
      at runConnector (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:127:15)
      at async <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:208:17)
(fail) primary-url extracts guide text without tags [0.97ms]
105 | const found = md.indexOf(startMarker, pos);
106 | if (found === -1) { break; }
107 | count = count + 1;
108 | pos = found + startMarker.length;
109 | }
110 | expect(count).toBe(1);
                    ^
error: expect(received).toBe(expected)

Expected: 1
Received: 4

      at extractBashBlock (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:110:15)
      at runConnector (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:127:15)
      at async <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:229:17)
(fail) unversioned-no-source fetches without version suffix [0.18ms]
105 | const found = md.indexOf(startMarker, pos);
106 | if (found === -1) { break; }
107 | count = count + 1;
108 | pos = found + startMarker.length;
109 | }
110 | expect(count).toBe(1);
                    ^
error: expect(received).toBe(expected)

Expected: 1
Received: 4

      at extractBashBlock (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:110:15)
      at runConnector (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:127:15)
      at async <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:242:17)
(fail) rate-limit retries once and returns evidence [0.11ms]
105 | const found = md.indexOf(startMarker, pos);
106 | if (found === -1) { break; }
107 | count = count + 1;
108 | pos = found + startMarker.length;
109 | }
110 | expect(count).toBe(1);
                    ^
error: expect(received).toBe(expected)

Expected: 1
Received: 4

      at extractBashBlock (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:110:15)
      at runConnector (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:127:15)
      at async <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:252:17)
(fail) network-failure warns and returns unavailable [0.08ms]
105 | const found = md.indexOf(startMarker, pos);
106 | if (found === -1) { break; }
107 | count = count + 1;
108 | pos = found + startMarker.length;
109 | }
110 | expect(count).toBe(1);
                    ^
error: expect(received).toBe(expected)

Expected: 1
Received: 4

      at extractBashBlock (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:110:15)
      at runConnector (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:127:15)
      at async <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:260:17)
(fail) error-body context error returns unavailable [0.08ms]
105 | const found = md.indexOf(startMarker, pos);
106 | if (found === -1) { break; }
107 | count = count + 1;
108 | pos = found + startMarker.length;
109 | }
110 | expect(count).toBe(1);
                    ^
error: expect(received).toBe(expected)

Expected: 1
Received: 4

      at extractBashBlock (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:110:15)
      at runConnector (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:127:15)
      at async <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:270:17)
(fail) error-body login html returns unavailable [0.07ms]
105 | const found = md.indexOf(startMarker, pos);
106 | if (found === -1) { break; }
107 | count = count + 1;
108 | pos = found + startMarker.length;
109 | }
110 | expect(count).toBe(1);
                    ^
error: expect(received).toBe(expected)

Expected: 1
Received: 4

      at extractBashBlock (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:110:15)
      at runConnector (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:127:15)
      at async <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract/.claude/hooks/tests/context7-connector.test.ts:279:23)
(fail) sends auth header only when key set [0.07ms]

 0 pass
 10 fail
 10 expect() calls
Ran 10 tests across 1 file. [10.00ms]

Green output follows:

bun test v1.4.2 (744846f84)

.claude/hooks/tests/context7-connector.test.ts:
(pass) contract doc has exactly one bash block and no halt marker [0.12ms]
(pass) exact-version pins requested version [38.40ms]
(pass) nearest-version falls back to highest below requested [46.83ms]
(pass) primary-url extracts guide text without tags [38.37ms]
(pass) unversioned-no-source fetches without version suffix [34.84ms]
(pass) rate-limit retries once and returns evidence [56.56ms]
(pass) network-failure warns and returns unavailable [1017.13ms]
(pass) error-body context error returns unavailable [34.86ms]
(pass) error-body login html returns unavailable [32.42ms]
(pass) sends auth header only when key set [36.09ms]

 10 pass
 0 fail
 125 expect() calls
Ran 10 tests across 1 file. [1344.00ms]

Manual rate-limit eyeball:
requests.log:
GET https://context7.com/api/v2/libs/search?libraryName=astro&query=routing | 
GET https://context7.com/api/v2/libs/search?libraryName=astro&query=routing | 
GET https://context7.com/api/v2/context?libraryId=%2Fwithastro%2Fastro%2Fastro_6.3.1&query=routing&type=txt | 
stderr:
WARN: retrying astro/routing after HTTP 429 (attempt 1/2)
stdout head:
{
  "source_id": "/withastro/astro/astro_6.3.1",
  "source_url": "https://context7.com/withastro/astro/astro_6.3.1",
  "requested_version": "latest",
  "evidence_version": "astro_6.3.1",
  "fetched_at": "2026-09-18T11:25:42Z",
  "excerpt": "Astro routing docs after retry: file-based routing recovered.\n"
}

