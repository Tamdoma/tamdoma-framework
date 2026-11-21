# Review A: mockup-file-coverage

Base `901d53ef75ce342bac843220f365dde570acefc1`, reviewed head `1d53c9c0a0d99a4b988d8940c8eb644f594ca48b`. Diff: 2 files, +19/−1.

## Scope check

- `structure-checks.js`: `fs.statSync(mockupPath).isFile() ? [mockupPath] : walkFiles(mockupPath, '.html')` — verbatim port of consumer commit 61909e327 per plan D1. The `!existsSync` guard above still covers missing paths, so `statSync` cannot throw ENOENT on a path that reached it. Folder behavior unchanged (`walkFiles` in the else branch). `component-map.js` precedent confirmed.
- `verify-astro-architecture.js` self-test: planned `coverage-file-path-*` cases beside `coverage-ratio-*`, asserting exit 0 and `Component coverage: 0/2` (folder holds 4 sections — file-only counting proven, not just crash-freedom).
- No other files touched; exclusions (items 1, 3 → status-page-schema-graph) respected. No AREA.md in diff.

## Done-criterion 1

File path runs check 7 counting that file's sections only; folder walks as before. Evidence: green run `check-sb-arch-source-checks-1795231642195-2161598.log` on head `1d53c9c0a0` — 22/22 pass including `coverage-file-path-normal/strict` and `coverage-ratio-normal/strict`. Red-before recorded in `check-sb-arch-source-checks-1795231601781-2101104.log` (ENOTDIR, exit 1). `akrogon verify` receipt green on the reviewed head.

## Tests vs criteria

New test at the real CLI boundary, fails-before/passes-after shown. No existing expectation changed; the test commit carries the `Test-Change:` trailer. No mocking of the unit under test.

## Docs

`pre-page-gate.md` passes `mockup_path` straight through to `--mockup-path`; its `mockup_path` input description ("Path to HTML/Tailwind mockup file(s)") already covers a file. No documented behavior changed; no doc claims a folder-only contract. No AREA.md or index pointers affected.

## Grant/count audit

No paid or live launches, no grants; report's count lines are consistent with zero `check-*.log` paid activity — only run-check logs exist.

## Findings

None. No Fix, no Nit worth recording.

**Verdict: ready**
