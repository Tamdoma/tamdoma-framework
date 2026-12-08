# Plan: satellite-chain-trim-area

Mode: `implement: inline`. This leaf deletes and trims tests; it adds no product behavior. Every done-criterion is proven by form 1 of the proof-order line (a recorded run) or by evidence the reviewing seat reads. No new test files, no new steps in kept tests: nothing is added, so no permanent test can be its proof, and the violation proof is not made under inline.

## Read-first

- `design.md` `## Owned test files` and `## Area clauses` (the authoritative 38-file list, flags, exclusions, order rule).
- `brief.md` (done-criteria).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` (fixture spine layout and capture commands; the spine itself is excluded, its readers are not).
- `issues/verify-runs.jsonl` in the main checkout (failing case titles for flag-C matching; unmatched titles are listed for the reviewer, never treated as no-catch).
- `learnings/LESSONS.md` applicable lines:
  - 2026-12-06 array-row-trim-orphans: never trim `test.each` arrays with span-cutting tools blind to the invocation shape; rows are edited in place or the whole invocation goes, and every bulk trim ends with a structural scan (orphan openers, duplicated describes) plus per-file test-count reconciliation, because green cannot see dead code.
  - 2026-12-05 bun-test-filter-name-joiner: `bun test -t` joins describe and test titles with a plain space; a filter matching nothing yields 0 pass 0 fail green. Copy exact titles from output and confirm nonzero pass counts in plant and cause-fix runs.
  - 2026-09-13 bun-test-path-needs-dot-slash: `bun test` needs the `./` prefix or it is a name filter running zero tests green.
  - 2026-12-06 foreign-run-signal: never signal a process outside this leaf's own runs; a foreign wedged run blocking proofs is recorded and waited on.
- akrogon `src/phase.ts` `namedTestFile`/`Test-Change` gate (criterion 8 enforcement shape, already installed).

## Gap decisions

- D1: criterion 8's "written by script" is satisfied by generating every `Test-Change: <path> <verdict>` trailer from the verdict entries already recorded in `implementation/report.md` with a shell loop at commit time, never hand-typed. Reason: the criterion's plain words require scripted authorship, and a single source (the report ledger) kills divergence between report and trailers. Rejected: hand-written trailers citing the verdict (violates the plain reading); a committed generator script (no product surface justifies a permanent file for a shell loop).
- D2: criterion 6's "coherent group" is one file's completed verdict (delete, or trim finished). Reason: a file is the smallest unit whose judgment is atomic, per-file commits give the finest loss protection the criterion exists for, and 38 small commits cost nothing. Rejected: batching by family (chain-*, ledger, v2), which enlarges the loss surface for no benefit.
- D3: `test:satellite-network` (`bun test --isolate` over the whole folder) is not owned by this leaf: it runs the excluded kept spine `homepage-chain-spine.test.ts`, so it does not "run only them". It is not deleted or edited here; the design's owned definition decides this, recorded here because the line is the folder's main runner and the sweep will meet it first. Rejected alternative: treating folder coverage as ownership.
- All other judgment calls (keep reason per file and case, redundancy and its surviving catcher, plant mechanics inside the scratch worktree, fixture verdicts) are implementation work the brief, design and keep rule already bound; there are no `Open for the plan:` questions in the design.

## Criterion proofs

Sizes are per-use estimates; "never" trigger means the record is a fixed historical run and is re-read, not re-executed.

- Criterion 1 (each listed file ends in one recorded report state) — evidence not in tests. The reviewing seat reads `implementation/report.md` against the design's 38-file list and the leaf branch's `git log`/`git diff`. A recorded run cannot observe report completeness; the record in the leaf's own lifecycle file is read, per the model-choice record line. Size: minutes. Rerun trigger: never.
- Criterion 2 (plant records for risk-area deletes; P1-P11 cases all kept) — recorded run, form 1 holds. Per risk-area deletion: the defect planted in a scratch worktree of the leaf head, the named catcher case run red there through `akrogon run-check --name plant-<file>-<case> -- bun test ./<path> -t "<exact title>"` (exact titles copied from runner output, nonzero pass count confirmed in the control run), log paths cited in the report. The P1-P11 half is a negative: reviewer reads the diff for untouched protection cases; no area clause names a P1-P11 case inside this leaf's files, so the expectation is zero hits, shown by the diff. Size: minutes per plant. Rerun trigger: never.
- Criterion 3 (R-flagged files first) — recorded run, form 1 holds. Two outcomes, both records: deletion (the verdict line plus the deletion commit) or a cause fix keeping the forced-cause red run and the after-fix green run as the record under the proof-order line, adding no test file. Order evidence: report sequence plus `git log` order. Size: minutes to hours per file, unknown until each file is read. Rerun trigger: never.
- Criterion 4 (protected cases unchanged) — evidence not in tests. Reviewer reads `git diff` over the kept spines' readers, the step-bench dependencies, walk-control replays, renderer sweep cases, Area-clause protections and every flag-C case matched from `issues/verify-runs.jsonl`; any change must cite its recorded cause-fix run. Unmatched titles are listed in the report. The criterion is a negative; no command observes it. Size: minutes. Rerun trigger: never.
- Criterion 5 (area sweep) — recorded runs, form 1 holds. (a) Per fixture or data folder: before the trim, `akrogon run-check --name sweep-<folder>-before -- bun test --isolate ./<reader paths>` over every tracked reader found by grepping tracked tests for the folder path; after the trim, the same command as `sweep-<folder>-after`; each surviving reader gives the same result in both runs. What no surviving tracked test reads is deleted in the same commit group as its last reader's verdict. (b) Size bound: `akrogon run-check --name sweep-size -- <git ls-files size check over owned test-data>` showing no owned tracked test-data file over 512 KB, or the reported exception naming its waiting reader for `verify-collapse`. (c) Script lines and runners: before a line goes, grep tracked tests for its name; a reader in another leaf's list means the line stays for `verify-collapse` (D3 covers the main folder runner). Size: seconds to minutes per folder. Rerun trigger: never.
- Criterion 6 (commit per group, scope recorded) — evidence not in tests. Reviewer reads the leaf branch `git log` against the report's scope records. Size: minutes. Rerun trigger: never.
- Criterion 7 (counts) — evidence not in tests. The report's counts of files, cases, fixtures and script lines deleted, kept and trimmed, read by the reviewing seat. Size: minutes. Rerun trigger: never.
- Criterion 8 (scripted Test-Change per deleted or modified file) — live observation, not a test: akrogon's phase gate (`src/phase.ts`) mechanically refuses the implement phase move when a modified or deleted test file carries no `Test-Change` trailer, so the accepted phase move plus the reviewer reading commit messages against the report ledger is the evidence, generated per D1. Size: seconds. Rerun trigger: never.

No criterion requires new proof machinery: the plant and sweep proofs use `git worktree`, `bun test` and `akrogon run-check`, all present at `AKROGON_BASE`.

## Credentials

`akrogon status satellite-chain-trim-area` prints no `Missing:` lines; the design names no credential variable. Captured chain fixtures replay committed recordings; no fresh paid capture is planned. If implementation finds a criterion that cannot be proven without a re-capture, the paid-launch rules in lifecycle-rules.md govern it inside the existing grants.

## Docs affected

- `docs/reference-index.md`: its fixture-spine paragraph must be re-checked against the trimmed folders; edit only lines whose named paths or capture facts the sweep changes.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md`: edit only where trims change what it documents; the spine sections it describes are excluded files and stay accurate by construction.
- Any skill or agent doc naming a deleted test file, fixture path or script line: found by grep at implement, one line each in the report; none known at planning.

## Red run

Red run: none. The leaf adds no test file, no step and no product behavior; every criterion takes a recorded run of commands that already exist or reviewer-read evidence, so there is nothing new to run red at planning, and under `implement: inline` no violation proof is made. R-file cause fixes at implement keep their real red-before runs as the record; nothing synthetic is forced red.

## Implementation notes
- 2026-12-06, door (A, t4vv), issues/chart/lean-tests/forks/cut-order.md Taken Q1, operator words "but why are we then still testing that which will be eliminated? What's the point of that?": do not judge, run, fix or rerun any test file that builds a site, boots a dev or preview server, wrangler or workerd, or drives a browser (the heavy-out list, issues/open/lean-tests/test-trim/heavy-out/implementation/heavy-list.json once written; until then, the same test read by its calls). Record each such file in the report as left to its cut-heavy leaf. This waives this leaf's criteria for those files only.
