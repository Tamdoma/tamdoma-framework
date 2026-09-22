# Plan: update-replay-harness

Direct synthesis (debate: no). Source: brief.md, design.md, live surfaces. snapshot-updater and release-producer are merged; no execution ordering remains.

## Decisions

- D1: One new file `.claude/skills/admin-factory-update/test/replay-consumer.ts` plus `package.json` key `replay:factory-update`. No fixture, SKILL.md, or doc edits. Updater edits only on a measured target failure, recorded in the report.
- D2: CLI `bun run replay:factory-update -- <consumer-path> <pre-commit> [--release <ref>]`; `--release` defaults to framework HEAD. Baseline always runs.
- D3: Release built from the local framework checkout at `<ref>` with the `release-branch.yml` transformation (read-tree, strip `issues/`, commit-tree) into a disposable bare repo; `GIT_INDEX_FILE` pointed at temp so the checkout is never written. `publishRelease` in `test/release-publisher.ts` is the reference but takes a live repo dir; the harness reimplements its transform against a bare repo seeded by `git -C <framework> rev-parse <ref>` plus object sharing, or clones framework to temp and calls it there.
- D4: Serve the bare repo at the canonical `https://github.com/Tamdoma/tamdoma-framework.git` URL through the transition-single SSH-wrapper pattern (SSH canonical remote + `core.sshCommand` wrapper running `git-upload-pack` on the bare repo + `insteadOf`). Brief line refs to fixture-harness are stale; fixture-harness uses plain insteadOf.
- D5: Consumer touched only by `git clone --shared --no-checkout <consumer> <scratch>` and the two integrity reads `git -C <consumer> rev-parse HEAD`, `git -C <consumer> status --porcelain -z` under `GIT_OPTIONAL_LOCKS=0` before and after. The consumer path string is passed to no other command; scratch reset restores from a tar of the scratch dir taken after setup, never from the source.
- D6: Secret-name refusal on `git ls-tree -r --name-only <pre-commit>` basenames matching `.env`, `.env.*` except `.env.example`, `*.pem`, `*.key`. Names only, contents never read. `.env.example` exclusion is required because it is tracked at 22c894bc9 and ships in the release; see conflict N1.
- D7: Scratch setup: `mkdtemp` under `os.tmpdir()`, shared clone, `checkout --detach <pre-commit>`, then synthetic untracked file, synthetic ignored file (via `.gitignore` append or `.git/info/exclude`), and sentinel `.env` (untracked). Pre-commit has no marker and tracks 1379 `.spec` paths; those materialize locally and disposably per design.
- D8: Protected inventory reuses `snapshotInventory`/`diffInventory` from `fixture-harness.ts`: tracked plus untracked plus ignored enumerated separately with `-z`, sha256 plus mode and symlink target, links not followed. Protected = everything outside the owned set plus `.claude/settings.local.json` and `.env*`. Owned set computed as the updater computes it (union of installed and incoming tops present in HEAD or incoming).
- D9: Baseline is the single-skill runner file from framework commit 5234db466 executed from a copy of scratch with confirm flags sufficient to complete (`--confirm-unbumped`, `--confirm-minor`, `--major-decisions`, `--origin`/`--no-origin` as its halts demand), timed once, spec writes counted as new or changed paths under `.spec/` after the run. Label "single-skill runner". The 19-minute operator-observed agent interval is recorded as observed, not measured.
- D10: Candidate is the live `scripts/run-factory-update.ts`. Per run assert owned tree equals release (marker excluded), protected inventory unchanged, commit delta exactly 1.
- D11: Timing in-process: `performance.now()` around `Bun.spawnSync` of the updater. 5 samples cold, 5 warm, 10 no-op; scratch restored from the setup tar outside the timed span between samples. Cold = fresh scratch, no fetched refs, no `node_modules`. Warm = refs fetched, `node_modules` present, lockfile unchanged. No-op = marker already equals release. Samples to `<report dir>/<scenario>.json`; report shows median, min, max, sample count.
- D12: Zero prompts and zero model calls evidenced from the process: updater spawned with stdin closed (`stdin: null`), no TTY, and no network beyond the local fetch (bare repo served locally; assert no other remote URL is contacted by keeping only `tamdomasource` remapped and `origin` dummy). Report records prompt count 0 and model-call count 0 with that method.
- D13: Refusal replays on scratch mirror `refusals.fixtures.ts` cases adapted to real history (dirty owned, non-empty index, paused merge, cherry-pick, rebase, bad remote URL); each must exit 1 with tree unchanged. Incoming-tree cases (top-level `.spec`/`issues`) are covered by synthetic release builds, not consumer data.
- D14: Adoption case on the historical consumer: first run without marker stops with exit 2 and a list containing the six 2026-07-28 framework-owned edited paths, then `--overwrite` completes with those paths in the commit body. The implementer enumerates the six from the stop list at runtime and records them verbatim; the list is a superset per design.
- D15: Output `<os.tmpdir()>/replay-factory-update/<timestamp>/report.md`, printed to stdout. The implementer copies it into the leaf implementation report.
- D16: Manual observation outside the measured run: resume one old workspace from the scratch spec tree through the orchestrator startup protocol once, outcome recorded verbatim in the report.

## Read-first

- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (inventory, owned set, SSH/insteadOf remotes)
- `.claude/skills/admin-factory-update/test/transition-single.fixtures.ts` (old-runner invocation, SSH wrapper, abort exception)
- `.claude/skills/admin-factory-update/test/refusals.fixtures.ts` (refusal case list)
- `.claude/skills/admin-factory-update/test/release-publisher.ts` (release transform)
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (candidate interface, exit codes)
- `.github/workflows/release-branch.yml` (canonical transform source)
- `learnings/LESSONS.md` (2026-09-13 shim chmod, 2026-09-18 real-spawn capture, 2026-09-13 artifacts to authoritative checkout)

## Interfaces

- `bun run replay:factory-update -- <consumer-path> <pre-commit> [--release <ref>]`
- Report dir `<os.tmpdir()>/replay-factory-update/<timestamp>/` with `report.md`, `cold.json`, `warm.json`, `noop.json`
- Acceptance run: consumer `/home/ivan/Work/personal/Net Reach Consulting/All American Carpet Cleaning`, pre-commit `22c894bc9`, release from main with both siblings merged

## Acceptance criteria

- AC1: Report for All American Carpet Cleaning at 22c894bc9 contains baseline single-skill wall time and spec write count, observed agent interval labeled observed, candidate cold/warm/no-op medians with sample counts, prompt count 0 and model-call count 0 with method, inventory unchanged, owned tree equal to release, commit count 1.
- AC2: Targets shown met: no-op under 2 s, warm replace under 5 s, zero prompts, zero model calls. A failing target is fixed in updater or harness, rerun, each iteration recorded; leaf does not close on a failing target.
- AC3: Adoption case shows the six paths inside the stop list and inside the `--overwrite` commit body, both quoted verbatim.
- AC4: Source integrity: `GIT_OPTIONAL_LOCKS=0` rev-parse and status identical before and after; consumer path passed to no command other than those and the clone.
- AC5: Manual observation outcome recorded verbatim in the report.

## Checklist

1. `test/replay-consumer.ts` arg parsing, refusal, scratch setup, tar snapshot/restore: AC4 partial, AC1 setup.
2. Same file release build plus SSH-wrapper serve: AC1 setup.
3. Same file inventory plus owned-tree and commit assertions: AC1.
4. Same file baseline runner plus spec-write count: AC1.
5. Same file timing loop plus scenario JSON: AC1, AC2.
6. Same file refusal replays: AC1 (negative cases).
7. Same file adoption case: AC3.
8. Same file report writer plus stdout print: AC1, AC5.
9. `package.json` key `replay:factory-update`: AC1 entry point.
10. Acceptance run at 22c894bc9 plus manual observation, report copied to implementation report: AC1-AC5.

Docs affected: none. No agent or human doc changes in scope.

Credentials: none named by the design; no env check required.

Dependencies: none outstanding; snapshot-updater is merged.

## Verification

- V1: `bun run replay:factory-update -- "/home/ivan/Work/personal/Net Reach Consulting/All American Carpet Cleaning" 22c894bc9` exits 0 and prints a report path.
- V2: Report contains every AC1 field, AC3 verbatim quotes, AC5 verbatim outcome; medians meet AC2.
- V3: `GIT_OPTIONAL_LOCKS=0 git -C <consumer> rev-parse HEAD` and `status --porcelain -z` byte-identical before and after; grep the harness for consumer-path uses beyond the three allowed commands.
- V4: `bun run test:factory-update`, `bun run skills:typecheck`, `bun run hooks:parity`, `bun run contracts:verify` pass.
- V5: Leaf diff contains no path under the spec tree or `issues/`, no consumer data, no `.env` contents.

## Open limitation

- L1: The six 2026-07-28 paths are not pinned in prior artifacts; the implementer discovers and records them at runtime. If the stop list at 22c894bc9 does not contain six recognizable framework-owned edits from that date, the run stops and the report records the actual list for review instead of asserting containment.

## Conflicts noted for review

- N1: Brief refusal pattern `.env.*` literally matches `.env.example`, which is tracked at 22c894bc9 and ships in the release per snapshot-updater ownership. Design wins: `.env.example` is excluded (D6).
- N2: Brief cites the SSH wrapper at fixture-harness.ts:4-6,21-24, but live fixture-harness uses plain insteadOf; the SSH wrapper lives in transition-single.fixtures.ts. D4 follows the live pattern.
- N3: D9 assumed the old runner completes with confirm flags; measured false on this history (I7). AC1 unaffected: wall time and spec writes are recorded at halt.
- N4: Brief AC3 and design Q3 say "six 2026-07-28" paths in the adoption stop list; measured false (I8). AC3's "six" reads as five owned paths contained plus the consumer-owned sixth correctly excluded, with evidence; review judges.

## Implementation notes (2026-09-21)

- I1 refines D1: append the new file to the `skills:typecheck` file list in `package.json` alongside the `replay:factory-update` key, so the harness stays under the existing gate per repo convention (`run-fixtures.ts` is listed there).
- I2 refines D3/D4: the secret-name `ls-tree` (D6) runs in scratch after the `--no-checkout` clone, never with `-C <consumer>`, keeping D5's three-command limit on the consumer path.
- I3 refines D9: the baseline old runner is resolved from the scratch copy (`<scratch>/.claude/skills/admin-factory-update/scripts/run-factory-update.ts` at old-framework content), never via the harness `RUNNER_PATH` constant, per the snapshot-updater no-reuse precedent.
- I4 refines D11/D12: spawn via `node:child_process` `spawnSync` with `stdio ["ignore", "pipe", "pipe"]` (stdin closed, no TTY) and a 120 s timeout; time with `performance.now()`.
- I5 refines D15: "printed to stdout" means the full report content plus its path. Harness exit 0 only when every assertion passes; exit 1 names the failed assertion. Expected exit-1/2 codes of child runs are internal and never the harness exit on success.
- I6: the harness is dependency-free (node builtins plus git and bun subprocesses), matching the runner precedent; it needs no `node_modules` of its own.
- I7 refines D9 (measured 2026-09-21): the 5234db466 single-skill runner cannot complete on 22c894bc9 even with confirm flags: its merge yields modify/delete conflicts (174 paths) that its own `checkout --theirs` cannot resolve, exit 1 before any confirm-gated stage. Baseline records time-to-halt, exit code, and spec writes at halt, labeled `single-skill runner (halted, exit N)`. D1's updater-edit allowance covers the measured E2BIG commit-body failure (4590-path `-m` body exceeds MAX_ARG_STRLEN); fix is commit-body transport only (`-F` file), recorded in the report with its iteration.
- I8 refines D14 (measured 2026-09-22): exactly five framework-owned paths were committed on first-parent 2026-07-28 (all in the stop list); the sixth path edited that day is `wrangler.jsonc`, which is consumer-owned (absent from the release tree) and correctly excluded from the stop list. Adoption asserts the five owned paths in the stop list and commit body, plus `wrangler.jsonc` absent from the stop list and unchanged by `--overwrite`. Discovery must use range `git log --name-only` without a path filter: per-path `git log` without `--full-history` silently drops commits on this merge-heavy history.
