# Review A: selftest-reruns

Base `3008d9008`, reviewed head `fcb19c968`. Verified live: diff read in full; `selftest-reruns.test.ts` run green on head; full selftest junit run `reruns2.A0kJr1` green, owned-file sum 4989 ms ≤ 15000; `akrogon verify` receipt green (`verify leaf fcb19c968: green`).

## Fix

- **F1 — `.claude/hooks/selftest-timings.json` keeps a dead key for the deleted `page-line-missing.test.ts` (line 186).** Source: this leaf deletes the file the ordering entry names; the table is committed and read by `hooks:selftest` to order parallel workers. Consequence today: the file carries a permanent pointer to a test that cannot exist again under this leaf's own ban, and every future ordering regeneration shows phantom drift. Realistic source: the leaf's own deletion. Hits the diff's own invariant — the leaf removed the file but left its registry entry. Fix: delete the `"page-line-missing.test.ts": 72` line (no Test-Change trailer needed; `src/test-files.ts` does not match the JSON).

## Nit

- **N1 — Guard test scans literals, not spawn semantics.** A child spawn obfuscated past a string literal (e.g. building the path at runtime) evades it; reproduction would require such an edit, deferred because the criterion's letter is met and the file is small. Promotion evidence: a real edit landing a non-literal spawn.
- **N2 — Dropped coverage is large (post-exit absence, overlap disjointness, three MISSING_PREREQ negative executions, page-line mutation).** Each is report-named per criterion 2's own wording ("or the report names what covers it"), so it does not block; a reviewer deciding the mapping wording is too weak needs a criterion-level objection, not a Nit promotion today.
- **N3 — Plan's C3 proof text still names `.claude/hooks/selftest-timings.json` summation; actual proof used the junit reporter.** Report records the correction; plan text is stale documentation only.

## Notes

- All `Test-Change:` trailers present and cite the brief criterion lines; deletions judged as one batch per standing design.
- No `AREA.md` in the diff; no doc claim changed (`hooks/AREA.md` still accurately describes `hooks:selftest`).
- Report correctly records the `bun-runtime-pin` failure as unpinned-runtime invocation, rerun under `node_modules/.bin/bun`.
- verify-aliases unchanged and correctly exempted from the guard (reads closure only).

Verdict: fix (single small fix F1)
