# Implementation report: noindex-dist-root

## Base and head

- Base: `AKROGON_BASE` `bfa6c4fbb5d696d7949f5aa4cef5da0a4332d1d7` (origin/main).
- Head: `9af25bb9e8dce7e56d58eb7ca2f9f44d113a1eb7`.
- Refreshes: fetched and rebased twice. First refresh moved base
  `916a0e5 → 96edc7a`; second (post-implementation) moved `96edc7a → bfa6c4f`
  and replayed all four leaf commits cleanly.

## Execution mode

Delegated, wave of two workers (`implement: subagents`; U3 folded, see plan
Implementation notes). Worker worktrees `noindex-dist-root-u1/-u2` created at
the leaf HEAD, commits cherry-picked serially, both worktrees removed.

## Changed files and reasons

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
  (`bf5be3151`, worker 1): `DistScanResult` with `status`
  `missing`/`empty`/`scanned`; `assetsDirectoryFor` narrowed to
  `Pick<..., "output_dir" | "repo_subdirectory">`; prep scans
  `project_root` + `assetsDirectoryFor(raw handoff pair)`; bring-up scans
  `project_root` + `assetsDirectoryFor(config.worker)`; `dist_scan` recorded
  in both evidences; `status: "missing"` at bring-up halts
  `BUILD_OUTPUT_MISSING` / `required build output folder is missing` /
  `validation/sitemap-host` with `{ path }`. Emdash and dry-run record
  nothing. (D1–D4)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`,
  `data/deploy-log.schema.json` (`bf5be3151`): `dist_scan` member on
  `PrepEvidence`/`BringUpEvidence` and `$defs.distScan`. (D3)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`,
  `data/deploy-error.schema.json`, `kit/quickref.md` (`bf5be3151`, worker
  mismatch M2 accepted): `BUILD_OUTPUT_MISSING` registration — the
  error-file writer validates the code against the schema enum and a test
  enforces enum/quickref parity; without it the planned test saw
  `schema validation failed`.
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`
  (`a80256e5d`, worker 2): `project_root` described as the local build root.
  (D5)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
  (`71a3f1abd` planned tests, `9af25bb9e` A's one expectation correction):
  missing-dir assertion now points at the absent `dist`; the fixture project
  root exists at assertion time and returns `empty`. `Test-Change` trailer
  carried on both commits.

## Worker returns folded in

- u1 commit `28e3961` → lane `bf5be3151`. Mismatch M1 (planned test asserted
  `missing` on an existing dir) → A corrected the input path, committed
  `9af25bb9e`. Mismatch M2 (three registration files) → accepted as required
  by the halt-code contract, recorded in plan Implementation notes.
- u2 commit `78cc94e` → lane `a80256e5d`. Its flagged grep-case nit resolved
  by the plan correction: criterion 6 proof is `grep -ni "local build root"`.

## Commands run and results

Criterion proofs (each on head `9af25bb9e` after the last refresh; wall time
seconds unless noted):

1. Subfolder all-noindex at prep + bring-up: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "noindex scan root"` →
   `check c1-rerun: 0 implementation/check-c1-rerun-1792270326780-618449.log`
   (6 pass; also covers criteria 2, 4, 5).
2. Indexable subfolder keeps pair + sitemap check: same run, test
   `noindex scan root: a subfolder project with an indexable page...` (pass).
3. Root layout unchanged:
   - `check c3-root-unchanged: 0 .../check-c3-root-unchanged-...log` (4 pass,
     `-t "finalizer pair"`).
   - `check c3-bringup-root: 0 .../check-c3-bringup-root-...log` (2 pass,
     `-t "live sitemap"`).
   - `check c3-prep-root-subfolder-anchor: 0 .../check-c3-prep-root-...log`
     (1 pass, `-t "anchors the local build root"`).
   - `check detect-shape-fixed: 0 .../check-detect-shape-fixed-...log` (3 pass).
   These ran before the final refresh; the refresh changed no touched file
   and the full-suite verify below re-ran them on the new head.
4. Missing folder: covered by `check c1-rerun` tests 4–5 (prep `dist_scan`
   `missing` + stale-pair halt; bring-up `BUILD_OUTPUT_MISSING` with resolved
   `path`).
5. Empty folder: covered by `check c1-rerun` test 6 and `check c3-root-unchanged`
   (`prep-empty-dist-pair` records `empty`).
6. Doc wording: `check c6-doc-grep: 0 .../check-c6-doc-grep-...log`
   (`grep -ni "local build root"` → line 52 match).

Suite: `akrogon verify` → `verify leaf 9af25bb9e...: green`
(`verify cheap: 0 implementation/check-cheap-1792270360185-620318.log`),
which runs the configured `checks` (`cheap`) on a fresh checkout of the
committed head, including the whole `deploy-core.test.ts` suite via
`test:cf-workers-deploy`-adjacent runs under `framework:verify:cheap`.

Red-first evidence (plan pass): `check scan-root-tests`,
`check detect-shape-tests`, `check empty-dist-prep` logs under
`implementation/` show all planned assertions red before the product commit.

## Known limitations and unverified criteria

- Worker 1 observed one pre-existing timeout in `-t "bring_up"` and one
  timeout + error in `-t "join"` on its worktree; it reproduced both on the
  unmodified HEAD (`check bring-up-baseline`, `check join-baseline`), and the
  final `akrogon verify` on the committed head is green, so no carry-over.
- Criterion 6's original case-sensitive proof command was corrected to
  `grep -ni` (sentence-initial capital in the description); plan records it.
- No unverified criteria: all six done-criteria have green proof on the
  committed head.
