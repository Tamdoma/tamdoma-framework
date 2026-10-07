# Brief 1 — U1: context7 contract rewrite + connector tests

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-source-identity-u1

## 1. Goal

Turn `_shared/subroutines/connectors/context7.md` from an auto-selecting lookup script into an agent-driven two-call contract: the script performs raw HTTP only, the calling agent judges candidates and versions. Plan decisions D1, D7. Brief done-criteria served: 6 (removed rules), and the transport half of 7/8 (the leaf's proof unit covers the live run separately).

## 2. Numbered acceptance criteria

1. `context7.md` contains no first-result pick, no nearest-lower fallback, no primary-URL path, and no first-20-lines sign-in heuristic. `CONTEXT7_API_KEY` and the Bearer branch are gone; Context7 calls are anonymous and unconditional.
2. Exactly one `bash` block remains (existing test asserts this). It has two modes selected by `MODE`:
   - `MODE=search`: GET `https://context7.com/api/v2/libs/search` with `--data-urlencode libraryName=` + `query=` (requires `LIBRARY`, `QUERY`). On 2xx + parseable `.results` JSON, emits one compact JSON object per result on stdout: `{"id","title","description","versions","trustScore","state"}` (fields missing upstream serialize as null). Emits `DOCS_UNAVAILABLE:<library>/<query>` + `WARN:` on stderr for: missing inputs, transport failure, non-2xx, unparseable JSON, or empty `results` (cause `no acceptable candidate listed` style message is the caller's job — script just reports `no library found`).
   - `MODE=fetch`: GET `/api/v2/context` with `libraryId=<LIBRARY_ID>`, `query=<QUERY>`, `type=txt` (requires `LIBRARY_ID`, `QUERY`, `REQUESTED_VERSION`; optional `SUBJECT`, `REASON`). On 2xx + non-error-object + nonempty body, emits one JSON evidence block:
     ```json
     {"subject":"<SUBJECT or empty>","source_identity":"<LIBRARY_ID>","final_url":"https://context7.com<LIBRARY_ID>","requested_version":"<REQUESTED_VERSION verbatim>","served_version":"<label>","fetched_at":"<UTC ISO8601>","reason":"<REASON or empty>","proof":"<yes|no>","excerpt":"<body>"}
     ```
     `served_version` = the version suffix of LIBRARY_ID when it is `id/entry` form (the entry string verbatim, e.g. `astro_6.3.1`), else `unversioned`. `proof` = `yes` iff `served_version` equals `REQUESTED_VERSION` verbatim, else `no`. (Callers also accept web-fetch evidence; an honest `proof: no` row stays evidence.)
   - `DOCS_UNAVAILABLE:<library-or-LIBRARY_ID>/<query>` + `WARN:` cause on stderr for fetch failures; exit 0 always.
3. Retry/auth section reduced to retry: one retry on curl transport failure (not exit 22 for ≥400) or HTTP 429, honoring `Retry-After` capped at 5s (default 1), `WARN: retrying …` on stderr. Same behavior both modes. Exit 0 always; warnings on stderr only.
4. The doc's prose is rewritten for the agent-driven flow: subject identity (package name + exact installed/planned version, or publisher+product+API revision for GTM/GA4/Clarity) is the agent's job; the agent picks among candidates, records a one-line identity + topic reason, logs rejected candidates to lookup diagnostics as `{ subject, candidate, reason_rejected }`, runs a normal web search (WebSearch/WebFetch) when the requested version is not established or no candidate is acceptable (replacing the deleted primary-URL path), and returns `DOCS_UNAVAILABLE` with a cause when nothing acceptable is found. Evidence row contract named verbatim: `{ subject, source_identity, final_url, requested_version, served_version, fetched_at, reason, proof }`. "Evidence row" and "lookup diagnostics" contracts are defined in this file so callers reference them.
5. `context7-connector.test.ts` + fixtures rewritten for the two-mode contract; `bun test --isolate ./.claude/hooks/tests/context7-connector.test.ts` green.

## 3. Read-first

- `.claude/skills/_shared/subroutines/connectors/context7.md` (the file being rewritten)
- `.claude/hooks/tests/context7-connector.test.ts` (curl stub + extractBashBlock harness — reuse them unchanged)
- `.claude/hooks/tests/fixtures/context7-connector/` (fixture shape: `requests.json` list of `{match,status,bodyFile,headers,netfail?}`, bodies beside it; stub consumes entries in file order, `match` is a substring check)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns (no other worker touches these):

- `.claude/skills/_shared/subroutines/connectors/context7.md` — full rewrite of prose + bash block.
- `.claude/hooks/tests/context7-connector.test.ts` — rewrite tests for the two-mode contract.
- `.claude/hooks/tests/fixtures/context7-connector/**` — rework scenarios:
  - Keep/reuse bodies `search.json`, `context.txt` where useful; rewrite each `requests.json` for the new call set (a fetch-mode run is ONE `/api/v2/context` request; a search-mode run is ONE `/api/v2/libs/search` request — no search+context pairs anymore).
  - Delete obsolete fixtures: `primary-url/` (guide.html, login heuristic path gone), `error-body/login.html`, `rate-limit/rate.json` if unused by new scenario.
  - New/changed scenarios must cover: search emits candidate lines including a `versions` array; fetch pinned emits evidence with `served_version` = entry label and `proof: yes` when identical to REQUESTED_VERSION; fetch pinned with REQUESTED_VERSION differing emits `proof: no` with the served label unchanged (label honesty — do NOT relabel); unversioned fetch emits `served_version: unversioned`; search with empty `results` → DOCS_UNAVAILABLE; rate-limit retry then success; transport failure; context error-object body; non-2xx.

Tests to write (extend the existing file, keep the stub + runConnector harness):

- `search emits one JSON line per candidate with versions` — MODE=search on a 2-result search.json (one with `["astro_6.3.1","astro_5.9.0"]`, one `[]`); assert two JSON lines, first carries `id` and `versions` array, no selection applied.
- `fetch emits evidence with served label and proof yes` — MODE=fetch LIBRARY_ID=`/withastro/astro/astro_6.3.1`, REQUESTED_VERSION=`astro_6.3.1` → `proof:"yes"`, `served_version:"astro_6.3.1"`, `final_url` set, `fetched_at` ISO.
- `fetch keeps served label when it differs from requested` — same id, REQUESTED_VERSION=`5.0.0` → `served_version:"astro_6.3.1"`, `proof:"no"`, `requested_version:"5.0.0"`.
- `fetch unversioned id emits unversioned label` — LIBRARY_ID=`/withastro/docs`, REQUESTED_VERSION=`latest` → `served_version:"unversioned"`, `proof:"no"` unless the contract says otherwise (it does not — `latest` ≠ `unversioned` verbatim).
- `empty results is DOCS_UNAVAILABLE` — search.json with `{"results":[]}`.
- `rate-limit retries once and returns evidence` — keep existing scenario shape.
- `network-failure warns and returns unavailable` — keep.
- `context error body returns unavailable` — keep `error.json` body.
- `non-2xx context returns unavailable`.
- Keep the "exactly one bash block, no HALT" test.
- Delete: nearest-version pick test, primary-url extraction test, login-heuristic tests, Bearer/auth test.

## 5. Do-not

- Do NOT reintroduce candidate selection, version picking, or nearest-lower logic anywhere — the deleted machinery caused wrong-library/wrong-version matches (issue #150). Exception: none; if you believe one belongs, return a mismatch with evidence.
- Do NOT keep any `SOURCE_URL`/primary-URL/curl-HTML path — agent WebFetch replaces it. Deleting fixture HTML is expected.
- Do NOT keep `CONTEXT7_API_KEY` — Context7 is anonymous by locked design (O3a). Exception: none.
- Do NOT edit files outside the ownership list — caller docs are U2's. A doc/interface conflict → return a mismatch naming the requirement and smallest correction.
- Do NOT write excerpts into any log/deliverable language; `excerpt` exists only in the fetch JSON output consumed in-context.
- Do NOT run anything beyond the Commands section.

## 6. Ordered steps

1. Read context7.md and the test file fully. (~15 turns)
2. Rewrite context7.md: frontmatter description (remove "primary-URL fallback", add identity-driven search/fetch), Purpose, Inputs table (MODE, LIBRARY, QUERY, LIBRARY_ID, REQUESTED_VERSION, SUBJECT, REASON), Output (search candidate lines / fetch evidence block / DOCS_UNAVAILABLE+WARN), the removed-machinery gone, new prose sections: "Identity judgment" (agent), "Evidence row", "Lookup diagnostics", "Web-search step", "Retry". One bash block implementing search+fetch with shared fetch_with_retry helper.
3. Rework fixtures then rewrite the test file against the new scenarios (criteria 2/3/5).
4. Run the Commands tests until green.
5. Fill the report lines below and commit with message `docs-identity: agent-driven context7 contract + rewritten connector tests`.

Advisory size: ~3 files + fixture edits, under 60 turns.

## 7. Commands

```bash
bun test --isolate ./.claude/hooks/tests/context7-connector.test.ts
AKROGON_BASE=09f8b8047 bun run hooks:parity && bun run contracts:verify
```

(Run `bun install --frozen-lockfile` first if node_modules is missing.)

## 8. Done-when, evidence and report

Both commands pass with output pasted. Each deleted rule shown absent (grep evidence). Commit returned with its SHA.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
