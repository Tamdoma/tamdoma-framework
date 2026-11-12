# Sub-brief 1: inventory script + schema (U1)

## 1. Goal

Implement plan decisions D1–D8: `build-redirect-inventory.ts` accepts repeatable `--url-list <label>=<path>`, `--origin` and `--prior-map`, emits the new inventory shape, and `existing-url-inventory.schema.json` describes it. Worktree: `/home/ivan/.akrogon/worktrees/framework/supplied-url-inventory-u1` (detached at the leaf head, test commit `3870391f9e` already present — the planned tests are written and must NOT be edited).

## 2. Numbered acceptance criteria

1. `--url-list wayback=<file>` + `--origin https://example.com` + `--output` (no `--target-url`) writes a schema-valid inventory: entries = file's distinct post-fold paths, each `found_in: ["wayback"]`; `sources` holds `{ kind: "list", label: "wayback", path: <file>, sha256, kept, collapsed, refused }`; no crawl is attempted.
2. `http://example.com/a`, `https://www.example.com/a`, `/a` in one list give one entry `/a` (scheme and www/apex twin fold). A list holding `https://other.com/b` or `not a url` fails the run naming every offending line on stderr and writes no file.
3. `/p?id=1`, `/p?id=2`, `/p` give one entry `/p`; `/a//b`, `/a/b` give `/a/b`. The stdout summary lists the folded originals `/p?id=1`, `/p?id=2`, `/a//b` grouped per list.
4. Missing sources, a list run without `--origin`, an `--origin` with a path/query, and an only-empty-list run each fail nonzero with the cause named and no file written.
5. `--target-url` (crawl or `--run-id`/`--crawl-root` bind) + `--url-list` + `--origin` yields the union; a shared path's `found_in` lists `["crawl","wayback"]`; crawl query-collision, off-origin and canonical-disagreement errors unchanged.
6. `--prior-map <approved-map>` adds `redirect`/`merged`/`external` sources as `found_in: ["prior-map"]`; `live-route`/`excluded`/`unresolved` are not added; a prior map with a different `origin` fails naming both origins.
7. Entry fields `original_url`, `normalized_path`, `status`, `final_status`, `final_canonical_url` and top-level `crawl_timestamp` are gone; `version` is `"1.1.0"`. The schema requires `version`, `origin`, `sources`, `entries` and validates the emitted file.

## 3. Read-first list

- `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` — the file to change.
- `.claude/skills/test-audit-technical-seo/schemas/existing-url-inventory.schema.json` — the schema to rewrite.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — the committed criterion tests (read-only; the `SuppliedInventoryFile` interface near the bottom is the target shape; test section "supplied-url inventory criterion tests").
- `.claude/skills/dev-build-redirects/scripts/redirect-contract.ts` — `normalizeRedirectPath`/`normalizePathname` slash-collapse rule to mirror (do not import; keep this script self-contained like today).
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Files owned (only these): `build-redirect-inventory.ts`, `existing-url-inventory.schema.json`.

- Arg parsing: the current `parseArgs` returns a `Map` (loses repeated keys). Replace with a sequential parser that accumulates `url-list` values in order; other flags keep pair semantics. Labels match `^[a-z0-9-]+$`, split at the first `=` (paths may contain `=`), unique per run; `crawl` and `prior-map` are reserved labels — reject.
- Source gating (D1): `--target-url` is the only crawl trigger. With `--target-url`: `--origin`, if given, must equal `new URL(target).origin`; `--run-id`/`--crawl-root`/`--profile` behave as today. Without `--target-url`: `--origin` is required; `--run-id`/`--crawl-root`/`--profile` are refused. `--origin` normalized via `new URL(x).origin`; refuse when it carries a path (other than `/`) or query, naming the given value. At least one of `--target-url`, `--url-list`; merged entries non-empty; `--prior-map` alone is not a source.
- List rows (D3): skip blank lines. Absolute `http(s)` URL → split host (lowercased compare incl. port) vs. path-as-written (no `new URL` re-encoding); host must equal the origin host or its www/apex twin (add/remove leading `www.` only). Root-relative `/…` lines take their text as written. Any other line = offender; collect ALL offenders across all lists, fail naming every line, write nothing. Kept rows: strip `?`/`#`; `#!` (fragment starting `!`) rows are refused and reported as client routes; collapse `/{2,}` in the pathname per `normalizeRedirectPath`'s rule; case/percent-encoding preserved. `kept` = lines kept, `collapsed` = kept lines minus distinct entries produced, `refused` = `#!` count.
- Prior map (D4): read + validate against `.claude/skills/dev-build-redirects/schemas/approved-redirect-map.schema.json` (ajv is already imported here); `origin` must equal run origin or fail naming both; add `source` of `redirect`/`merged`/`external` entries with label `prior-map`; count kept/refused.
- Merge (D5): `entries: [{ source, found_in: string[] }]` sorted by `source` (`localeCompare`, as today); `found_in` ordered `crawl` first, then lists in CLI order, then `prior-map`, deduplicated.
- Inventory shape (D6/D8): `{ version: "1.1.0", origin, sources: [{ kind, label, path, sha256?, run_id?, crawl_end?, kept, collapsed, refused }], entries }`. Crawl source: `kind:"crawl"`, `label:"crawl"`, `path` = bound run folder, `run_id`, `crawl_end` from the manifest; `kept` = crawl-kept rows, `collapsed` = today's `coalesced_rows`, `refused` = status+media-type+hashbang exclusions. File kinds get `sha256` (hex of file bytes).
- Schema (D8): required `version` (const `1.1.0`), `origin`, `sources`, `entries`; entry `{ source (existing `^/[^?#]*$` pattern), found_in: array of non-empty strings }`; source records per D6 (`kind` enum, `label`/`path` non-empty strings, `sha256` optional 64-hex, `run_id`/`crawl_end` optional strings, counts non-negative integers); `additionalProperties: false` consistent with today.
- Summary (D7): keep `raw_rows`, `excluded`, `coalesced_rows`, `emitted_entries`, `hashbang_urls` for the crawl; add `lists: [{ label, kept, collapsed: Record<entry, originals[]>, hashbang_rows: string[] }]` and a `prior_map` record. The test reads `summary.lists[].collapsed` as a JSON object/record of collapsed original lines.
- Exported API: `createRedirectInventory(options, dependencies)` gains `origin?: string`, `urlLists?: Array<{ label: string; path: string }>`, `priorMapPath?: string`; `targetUrl` becomes optional. `buildInventory`/`buildInventoryReport` signatures may extend to the new return shape; the fixture file imports them and casts — keep names.
- Crawl path unchanged: `projectInventory`, `coalesceRows` (both error throws stay), `assertKeptAddress`, binding checks stay as-is; only the emitted entry/summary fields change.

## 5. Do-not, reasons and exceptions

- Do NOT edit the fixture/test file or any file outside the two owned paths — the tests are locked; a red test you believe is wrong is a mismatch return, not an edit.
- Do NOT add dependencies or new files; reuse `ajv`, `addFormats`, `js-yaml`, `parseCsv`, `Bun`/node builtins already imported (`node:crypto` is allowed for sha256).
- Do NOT rename CLI flags, drop the crawl path, or weaken the existing errors.
- Do NOT touch `redirect-contract.ts`, `verify-redirect-continuity.ts`, SKILL.md, subroutine md, or extension files — other units own them.
- Mismatch return (with evidence) instead of scope/interface changes; exception: a revised brief from A.

Restated: edits confined to the two owned files, no test edits, no new deps/files, mismatches return with evidence unless A revises the brief.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree (needed for tsc/tests).
2. Rewrite `existing-url-inventory.schema.json` per D6/D8 (criteria 1,7).
3. In `build-redirect-inventory.ts`: replace `parseArgs`, add `origin`/`urlLists`/`priorMapPath` options + source gating (criteria 1,4), add list reading/folding (criteria 1,2,3), add prior-map ingestion (criterion 6), merge + new emit shape + sources records + summary extension (criteria 1,5,7).
4. Run `bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — the new "supplied-url" tests and updated crawl tests must pass; tests failing only on `verify-redirect-continuity.ts`/`redirect-contract.ts` types or old-schema validation of `inventoryForMap` output are owned by unit 2 — report which FAIL names persist (expected examples still failing after U1 alone: tests that call `verifyRedirectContinuity`/`buildProposedMap`/`renderRedirects`/`freezeRedirectMap`, e.g. `passing map classifies every 200`, `unclassified crawled 200 fails`, `coverage basis names the eligible prior URL set`, `dynamic Astro routes`, `mapping decisions are materialized once`, `list inventory runs the real propose freeze emit verify chain`; also `redirect inventory invokes the old-origin crawl...` asserts `report.inventory.sources[0].crawl_end` which U1 provides).
5. `bun run test:redirect-continuity:tsc` — report remaining errors; errors inside U2-owned files or fixture lines requiring U2 types (e.g. `verify-redirect-continuity.ts` Inventory interface mismatch with the new schema) are U2's; U1's own file must typecheck clean.

## 7. Commands

- `akrogon run-check --name u1-fixtures -- bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` (cite the `check u1-fixtures: <exit> <path>` line)
- `akrogon run-check --name u1-tsc -- bun run test:redirect-continuity:tsc`

## 8. Done-when, evidence and report

Criteria 1–7 observable at the CLI in your worktree; new tests pass; owned files typecheck; commit on detached HEAD with a conventional `feat(supplied-url-inventory):` message covering only the two owned files. Report below with the commit id and pasted check lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
