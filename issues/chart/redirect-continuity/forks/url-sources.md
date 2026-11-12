# URL sources (#598)

## Question

This round settles how the list of old URLs is built when the old site is gone, because every later step (mapping, redirects, checks) works only on that list.

### 1 · What file can the inventory step take besides a crawl?

Today the inventory step only crawls the old site (`test-audit-technical-seo/scripts/build-redirect-inventory.ts` `createRedirectInventory`), so a site that is already offline gets no redirects. A Wayback export, a Search Console export or a backlink export could fill the gap.

Research: better-than-training · repo code read 2026-11-12 and a real supplied list on this machine (Buffalo `old-urls-v2-wayback.tsv`, 267 paths, columns `path first_capture last_capture`) · every export is a table with a URL column · decided that one simple input covers all exports.

- **1a (recommended)** A plain text file, one URL or path per line, passed as `--url-list <label>=<path>` and repeatable; the agent cuts any export down to lines. Fewest parts; the label and file hash keep it traceable.
- **1b** One structured supplied-source document (JSON or YAML) with source kind, dates and rows. More fields to author for the same rows.
- **1c** A parser per export kind, or the script calling the Wayback API itself. A parser per tool, and formats change.

Pitfalls avoided: archive noise (spam, 404 captures, assets) is cut by the agent when reducing the export and by `excluded` rows with reasons, not by a word list.

### 2 · What replaces "the old site must be reachable"?

The rule exists because the only source was a crawl. With lists, a crawl of a domain that now serves a different site would list the wrong pages.

Research: better-than-training · `prep/redirect-inventory.md` read 2026-11-12 · the refusal is tied to the crawl, a bound saved run already works offline (B) · kept the refusal for the crawl only.

- **2a (recommended)** The run names its sources: a crawl, one or more lists, or both, at least one, and the result must not be empty. A crawl runs only when asked and still fails on an unreachable origin. A list is never a fallback for a failed crawl.
- **2b** Crawl first, lists only when the crawl fails. Hides a broken crawl behind a list.

Pitfalls avoided: an empty or robots-blocked archive gives an empty list, which the non-empty rule refuses.

### 3 · How are list rows cleaned?

Old URLs come as `http://`, `https://`, `www.` forms, with query strings, and sometimes from other hosts.

Research: better-than-training · charting probe P1 (local `wrangler dev`, below) · `/q?x=1` answered 301 to `/new?x=1`: the platform matches the path and carries the query · decided query variants can be one row.

- **3a (recommended)** Fold `http`/`https` and the www/apex twin into the one origin; any other host stops the run and names the rows; query variants collapse to the path and the summary lists each collapsed original; case and encoding stay as given; entries list their source labels and drop the unread crawl fields.
- **3b** Keep the query-collision error for lists until the agent decides per path. Blocks almost every archive list.

Pitfalls avoided: a page identified only by query (`/?p=123`) is visible in the listed originals for the agent to map.

### 4 · How does a later run keep earlier redirects?

`emit-map.ts` rewrites `_redirects` from the current inventory only, so a second run of the extension drops every earlier redirect (D).

Research: better-than-training · `emit-map.ts` `emitRedirects`, `verify-redirect-continuity.ts` `validateMapInventoryParity` read 2026-11-12 · the inventory is the one entry point · decided the prior map enters there.

- **4a (recommended)** When an approved map already exists at the project's path, its rule-emitting sources enter the inventory as source `prior-map`; the persisting decisions file carries their targets and reasons.
- **4b** A keep-until date. Nothing would read it.

Reply `1a 2a 3a 4a`, or a numbered free-text answer.

Challenge check: B would keep the query collision until an explicit agent decision (P1 shows the query is carried, so collapse loses no traffic). C would also seed default decisions from the prior map and widen verify parity. B asks N4 to cover the changed reachability rule; A judges no existing refusal is removed for any existing input.

### Carries

- Signposts 2a (smallest version, name deferrals), 3a, 4a, 5a, 6a.
- link-final-url lock (INTAKE.md Agent findings).

## Findings

Merged notes slots/map-merged.md (F1); rebuttals slots/rebuttal-{B,C,D}.md.

- Plain lines (A,C,D; B withdrew the document, R2, keeping label, artifact path and capture scope in provenance).
- Validity rule: request names crawl, list or both (B,C,D).
- Off-origin rows: stop and name (B,C,D after rebuttal); fold only the www/apex twin, no alias input (D).
- Query collapse with listed originals (A,C,D); B dissents (R3).
- Prior map as source (D); C would seed decisions and widen parity (rebuttal C).
- Real list observed by A, 2026-11-12: `head` of Buffalo `old-urls-v2-wayback.tsv`: header `path first_capture last_capture` (tab-separated), 268 lines, no query strings. Limits: one consumer's export shape.
- Wayback CDX free reads: A 2026-11-12T18:19Z `curl "https://web.archive.org/cdx/search/cdx?url=www.iana.org/domains/root/&matchType=prefix&output=json&fl=original,statuscode,mimetype,timestamp&collapse=urlkey&limit=5"`, HTTP 200 in 10.7 s, header row plus string arrays, encoded junk and 404 rows present; a wildcard over example.com timed out (504 at 60 s). B 2026-11-12T18:19:39Z the same shape for `example.com/`. Limits: shape only; the leaf does not call the API.
- Base runs, A, 2026-11-12T18:4xZ, repo ee56902b25, bun 1.4.4, offline: `bun run test:redirect-continuity` (tsc over the six redirect scripts plus `verify-redirect-continuity-fixtures.ts`): 40 passed, 0 failed; `bun test ./.claude/hooks/tests/pretool-skill.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts` (both reference `prep/redirect-inventory` and its `target_url` input): 339 pass, 0 fail. Cleanup: none. Limits: the EmDash `redirect-split.ts` tests and go-live tests not run here.
- Prior-map input, A, 2026-11-12: a real frozen map (All American `seo/aacckc-com/approved-redirect-map.json`) read with `readSchemaValidated` against `dev-build-redirects/schemas/approved-redirect-map.schema.json` at ee56902b25: valid; origin `https://aacckc.com`; 33 redirect, 7 merged, 4 live-route, 12 excluded. Identity: local read, no copy made. Limits: one consumer's map.

## Taken

A's pick, 2026-11-12, under full autopilot (operator words in INTAKE.md). A's answer, not operator words.

- 1: 1a. Plain text lines via repeatable `--url-list <label>=<path>`; each source in the inventory records its label, file path, sha256 and kept, collapsed and refused counts. Decided by 3a (fewest parts) and 2a (smallest version). Rejected 1b: duplicates provenance the inventory records itself. Rejected 1c: a parser per tool.
- 2: 2a. Sources named per run, at least one, non-empty result; the crawl path and its unreachable-origin failure are unchanged; `--origin` names the old origin when no crawl runs. Decided by 7a (no silent fallback). Rejected 2b.
- 3: 3a. Decided by P1 and 3a. Rejected 3b: blocks archive lists for a case the platform handles. The crawl path keeps its own query-collision error (unchanged behavior). Standing dissent: B R3.
- 4: 4a. Decided by 3a (one entry point, no new part). Rejected 4b: a field nothing reads. Standing dissent: C would also seed decisions from the prior map.
- Binding avoidance mechanisms: the non-empty rule; off-origin rows stop the run naming them; collapsed originals listed in the summary.
- Deferred, named: script-side Wayback or Search Console fetching; per-export parsers; alias hosts other than the www/apex twin.
