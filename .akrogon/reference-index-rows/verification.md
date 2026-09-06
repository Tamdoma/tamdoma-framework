# Verification — reference-index-rows

revision: 4e7fef2c758993175cff86abf157e02a47927e2f

Gate run: `cd issues/.scripts && bun run quality` (`quality.ts gate`), worktree `/home/ivan/Work/infra/akrogon-repos/framework/issues/worktrees/reference-index-rows`, branch `worktree-reference-index-rows`, merge base with `main` `97f9481eb31834b637a1dcd6d323b5b5d20361ef`.

## Red runs

- commit `4e7fef2c758993175cff86abf157e02a47927e2f`, gate `quality.ts gate` step `architecture`, run 1, exit 1 — signature: `dependency-cruiser` status 1, stderr `ERROR: Can't open '.dependency-cruiser-known-violations.json' for reading. Does it exist?`, cwd `/home/ivan/Work/infra/akrogon-repos/framework/issues/worktrees/reference-index-rows`, args `--config <worktree>/issues/.scripts/quality/dependency-cruiser.config.cjs --output-type json --output-to issues/run/quality/architecture/dependency-cruiser-report.json --ignore-known .dependency-cruiser-known-violations.json <worktree>/issues/.scripts`.
- commit `4e7fef2c758993175cff86abf157e02a47927e2f`, gate `quality.ts gate` step `architecture`, run 2, exit 1 — identical signature to run 1; the failure reproduces byte for byte, `diff run1.log run2.log` → no output, exit 0.

No other gate step went red in either run. `format`, `typecheck`, `lint`, `test-self-unit`, `test-self-full`, `build`, `dead-code` and `duplication` all completed; `runGate` settles every step and aggregates failures, and each run reported `architecture` as the only failure.

Green step evidence, run 2: `step=format targets=752`; `step=typecheck sourceFiles=745`; `step=lint resultFiles=745`; `step=test-self-unit lane-scoped selected=0/14 changedSources=0, completed=0`; `step=test-self-full lane-scoped selected=0/15 changedSources=0, completed=0`; `step=build completed=33 outputs=33`; `step=dead-code resolvedProjectAndEntryFiles=745`; `step=duplication sources=395`.

## Attribution of the red step

The `architecture` failure is inherited, not introduced by this branch. `.dependency-cruiser-known-violations.json` is required by `issues/.scripts/quality.ts:201` (the `--ignore-known` argument) and `quality.ts:212` (baseline identity assertion), resolved against the repo root.

- `git cat-file -t HEAD:.dependency-cruiser-known-violations.json` → `fatal: path '.dependency-cruiser-known-violations.json' does not exist in 'HEAD'`
- `git cat-file -t main:.dependency-cruiser-known-violations.json` → `fatal: path '.dependency-cruiser-known-violations.json' does not exist in 'main'`
- `ls -la .dependency-cruiser-known-violations.json` → `No such file or directory` (no untracked copy in the worktree)
- `git log --oneline --diff-filter=D --all -- '*dependency-cruiser-known-violations.json'` → `55deabad add issues`; that commit is contained by both `main` and `worktree-reference-index-rows` (`git branch -a --contains 55deabad`). It was added by `e853c147` and deleted by `55deabad`, both ancestors of `main`.
- The companion file `.dependency-cruiser-softened-edge-census.json`, read at `quality.ts:216`, is absent on the same terms.

The branch diff against its merge base touches no gate configuration. Measured at this record's `revision:` against the merge base named on line 5: `git --no-pager diff --name-only 97f9481eb31834b637a1dcd6d323b5b5d20361ef 4e7fef2c758993175cff86abf157e02a47927e2f -- issues/.scripts/quality.ts .dependency-cruiser-known-violations.json .dependency-cruiser-softened-edge-census.json` → no output, exit 0. The same range over every non-item path, `git --no-pager diff --name-only 97f9481eb31834b637a1dcd6d323b5b5d20361ef 4e7fef2c758993175cff86abf157e02a47927e2f -- . ':!.akrogon/'` → `.claude/docs/reference-index.md` alone.

Because neither `main` nor `HEAD` tracks the baseline and no untracked copy exists at the repo root, the `architecture` step is red for any checkout of either ref in this worktree, so the gate is red on the fork point as well as on the branch.

## Side effects of the gate run

The gate rewrote tracked build outputs under `issues/run/quality/build/`, `issues/run/quality/jscpd/jscpd-report.json` and `issues/run/quality/tsconfig.json`. These are regenerated analyzer artifacts, not branch work; they were restored with `git restore` after the run so the only committed path is this file.

## Corrections to creation-locked design lines

`design.md` is creation-locked, so these two corrections are recorded here rather than applied to it.
They are carried verbatim from `.akrogon/reference-index-rows/judge/round-1/repair.md:33-34`, where
they were derived, and each names the command that measures it. Applying them to `design.md` requires
an amendment ruling that has not been sought.

1. `design.md:56`, from round-1 finding `judge-0/F-J1`. The sentence "The negative and edge-case
   testing line is satisfied by the drift audit itself, which fails on both a missing row and a
   spurious one" is false in both halves. `audit-reference-index-drift.ts` diffs
   `merge-base(main, HEAD)..HEAD` restricted to the indexed scopes, and `rowForChange`
   (`issues/.scripts/reference-index-change-classifier.ts:129-152`) returns `null` for every
   `modified` entry; the three test files entered the tree in `55deabad`, an ancestor of the merge
   base, so they never appear in the branch diff. The audit therefore returns `rows: []` for a
   missing row, and no classifier path emits a row for a spurious index entry unless the file was
   deleted in the same range. Corrected text: "The negative and edge-case testing line is satisfied
   by the exactly-one-row check in `chunk-01.md` `## Verification`, which exits 1 against
   `git show 587b98de:.claude/docs/reference-index.md` and 0 against `HEAD`. The drift audit is a
   no-regression check only; it returns `rows: []` for this branch in both states."
   Measuring command: ``for p in .claude/hooks/tests/test-satellite-token-output-contract.ts .claude/hooks/tests/test-satellite-token-location-gate.ts .claude/hooks/tests/test-satellite-token-edge-registration.ts; do test "$(grep -cF "| \`$p\` |" .claude/docs/reference-index.md)" = 1 || exit 1; done`` → `exit=0` at `HEAD`, `exit=1` when pointed at `git show 587b98de:.claude/docs/reference-index.md`.
2. `design.md:46`, from round-1 finding `judge-1/F-J1`. "New rows follow the four-column shape"
   should read "three-column shape". Measuring command: `sed -n '23,24p' .claude/docs/reference-index.md`
   → `| Path | Purpose | Related Docs |` and `|---|---|---|`, three columns.

spend: total=1708808 tokens (input=58, cache-write=144372, cache-read=1547003, output=17375), harness=Claude Code, field=`message.usage` summed over the 29 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/250c6de1-70c4-4a07-8141-0c08591abc23.jsonl`. The harness records no cost field for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `250c6de1-70c4-4a07-8141-0c08591abc23`, role=verification, seat=framework-verifier-0, attempt 1.
