# Unit brief F1: finalization — package.json lines, fixture sweep, trailers, yield, report fold

## 1. Goal

The leaf's closing unit: execute the script-line verdicts in `package.json`, wire surviving-but-unwired files into `.claude/hooks/tests/verify-on-demand.txt` where verdicts say so, run the shared-fixture orphan sweep, verify trailer coverage, write the yield report, fold verdict summaries into `implementation/report.md`, edit doc lines the outcome stales. Plan decisions D11, D12, D13, D14, D15, D18 of `{leaf}/plan.md` (read it whole first).

## 2. Acceptance criteria

1. package.json edits per the twelve owned lines' verdict rows in the tables (`| scriptline:` annotations and runner verdicts): a dir-scan line (`test:satellite-network-plan`, `test:satellite-anatomy`, `test:provider-discovery`, `test:entity-identity`, `test:satellite-update-discard`, `test:satellite-network-decommission`) is cut ONLY when every leaf file in its directory was deleted — the lane token inside `framework:verify:*` goes with it. `test:satellite-shutdown-proof`, `test:satellite-update-replay-fixtures`, `test:e2e:satellite-live-replay`, `test:e2e:satellite-update-replay`, `replay:satellite-update`, `replay:satellite-cadence` die or survive with their runner/spec verdicts. A surviving-but-unwired test file (its line cut, file still present) is added to `.claude/hooks/tests/verify-on-demand.txt` — deleted files are never listed.
2. Before cutting ANY script line: `git grep` tracked tests for its name; a reader in another leaf's list means the line stays and you record it for `verify-root-collapse` in the report.
3. Fixture sweep: for each leaf-owned fixture dir (`.claude/skills/arch-plan-satellite-network/test/fixtures/`, `arch-discover-providers/test/fixtures/`, `arch-differentiate-satellite-anatomy/test/fixtures/`, `admin-satellite-network-decommission/test/fixtures/`, `.claude/workflow/scripts/fixtures/satellite-update-replay/`): `git grep` the WHOLE repo for readers of each file; delete fixture files with zero surviving readers. Never touch `.claude/workflow/scripts/fixtures/pilot-trials/` (unassigned shared folder — report only). Known cross-leaf reader: `write-satellite-content/test/verify-network.test.ts` reads `arch-discover-providers/test/fixtures/` — its reads are surviving readers. Deletion run: every tracked test file that reads each folder runs green before AND after the deletion (`akrogon run-check` citations both sides).
4. If any trim of a surviving fixture file happens (rare — only when a surviving test reads it but large parts are unread): reading cases' output and expect counts unchanged before/after, recorded. If a file cannot go under 512 KB with every reader passing AND its remaining reader waits on lean-walk-control or N1: report it for the exception list, do not force it.
5. Trailer verification: `git log --format=%(trailers:key=Test-Change,valueonly,unfold) <base>..HEAD` set-compared by python one-liner against executor-touched test-classified paths from `git diff --name-status <base>...HEAD` — exact equality. If a commit lacks a trailer, add a trailer-only empty commit carrying the missing lines (the allowed exception), citing the verdict.
6. Yield report in `implementation/report.md`: files and cases deleted/kept/fixed for the T1 batch (the first batch — written in the report immediately reflecting X1) and final totals after X2/X3. You write both, since you fold everything at the end.
7. Doc edits per D18: grep `.claude/workflow/AREA.md`, `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/README.md`, `.claude/README.md` for `run-satellite-live-replay`, `satellite-live-replay`, `satellite-update-replay`; edit only lines the leaf outcome actually stales (e.g. a deleted spec/runner line or removed script). Record what you found and did or did not change.
8. The report fold: verdict counts per unit, whole-deleted vs partial vs all-keep files, runner verdicts, the wiring findings (unwired scripts), the pilot-trials gap, disposition recommendations for `run-satellite-live-replay.ts` — all in `implementation/report.md` (A appends its own sections after you).
9. Size scan final: the A6 scan one-liner over the leaf test roots green (script in plan.md's A6 section — recreate it) through run-check.
10. Commits: package.json+on-demand+fixture+doc edits in one commit with correct `Test-Change:` trailers for every test-classified file the commit touches (fixture files under `test/`/`fixtures/` segments count — check akrogon `src/test-files.ts` semantics at `/home/ivan/Work/infra/akrogon/src/test-files.ts`); trailer-only fix commits as needed per criterion 5.

## 3. Read-first list

- `{leaf}/plan.md` whole.
- `{leaf}/implementation/audit-common.md` — verdict codes.
- All eleven verdict tables in `{leaf}/implementation/verdicts/`.
- `package.json` lines 19-21, 35-36, 136-152, 194-240 — the lanes and owned scripts.
- `.claude/hooks/tests/verify-on-demand.txt` and the on-demand section of `.claude/hooks/tests/verify-aliases.test.ts` — the mechanism you write into.
- `/home/ivan/Work/infra/akrogon/src/test-files.ts` — trailer classification.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Files and ownership

You own: `package.json`, `.claude/hooks/tests/verify-on-demand.txt`, fixture deletions inside the leaf-owned fixture dirs, doc lines per D18, `implementation/report.md` sections above. You do NOT edit test case bodies (executors already did), never touch `network-plan.test.ts`, never touch `pilot-trials/`, never edit files outside the leaf's owned list. Wave: 8 — alone. Commit A created your worktree at: f7e0f3835af921a9bc8ce32b6c7ca65d38c3a9f8

## 5. Do-not, reasons and exceptions

- No deletion of fixtures a surviving reader reads even outside the leaf (reason: shared-fixture rule; exception: none — the deletion run is the proof).
- No forced trim of a >512 KB file whose reader waits on walk-control/N1 (reason: the exception list path exists; exception: none).
- No git stash, no process kills by pattern, unattended commands only, no subagents. WIP → single commit via `git reset --soft` before returning if needed, but separate logically-distinct commits (deletion-execution fixups vs package.json/docs) are acceptable and preferred over one squash.

## 6. Ordered steps

1. Read everything in section 3. Build the script-line verdict matrix from the tables.
2. Fixture sweep with before/after deletion runs (criterion 3).
3. package.json + verify-on-demand edits (criteria 1-2).
4. Trailer verification and fix commits (criterion 5).
5. Doc grep + edits (criterion 7).
6. Size scan final (criterion 9).
7. Write yield + fold report sections into `implementation/report.md` (absolute path; outside git).
8. Commit remaining worktree edits; report per section 8.

Advisory size: a dozen verification runs plus editing; budget up to 60 minutes.

## 7. Commands

- Deletion runs: `cd <worktree> && akrogon run-check --name f1-fixture-<dir>-<before|after> -- bun test --isolate ./<reader path>` per reading file.
- Size scan: recreate the scan from plan.md's A6 section, run as `akrogon run-check --name f1-a6-size-final -- <scan>`.
- Lane sanity after package.json edits: `akrogon run-check --name f1-cheap-probe -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun run framework:verify:cheap'` — cheap must pass with your edited lanes. NOTE: this is the one configured-check exception where you run a checks command, because lane edits are unverifiable otherwise; A reruns everything at implement end regardless.
- Never akrogon verify.

## 8. Done-when, evidence and report

Done when criteria 1-10 hold. Report with hc send (heredoc):

Changed files and reasons: <commit ids, what each commit did>
Tests run: <check citations>
Known limitations: <anything not done, gaps, deferred>
Unverified criteria: <or none>

Plus: the script-line verdict matrix (line → kept/cut/listed-on-demand), fixture sweep counts, trailer verification output, doc edits made.
