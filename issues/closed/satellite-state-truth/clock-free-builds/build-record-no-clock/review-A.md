# Review A: build-record-no-clock

Base `09f2d80419` (origin/main at review), reviewed head `870fb05087`. Two commits: test `b26f6884c` + product `870fb05087`. Read blind; no peer contact.

## Criteria

- **C1 (identical rebuild → byte-identical records + `reviewFreshness` fresh): PROVEN.** `check c1-clock-rerender-green: 0` on head — `renderSites` twice over the 4-site fixture at `frozen_time_iso` 12:00 then 13:00, `writeSiteReview` bound between renders, `reviewFreshness` = `fresh` ×4, record bytes equal. Deliberate-break evidence (`check c1-clock-rerender-break: 1`) showed `built_at` 12:00→13:00 as the only moving byte and `stale` ×4 — the exact #860 shape. Boundary is the real writer + real freshness reader.
- **C2 (record carrying `built_at` parses): PROVEN.** `check c2-legacy-parse-green: 0` on head — 17/17 including "parseBuildRecord accepts a record that still carries built_at"; parsed equals new-shape record, `built_at` absent. Named-key copy needs no tolerance code.
- **C3 (no committed record/review/recording changes): HELD.** `git diff --name-only origin/main...HEAD` — zero paths under `07-build/build-record.json`, `08-review/site-review.json`, `recording/`; 5 product files + 34 test files only.

## Diff judgment

- Product diff is the design Q3 cut verbatim: field, schema `required`+`properties`, parser copy, three writers. `writeBuildRecord` untouched; `.build-published`/`.build-origin` `built_at` untouched (grep: remaining `built_at` hits are website build-identity surfaces, `hook-state-core`/`residue-triage`/`verification-gates` website records, docs for those records — all excluded by design).
- `now` plumbing removal (D7) is complete: no remaining reader of `renderSiteRecorded.now`; `frozen_time_iso` still stamps ledger entries — confirmed no other use of the removed parameter.
- Every remaining `writeBuildRecord` call site verified free of `built_at` literals; `skills:typecheck` and `hooks:typecheck` green; `akrogon verify` green on head `870fb05087` (receipt in `implementation/report.md`).
- Test diff: 34 literal drops each inside a satellite `build-record.json`/`writeBuildRecord` literal — no `.build-published` literal touched (`csp-build-materialization.test.ts`'s `built_at` is its own website-record interface; `lighthouse-floor`, `dev-build-*`, `image-slot-coverage`, `render-paragraph-coverage` literals are origin/published records, correctly kept).
- `Test-Change:` trailers: 34 lines, one per changed test file — matches the 34-file test diff.
- No `AREA.md` in the diff. Docs: no documented behavior changed — satellite `built_at` appears in no SKILL.md/kit doc; `RERECORD.md` is a historical note; website-record docs are the excluded surface.
- No model-choice gates touched, no paid sessions used (none reserved, none needed — `env_names: []`).

## Findings

- **N1** — `render-fixture-run.ts`: `--second-frozen` without `--rerender` silently no-ops (review-bind/byte/freshness blocks all live inside the `opts.rerender` arm). A future caller pairing them incorrectly gets an empty `freshness` map and a confusing assertion failure, not a flag error. Nit: test machinery only, no real caller misuses it today, and the one planned caller pairs both flags; promoting to Fix needs a real misuse.
- **N2** — `render-fixture-run.ts`: `hashes[siteId] as string` non-null assertion; `buildIds` drives both maps so it cannot be undefined today. Nit: cosmetic; failure mode would be a thrown TypeError at authoring time, not a wrong result.
- **N3** — `render-fixture-run.ts`: the two `secondFrozen` blocks duplicate manifest-path construction and file-hash logic (~30 lines). Nit: cosmetic duplication inside test machinery; extraction would cost more than it saves here.

No Fixes. Criterion-scenario blockers: none. Checks: `akrogon verify` green on reviewed head; proof commands match `plan.md` exactly.

## Verdict

`nits`
