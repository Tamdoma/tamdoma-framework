# Review A: noindex-dist-root

Base: `bfa6c4fbb5d696d7949f5aa4cef5da0a4332d1d7` — reviewed head: `9af25bb9e8dce7e56d58eb7ca2f9f44d113a1eb7` (4 commits vs base).

## Judgment

The diff implements D1–D6 faithfully:

- `assetsDirectoryFor` narrowed and reused by both scan callers; root-layout
  paths identical to before (`output_dir` unchanged when
  `repo_subdirectory === "/"`), subfolder scans the deployed assets base
  `dist` under `project_root`. Criterion 1/3.
- `dist_scan.status` distinguishes `missing`/`empty`/`scanned`; prep and
  bring-up record it; `sitemap_skip`/`all_noindex` branches keep their exact
  conditions; `assertSitemapFinalizerPair` still runs on missing/empty; the
  bring-up missing case halts `BUILD_OUTPUT_MISSING` with the resolved path
  in `validation/sitemap-host`. Criteria 2/4/5.
- `BUILD_OUTPUT_MISSING` registered in `halt-codes.ts`,
  `deploy-error.schema.json` and `kit/quickref.md` — required by the
  error-writer enum and the parity test, recorded in plan Implementation
  notes.
- `emit-deploy-config.md:52` describes `project_root` as the local build
  root; line 110's wording stays accurate. Criterion 6.
- Tests: planned cases assert real evidence (`sitemap_skip`,
  `sitemap_verification`, `dist_scan`, halt code/phase/context.path); the
  all-noindex good case builds a real `astro build` dist; seeded
  `writeDistPages` pages on previously dist-less live bring-up tests cite
  the new `BUILD_OUTPUT_MISSING` contract. Seeded pages preserve each test's
  original target (a noindex page keeps the `all_noindex` skip; the
  config-sync smoke test uses an indexable page keeping its sitemap
  assertions). No mocking of the unit under test.

Docs describing the changed behavior: `SKILL.md:263/270` and
`emit-deploy-config.md:110` remain accurate after the fix (the scan reads the
"built `output_dir`"; the no-skip-without-build claim still holds); the only
stale claim, `project_root` = repository root, was the leaf's own fix. No
`AREA.md` in the diff; no lesson claims.

## Verification evidence

- `akrogon verify` green on head: `verify leaf 9af25bb9e...: green`
  (`check-cheap-1792270360185-620318.log`).
- `check c1-rerun: 0` — 6 planned scan-root tests pass.
- `check c3-root-unchanged`, `c3-bringup-root`, `c3-prep-root-subfolder-anchor`,
  `detect-shape-fixed`, `c6-doc-grep`: all exit 0.
- Red-first logs in `implementation/` show every new assertion failing on the
  pre-fix head for the intended reason.
- Diff vs base: 8 files, 277 insertions; no out-of-scope edits (`issues/`,
  `.env`, unrelated surfaces).

## Findings

No Fix. No Nit carried forward: the dry-run `assetsDirectoryFor` evaluation
order (worker's own note) cannot produce a new failure, since prep rejects
the same pair earlier at `validation/preflight`.

Verdict: `ready`.
