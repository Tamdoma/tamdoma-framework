# Plan: pagespeed-rank-preflight

Direct synthesis (`debate: no`). Design locked; design wins over brief on any conflict. No conflicts found.

## Decisions

- D1. `rank-pagespeed.ts` exports `rankPagespeed(runDir: string): void` holding today's full body: `parsePagespeedFile` read, banding, `{...file, rules}` projection, atomic `.tmp`-then-rename write of `pagespeed-ranked.json`. `main()` keeps only argv parsing plus usage error, calls `rankPagespeed`, and runs only under `if (import.meta.main)`. Answers design's open question: the function writes the file itself — one ranking definition, no shared mutable input, no duplicated tmp/rename.
- D2. `check-ingest-input-completeness.ts` ranks at every tier: after `export_tier` validation and before the `tier !== "full"` early return, `existsSync(join(dirname(manifestPath), "pagespeed.json"))` gates one `rankPagespeed(dirname(manifestPath))` call. Any throw is routed through `failUsage(\`pagespeed.json: ${message}\`)` — exit 2 naming the file. Output contract unchanged for valid inputs (`{"complete":true}` / `incomplete`).
- D3. `whole-skill-crawl.md` C3: delete the "Then rank the collected metrics…" sentence only. Collect command, slot-count report and `quota_exhausted` sentence stay. `spider-findings-ingest.md` and `spider-findings-triage.md` keep their `rank-pagespeed.ts` mentions — they name the file's writer and band source, which remain true.
- D4. The false doc-contract test `'the audit crawl ranks pagespeed right after the collect step'` (`integrations/tests/seo-spider-subroutines.test.ts:217`) is rewritten to assert the crawl doc contains no `rank-pagespeed.ts` while keeping the collect assertion — reason: D3 removes the step it requires.
- D5. New preflight tests reuse `integrations/tests/fixtures/pagespeed/recorded-run/pagespeed.json` (real measured file, 27 measured mobile lab slots, field all `no_data`, `origin_field` one origin) copied beside the copied `modernmedicalfl-g2b-full` bundle; the malformed case writes `"not json"`. No new fixture files.
- D6. Recorded-model-output wording in `kit/fixtures/recordings/*/01-ingest/output/remediation-plan.md` telling an operator to run `rank-pagespeed.ts` is not hand-edited (design open question).
- D7. Serial-solo: every wave would hold exactly one unit (shared test file plus a strict preflight→doc ordering makes a split artificial for a ~30-line diff); A implements the plan itself per implement-issue's rule.

## Read-first

- `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts` — ranking body being exported.
- `.claude/skills/test-audit-technical-seo/scripts/check-ingest-input-completeness.ts` — insertion point: between tier validation and the `tier !== "full"` return.
- `integrations/pagespeed/shared.ts` — `parsePagespeedFile`, `STRATEGIES`, `FORM_FACTORS`, slot types; already imported by rank-pagespeed.
- `.claude/skills/test-audit-technical-seo/test/seo-findings-ingest.test.ts` — `runScript`/`copyBundle` helpers and G2B fixture path to reuse.
- `.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` — CLI contract that must stay green.
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` — C3 line 62.
- `integrations/tests/seo-spider-subroutines.test.ts` — test at :217 rewritten per D4; triage rows at :241-253 stay (still describe `rank-pagespeed.ts` under `cwv-thresholds.yaml`).
- `integrations/tests/fixtures/pagespeed/recorded-run/pagespeed.json` — measured fixture.
- `.claude/skills/test-audit-technical-seo/data/cwv-thresholds.yaml` — band limits the tests re-derive.

## Interfaces

- `rankPagespeed(runDir: string): void` — reads `<runDir>/pagespeed.json` via `parsePagespeedFile`, writes `<runDir>/pagespeed-ranked.json` atomically; throws `Error("Invalid pagespeed file: …")` or fs errors.
- `main(): void` in `rank-pagespeed.ts` — `Usage: bun rank-pagespeed.ts <run folder>` on missing arg; invoked only via `if (import.meta.main)`.
- Preflight error form for a bad `pagespeed.json`: `check-ingest-input-completeness: pagespeed.json: <message>` on stderr, exit 2.

## File/criterion checklist

Single serial unit (D7). Owned paths:

1. `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts` — D1 refactor.
2. `.claude/skills/test-audit-technical-seo/scripts/check-ingest-input-completeness.ts` — D2 rank call.
3. `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` — D3 line removal.
4. `.claude/skills/test-audit-technical-seo/test/seo-findings-ingest.test.ts` — new cases T1–T4 plus strengthened T3.
5. `integrations/tests/seo-spider-subroutines.test.ts` — D4 rewrite.

Docs affected: `whole-skill-crawl.md` only (D3). Ingest/triage docs unchanged — verified they name the writer, not the caller.

## Tests (written and committed before product code)

All in `.claude/skills/test-audit-technical-seo/test/seo-findings-ingest.test.ts` inside `describe("check-ingest-input-completeness")`, reusing `runScript`/`copyBundle`, except T6.

- T1 (criterion 1): `check-ingest-input-completeness writes pagespeed-ranked.json at all tiers` — for each of `core`, `extended`, `full`: copy G2B, set `export_tier` in the manifest, copy `recorded-run/pagespeed.json` to the bundle root, run preflight. Assert `status 0`, `stdout === '{"complete":true}\n'` (identical to no-pagespeed runs at that tier), `pagespeed-ranked.json` exists, `rules.checked` set, `urls[0].lab.mobile.metrics["largest-contentful-paint"].band` is one of the three bands with `source === "lab"`, every `measured` slot carrying `largest-contentful-paint`/`cumulative-layout-shift`/`largest_contentful_paint`/`interaction_to_next_paint`/`cumulative_layout_shift` has `band`+`source`, and every non-`measured` slot's `status` matches the input file with no `band`.
- T2 (criterion 2): `check-ingest-input-completeness replaces a stale pagespeed-ranked.json` — copy G2B (full), copy pagespeed.json, seed `pagespeed-ranked.json` with `{"stale": true, "urls": []}`, run preflight, assert status 0 and the file now parses with `urls` of 27 entries and lab banding present.
- T3 (criterion 3): strengthen existing `absent pagespeed-ranked.json never appears in the incomplete set` — additionally assert `pagespeed-ranked.json` still absent after the run (and `pagespeed.json` absent before it). Green at base; regression guard.
- T4 (criterion 4): `check-ingest-input-completeness exits 2 naming pagespeed.json when it is malformed` — copy G2B, write `pagespeed.json` as `not json`, run preflight, assert status 2, stderr contains `pagespeed.json`, and `pagespeed-ranked.json` absent.
- T5 (criterion 5): existing `test/rank-pagespeed.test.ts` proves the CLI still writes the same ranked file; the exported-import path is exercised implicitly because T1–T4 subprocesses import `rank-pagespeed.ts` — without the `import.meta.main` guard `main()` would exit 2 on the preflight's argv (its proof). No new file.
- T6 (criterion 6): rewrite `seo-spider-subroutines.test.ts` test into `'the audit crawl no longer directs a separate pagespeed rank step'` — assert `crawlDoc.indexOf('rank-pagespeed.ts') === -1` and the collect command still present (reason: D3 removed the step it required).

## Proof map (criterion → observation)

| # | Observation / boundary | Failure caught | Command | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | `pagespeed-ranked.json` exists with banded measured slots and identical stdout/exit at each tier | ranking absent or tier-gated; band/source lost; stdout drift | `bun test ./.claude/skills/test-audit-technical-seo/test/seo-findings-ingest.test.ts -t "writes pagespeed-ranked.json at all tiers"` | seconds | any edit to the two scripts |
| 2 | Stale ranked file replaced by current rank output | ranked file trusted when present | same file, `-t "replaces a stale pagespeed-ranked"` | seconds | same |
| 3 | No `pagespeed.json` → no ranked file, status 0 | regression creating the file | same file, `-t "absent pagespeed"` | seconds | same |
| 4 | Malformed `pagespeed.json` → exit 2, stderr names file, no ranked file | silent gap or uncaught stack | same file, `-t "malformed"` | seconds | same |
| 5 | CLI still writes ranked file | export refactor broke `main()` | `bun test ./.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` | seconds | edit to rank-pagespeed.ts |
| 6 | Crawl doc omits the rank command | C3 still teaches the skippable step | `bun test ./integrations/tests/seo-spider-subroutines.test.ts -t "pagespeed"` | seconds | edit to whole-skill-crawl.md |

Cheap check `bun run framework:verify:cheap` runs in implement.

## Observed reds (base 3bd424ed, before product code)

- T1 red — `check c1-tiers: 1`: `pagespeed-ranked.json` never written (Expected: true, Received: false at all tiers).
- T2 red — `check c2-stale: 1`: stale file untouched (`ranked.stale` still true).
- T4 red — `check c4-malformed: 1`: status 0 instead of 2; malformed input silently ignored.
- T6 red — `check c6-crawl-doc: 1`: `crawlDoc.indexOf('rank-pagespeed.ts')` is 2203, not -1.
- T3 green at base — `check c3-absent: 0` (absence assertion; regression guard, no missing behavior).
- T5 green at base — `check c5-cli: 0`, 19 tests; must stay green after D1.

Log paths under `issues/open/pagespeed-rank-preflight/pagespeed-rank-preflight/implementation/`.

## Notes

- `parsePagespeedFile` validation failures and fs read errors are legitimate exit-2 cases under the same wrapper (D5 of the design); the test asserts only status 2 + filename + no ranked file.
- No credential, grant or env requirement: no paid stage, no `.env` read. `akrogon status` `Missing:` list checked — none required (`env: []`).
- Excluded (design): Lighthouse build gate, brand raster webp.
