# Implementation report: export-ingest

Serial-solo run (plan D9) on worktree `/home/ivan/.akrogon/worktrees/framework/export-ingest`, base `5c32d6c4b`, head `767cafab0` after check.fix repairs.

## check.fix round (B findings F1-F3)

B repaired F1 (per-selector resolution of the five `security_missing_*_header` files — `b5e4cb869`/`65785caf6`) and F2's product side (completeness stop restricted to `export_tier: full`; core/extended bypass — `919fa3b93`/`0e95d4bcf`). A's check.fix closed the two handed items:

- F2 leftover: the core-tier completeness fixture is partial again (`0e2b5c8d2`) — `response_codes_client_error_(4xx).csv` absent, so the case guards partial ingest rather than a complete core bundle. Green on B's repaired head.
- F3: three real `claude -p` recordings prove the agent-level outcomes, not just CLI exits:
  - `recordings/modernmedicalfl-g2b-full-missing-images/` (`0a360259d`, 58s): preflight exit 1 naming `images_all.csv`; no `findings.json`, no `remediation-plan.md`, no triage.
  - `recordings/modernmedicalfl-g2b-full-missing-dimensions/` (`1118491fb`, 59s): preflight exit 1 naming `Dimensions`; same stop shape.
  - `recordings/modernmedicalfl-core-partial/` (`767cafab0`, 343s): core-tier bundle (three core exports only) ingests end-to-end — 11 findings, 7 `data_not_available` covering all five conditional handlers (`structured-data`, `content`, `pagination`, `hreflang`, `javascript`) plus `pagespeed`/`schema-values`, and a remediation plan.
  - Driver gained `--expect-stop` (`b2eb56ad6`): asserts the pack's absence instead of failing on it, writes `meta.json.expect_stop: true`.
- New replay suite `test/stop-recordings.test.ts` (committed red-first in `0e2b5c8d2`, red log `check-A f3 stop replay red2`, green log `check-A f3 stop replay green`).

Evidence: `check A check.fix full leaf suite: 0` (108 pass/0 fail across the three leaf test files); `akrogon verify` → `verify leaf 767cafab042a5882b122c3cedc3ab352ebc48b98: green` (`check-cheap-1792326757669-3300921.log`).

## Initial implementation

## Commits (base → head)

- `20d9ceedc` test(export-ingest): red-first criterion tests + G2b fixture (committed before product code)
- `0e1203827` feat(export-ingest): nine selectors, registry declarations, ingest preflight, driver args
- `694796352` feat(export-ingest): recorded G2b full-tier ingest session
- `d0a6382c4` test(subroutines): Run Artifacts header pin gains Export Selector column

## What changed

- `integrations/seo-spider/shared.ts` — nine 24.3-verified selectors appended to `EXPORT_TIER_FLAGS.full.exportTabs`.
- `spider-findings-ingest.md` — `Export Selector` column on all three registry tables plus Run Artifacts; corrected handler columns to real 24.3 headers (`images-all` requires `Dimensions` and drops `Alt Text`/alt conclusions; `content` gains `No. Near Duplicates` etc. with unavailable-measurement note; `pagination` reads quoted `rel` columns; `javascript` reads HTML/Rendered pairs); new `security-missing-header` row covering five `security_missing_*_header` filters; Process step 2 runs the completeness preflight, exit 1 stops ingest without a pack or triage; Conditional rules exempt header-only files.
- `scripts/lib/ingest-registry.ts` (new) — `parseIngestRegistry` + `patternMatches` + `normalizeExportName`; single source both the preflight and tests read.
- `scripts/check-ingest-input-completeness.ts` (new) — `--manifest-path`, exit 0 `{complete:true}` / exit 1 `{incomplete:[{handler,missing_files,missing_columns}]}` / exit 2 usage; checks only selectors at or below `manifest.export_tier`.
- `scripts/capture-page-inventory-ingest.ts` — `--manifest`/`--dest` args parsed before any destructive cleanup; stages the bundle (manifest + raw/) inside the consumer at `.temp/<case>/staging/`; derives `site_slug`/`case` from manifest; evidence dir per case name.
- `kit/fixtures/modernmedicalfl-g2b-full/` — complete 32-CSV G2b bundle + manifest, byte-identical via fixture `.gitattributes` (`* -text`), INDEX.md provenance.
- `kit/fixtures/recordings/modernmedicalfl-g2b-full/` — one real `claude -p` analysis-stage session (450s wall): session.json, transcript, captures, handoff, findings.json, remediation-plan.md, meta.json naming `--manifest`/`--dest`.
- `package.json` — `skills:typecheck` gains the completeness script, registry lib, and new test file.
- Tests — new `seo-findings-ingest.test.ts` (drift + columns + preflight + driver args); `ingest-recording.test.ts` G2b replay block; `seo-spider-shared.test.ts` full-tier assertions; `seo-spider-subroutines.test.ts` header pin.

## Proof results

- C1 (nine tabs + drift): `check c1 tier command + drift: 0` — 25 pass/0 fail on `integrations/tests/seo-spider-shared.test.ts` + `seo-findings-ingest.test.ts`; `extends the full tier with the nine 24.3-verified export tabs` green; drift check parses the md declarations.
- C2 (handler discovery + columns + extraction): `check u2+u3 targeted: 0` and `check c2+c5 replay: 0` — registry-vs-header assertions green; recorded pack: 58 image-asset findings carrying `dimensions`, 0 image-alt from images_all, `unavailable_columns` note naming `No. Near Duplicates`, pagination_all read (transcript) with zero findings on empty rel columns.
- C3 (CSP 152 + header-only zero): `check c2+c5 replay: 0` — 152 `security-header` findings all `source_file=security_missing_contentsecuritypolicy_header.csv`, evidence selector `Security:Missing Content-Security-Policy Header`; zero findings sourced from the four header-only files; zero `security_missing_*` gaps.
- C4 (full-tier stop, lower-tier gap, run-artifact exempt): `check u2+u3 targeted: 0` — complete bundle exit 0; missing `images_all.csv` exit 1 naming it; `Dimensions`-removed exit 1 naming the column; core-tier synthetic bundle exit 0; pagespeed-ranked absent never incomplete; usage exit 2.
- C5 (real capture + replay): driver args test green; `log.md`/`meta.json` in `recordings/modernmedicalfl-g2b-full/` record the 450s run; existing `technical-page-inventory` replay stays green (3 tests).
- `check full leaf suite: 1 → fixed` — `seo-spider-subroutines` header pin stale, corrected (d0a6382c4), `check subroutines contract: 0`.
- `bun run skills:typecheck` — clean.
- `akrogon verify` — `verify leaf d0a6382c400eab4790a7327cb03ec1cc749da5dd: green` (cheap check log: implementation/check-cheap-1792324202684-2079250.log). Superseded by `767cafab0` green after check.fix.

## Notes / limitations

- The G2b bundle's `rel="next"/"prev"` columns are empty on all 57 rows and `Dimensions` is empty on 58/116 image rows (24.3 without post-crawl analysis); the plan records this as a proof limit — near-duplicate/semantic columns are unavailable measurements, emitted as a coverage note, not defects.
- `manifest.files` still lists `crawl.seospider` (not shipped); it records one `unrecognized-export` finding, matching the discovery rule for a manifest-listed non-raw file.
- Three `data_not_available` findings in the recorded pack (`security` on inventory-thin `security_all`, `pagespeed`, `schema-values`) are legitimate conditional gaps, not preflight misses — none names a full-tier promised handler.
- `data_not_available` for `security` (`security_all` inventory) is pre-existing behavior unchanged by this leaf.

No known failures, no unverified criteria, no operator blockers.
