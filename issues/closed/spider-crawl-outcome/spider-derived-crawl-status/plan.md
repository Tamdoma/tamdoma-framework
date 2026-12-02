# Plan: spider-derived-crawl-status

Base: `origin/main` `01b06a57e2`; test-first commit `0359b5794f` on the leaf branch carries every planned test before product code.

## Decisions

- **D1** — `summarizeCrawl` derives crawl outcome in `integrations/seo-spider/shared.ts` from `raw/internal_all.csv` using `parseInternalAllCsv` (moved into this file, byte-identical parser body): `failed` when the file is missing, zero bytes, header only (zero data rows), has no `Status Code` column, or no data row's `Status Code` is an ASCII number of 100 or more (`/^\d+$/` on the trimmed field, `parseInt >= 100`); `complete` when at least one row reaches. `writeManifest` always writes `manifest.json` (`throw before writing` is rejected in the design: the run folder is evidence). `failure_reason` names which case hit: `internal_all.csv is missing` / `is zero bytes` / `has no data rows` / `has no Status Code column` / `no row reached a URL (all N rows lack an HTTP status)`. No broad catch: the zero-byte, header-only and no-column cases come out of the parser's result shape, the missing case out of an explicit existence check. `url_count` keeps its meaning (row count); the design's reached-count question resolves to no new field — the decision requires only `status` and `failure_reason`.
- **D2** — `CrawlManifest.status` widens to `'complete' | 'failed'` with `failure_reason` a non-blank string present on `failed` and absent on `complete` (undefined key, so complete manifests serialize without it). Design's open question about typed readers of `CrawlManifest`: none found — `.claude` scripts declare their own local `status: string` interfaces and halt on `status !== "complete"`, so they need no change; the `verify` typecheck is the guard.
- **D3** — `executeCrawlAndFetch` writes `latest.json` only when `provenance.crawl_list === null` **and** `manifest.status === 'complete'`; the existing `crawl_list` condition stays. The run directory always stays on disk.
- **D4** — `pull` and `resolve` return `ok: result.manifest.status === 'complete'`; the result's `crawl` object already names `manifestPath`, and on `failed` it also carries `failure_reason` copied from the manifest. No throw: `ok: false` is the contract the runner maps to exit 1.
- **D5** — `parseInternalAllCsv` moves verbatim from `integrations/pagespeed/shared.ts` to `integrations/seo-spider/shared.ts` with one structural change: a zero-byte/recordless input returns `{ header: [], rows: [] }` instead of throwing `internal_all.csv is empty`. Rationale: the moved parser serves the producer, where zero bytes is a derived-failure input, not a throw input (design B5/B6: never a broad catch, and the failure must be derived not thrown — a throw in `writeManifest` would lose the manifest). pagespeed keeps refusing an empty or column-less export either way through its own `missing required column` check, which fires on the empty header. The BOM strip and quoting behavior do not change. `countCsvRows` stays untouched for every file's row counts.
- **D6** — Criterion 5's exit-1 mapping already exists in `integrations/_runner.ts` (`result.ok === false` → `process.exitCode = 1`); no product change there. Proof runs the real CLI as a subprocess against a synthetic temp-repo integration returning `ok: false` / `ok: true`, which the design's "whichever the plan finds cheapest" clause allows as the exit-mapping half; the pull-result half is proven by criterion 1/2/4.
- **D7** — The failing export fixture `integrations/tests/fixtures/seo-spider/buffaloexterminators-failed-2026-11-30/internal_all.csv` is the recorded consumer export byte-verbatim (`-text` gitattributes, same mechanism as the existing `sd-controlled/.gitattributes`; CRLF and BOM survive). Expected statuses in tests derive from the fixture or are independently re-derived, never hand-copied from it. Hand-written negative inputs (zero-byte, header-only, no-column) derive from that fixture's own lines. Outside stage replay per standing design: Screaming Frog is replayed from this recording, no live or outside call (signpost 7a).
- **D8** — C2 of `whole-skill-crawl.md` stops on the C1 pull result's `ok: false`, reporting the result's `crawl.failure_reason` and manifest path, then keeps its existing artifact existence confirmation (latest.json, manifest.json, raw/) and the C3 handoff (`site.slug`, `crawl.runId`). It states no crawl rule of its own — no status-code or export-parsing language.
- **D9** — `integrations/seo-spider/README.md` line 103's `latest.json` sentence changes to say the last *complete* crawl pulled or reused (design B8).
- **D10** — No credentials needed: the design names no env var, signpost 7a forbids live calls, and `akrogon status` shows no `Missing:` lines. No paid or live run anywhere in the leaf; every proof is a local bun test over fixtures.

## Read-first paths

- `integrations/docs/README.md` + `integrations/docs/integration-contract.md` — bridge layer shape and command result contract
- `integrations/_runner.ts` — `import.meta.main` exit mapping, `runIntegrationCli` composition
- `integrations/seo-spider/shared.ts` — `writeManifest`, `summarizeCrawl`, `executeCrawlAndFetch`, `CrawlManifest`, `countCsvRows`
- `integrations/seo-spider/commands/pull.ts`, `commands/resolve.ts` — result shapes
- `integrations/pagespeed/shared.ts` — `parseInternalAllCsv` (move source), `listEligibleUrls`
- `integrations/tests/seo-spider.test.ts` — `fakeRunDownload`/`InternalAllMode` helpers, `expectFailedPull`, `seedDecoyLatest`
- `integrations/tests/fixtures/seo-spider/buffaloexterminators-failed-2026-11-30/README.md` — fixture provenance
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` — C1/C2/C3 wording
- `integrations/tests/seo-spider-subroutines.test.ts` — doc-contract test conventions
- `docs/reference-index.md` — repo grounding index; `learnings/LESSONS.md` read, no lesson touches this leaf's mechanism

## Needed interfaces

```ts
// integrations/seo-spider/shared.ts
export function parseInternalAllCsv(csv: string): { header: string[]; rows: string[][] }
export interface CrawlManifest {
  // ... unchanged fields
  status: 'complete' | 'failed';
  failure_reason?: string; // non-blank on failed, absent on complete
}
// integrations/seo-spider/commands/pull.ts and resolve.ts result.crawl gains:
//   failure_reason: string   — present only when ok is false, copied from the manifest
```

## Waves

**Wave 1: U1 + U2 in parallel** (disjoint owned paths, no shared test resource, no dependency). Config is `implement: subagents`, so two workers.

### U1 — derived crawl status and parser move

- Owns: `integrations/seo-spider/shared.ts`, `integrations/seo-spider/commands/pull.ts`, `integrations/seo-spider/commands/resolve.ts`, `integrations/pagespeed/shared.ts`
- Tests it makes green: all new cases in `integrations/tests/seo-spider.test.ts` and `integrations/tests/seo-spider-shared.test.ts`, plus the pagespeed parser-ownership/eligibility cases in `integrations/tests/pagespeed.test.ts` and the runner subprocess case in `integrations/tests/runner.test.ts`
- Steps: move `parseInternalAllCsv` per D5; implement `summarizeCrawl` derivation per D1 (explicit missing-file check before parsing; parser shape for the rest; numeric rule exactly one hundred or more); widen `CrawlManifest` per D2; gate `latest.json` per D3; derive `ok` and carry `failure_reason` in `pull.ts`/`resolve.ts` per D4; import the parser in `pagespeed/shared.ts` and delete the local copy
- Shared test resources: none live; all fixtures are files

### U2 — audit crawl doc and spider README

- Owns: `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`, `integrations/seo-spider/README.md`
- Tests it makes green: the C2 stop case in `integrations/tests/seo-spider-subroutines.test.ts`; the existing subroutine doc-contract cases must stay green (C2 keeps naming `manifest.json` before C3's `pagespeed collect`, keeps `--config technical-audit-v1`, keeps `extract-schema-values` wording)
- Steps: rewrite C2 per D8; fix the `latest.json` sentence per D9

Dependency note: U2's C2 wording names `crawl.failure_reason`, a field U1 ships. The wave pairing stands because U2's doc text is correct regardless of land order inside the wave — both commits land before review, and the C2 test is a wording test that does not run the product. A checks the pairing when the wave returns.

## Done-criterion proofs

All proofs are local `bun test` runs (the `test:integrations` runner, `bun test --isolate`), seconds-sized, rerun trigger: any change to the files a test exercises. The outside Screaming Frog stage is replayed from the committed recording (D7); its model-facing inputs do not exist — no model or paid stage is in the leaf, so no fresh paid call ever triggers. No restart boundaries needed: nothing is slow.

| # | Criterion | Test / command | Size | Red on base evidence |
|---|---|---|---|---|
| 1 | pull over the recorded failed export: `status: failed`, non-blank `failure_reason`, latest.json byte-identical, `ok: false` naming the manifest path; run folder stays | `seo-spider.test.ts` "pull over the recorded DNS-failed crawl export writes a failed manifest, keeps latest.json and reports ok false" — `akrogon run-check --name sc-seo-spider-red -- bun test --isolate integrations/tests/seo-spider.test.ts` | seconds | red: `Expected: false, Received: true` at `expectFailedPull` (ok hard-coded true) — check-sc-seo-spider-red-1796119399682-2698156.log |
| 2 | missing / zero-byte / header-only / no-Status-Code-column exports, plus `--list` and `--skip-crawl` over the failing export: each `failed`, non-blank reason, `ok: false`, latest.json unchanged | `seo-spider.test.ts` "pull over an export whose internal_all.csv is %s writes a failed manifest naming why" (test.each ×4), "pull --list over the failing export…", "pull --skip-crawl over the failing export…" — same command | seconds | red: same log, 6 failing cases, ok hard-coded true on base |
| 3 | export with at least one HTTP-status row: `complete`, `ok: true`, latest.json moves for non-list crawl | `seo-spider.test.ts` "pull over an export holding one row with an HTTP status writes a complete manifest, reports ok true and moves latest.json" + existing pull tests; `seo-spider-shared.test.ts` "…complete status without failure_reason when one export row carries an HTTP status" | seconds | green on base (`as on the base` — existing behavior locked); the deliberate-break proof is the criterion-1/2 red set exercising the same derivation boundary |
| 4 | `resolve` `ok: false` for the failing export, `ok: true` for a passing one | `seo-spider.test.ts` "resolve reports ok false over the failing export and ok true over a reached export" — same command | seconds | red: same log (first half fails on base: resolve hard-codes ok true) |
| 5 | CLI runner exits 1 for a pull returning `ok: false` | `runner.test.ts` "exits 1 when a command result is ok false and 0 when ok true" — real subprocess of `integrations/_runner.ts` — `akrogon run-check --name sc-runner-red -- bun test --isolate integrations/tests/runner.test.ts` | seconds | green on base (mapping already exists, D6; the criterion's leaf-visible result arrives when D4 lands). First draft was red for a test-input cause (missing `doctor` in the synthetic command list — check-sc-runner-red-1796119418081), fixed input green in check-sc-runner-red-1796119440290-2701085.log |
| 6 | pagespeed eligible-URL list unchanged for the recorded export input; exactly one internal_all parser in `integrations/` | `pagespeed.test.ts` "parseInternalAllCsv is defined exactly once in seo-spider/shared.ts and pagespeed imports it" + "listEligibleUrls for the pagespeed export keeps exactly the text/html status-200 rows" (expectation independently re-derived from the fixture) — `akrogon run-check --name sc-pagespeed-red -- bun test --isolate integrations/tests/pagespeed.test.ts` | seconds | ownership scan red on base: `Expected: ["seo-spider/shared.ts"], Received: ["pagespeed/shared.ts"]` — check-sc-pagespeed-red-1796119420131-2699787.log; eligibility case green on base, locking the pre-move list |
| C2 | brief "What" surface: C2 stops on `ok: false`, states no crawl rule of its own | `seo-spider-subroutines.test.ts` "the crawl phase C2 stops on the pull result ok false and states no crawl rule of its own" — `akrogon run-check --name sc-subroutines-red -- bun test --isolate integrations/tests/seo-spider-subroutines.test.ts` | seconds | red: `/ok:\s*false\|ok false/` absent from current C2 — check-sc-subroutines-red-1796119445320-2701400.log |

## Condition checks against the decisions

Each decision traced from where its value is made to its last use; each reachable violation gets a case shown red at planning:

| Decision | Condition | Case | Red evidence |
|---|---|---|---|
| D1 numeric rule (ASCII digits, ≥ 100) | a `99`, `0` or blank status must count as unreached; a `200` must count as reached | shared.test pair "no export row carries an HTTP status" (0/99/blank mix) and "one export row carries an HTTP status" (0/200 mix) | unreached case red: `Received: "complete"` in check-sc-shared-red-1796119411729-2699015.log |
| D1/D5 zero-byte, header-only, no-column, missing must not throw and must yield named distinct reasons | `writeManifest` always writes; reasons distinguishable | test.each ×4 in seo-spider.test.ts with per-case reason token (`missing` / `zero-byte` / `no rows` / `Status Code`) | red on base: 6 cases fail at ok-check before any throw — base never reaches derivation at all (hard-coded complete) |
| D3 latest.json must not move on failed | a decoy latest.json stays byte-identical | `seedDecoyLatest` + `expectFailedPull` byte comparison in every failing case | red on base bundled in the same failing cases (base moves latest.json — the byte-identical assertion would fail even past the ok assertion; shown together in the red log since the ok assertion fails first) |
| D3/D1 run folder stays as evidence on failed | run dir and raw export exist after a failed pull | `expectFailedPull` asserts `crawls/<runId>/raw` exists | same log |
| D4 pull/resolve must not throw on failed export | result object returned, `ok` false, manifest path real | `expectFailedPull` asserts manifest file exists at the result path | same log |
| D2 complete carries no failure_reason | serialization omits the key | "complete status without failure_reason" `toBeUndefined` | green on base trivially (no such key exists yet); proven for real on the head where derivation writes the field |
| D5 parser zero-byte shape | pagespeed's own missing-column refusal still fires | existing pagespeed boundary tests ("throws when internal_all.csv lacks the Content Type column") stay green | existing tests, green on base, must stay green |
| D7 fixture never patched | byte-verbatim at commit time | index cmp against the consumer source — verified INDEX-BYTE-VERBATIM during planning; `-text` attr in the same commit | n/a — commit-time fact |

No condition gets a "cannot break" pass; each is exercised inside the same pull/writeManifest invocation where the decision's state lives.

## Existing tests expected to flip and how the design covers them

- Existing pull/skip-crawl/resolve tests stage `internal_all.csv` fixture rows that all carry status 200 (`integrations/tests/fixtures/seo-spider/internal_all.csv`: three 200 rows), so they stay green unchanged — the B9 correction's "stub exports gain a reachable row" is already satisfied by that fixture; no expectation is loosened. Verified: 42 of 50 tests pass on base including every pre-existing case; only the 8 new failing-shape cases are red.
- `verify-redirect-continuity-fixtures.ts` `minimalCsvFor` first row is status 200 — stays green.
- `project` tests write a hand-shaped manifest with `status: 'complete'` — valid under the widened type.
- The `modernmedicalfl-2026-10-18` fixture's export has HTTP statuses — its `--run-id` replay path stays green.

## Docs affected (one line each)

- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` — C2 rewrite: stop on `ok: false` with the result's failure reason; no crawl rule of its own (U2)
- `integrations/seo-spider/README.md` — line 103 `latest.json` sentence: last *complete* crawl pulled or reused (U2)
- `.claude/skills/test-audit-technical-seo/SKILL.md` — not affected: its "Pretending crawl success" row describes C2's prohibition, which the rewrite reinforces, not contradicts
- `integrations/seo-spider/docs/vps-setup.md`, `docs/test-guide.md` — not affected: they describe setup and inspection steps unchanged by the status derivation
- No agent-facing schema or contract doc change: `integrations/docs/integration-contract.md` already allows `ok: false` command results

## Conflicts, limitations, open points

- No brief/design conflict found.
- Known limitation preserved: nothing detects a crawl that reaches URLs but breaks mid-export; the rule is exactly the charted one (reached = at least one row with an HTTP status).
- `error_count` is unchanged and orthogonal: 4xx/5xx rows still count as reached.
- The doctor step is excluded by the design (needs N1, off route); DNS breakage is reported at outcome time, not predicted.

## Implementation notes

(none yet)
