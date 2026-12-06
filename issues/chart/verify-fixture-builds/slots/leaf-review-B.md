# Leaf review, slot B (as implementer)

Paths: `fw/` = /home/ivan/Work/infra/tamdoma/framework, `ak/` = /home/ivan/Work/infra/akrogon, `RVS` = fw/.claude/hooks/scripts/run-verify-stages.ts, `TT` = fw/issues/open/lean-tests/test-trim, `LOG` = fw/issues/open/lean-tests/kept-spines/walk-replay-fixture-trim/implementation/check-verify-1796503828136-2717368.log. Disagreements only. ✓ marks a line I read myself.

## verify-lane-ledger

- **G1 `AKROGON_RUN` is not a run id. Criterion 6 and the design's interface line cannot work.**
  - It is the admission token: `env.AKROGON_RUN = admission.token` (ak/src/run-check.ts:450 ✓). Akrogon reads it back as inherited admission (ak/src/admission.ts:325, :344).
  - `verify-runs.jsonl` rows hold `run`, `path` and `sha`, and no token. The join has no key.
  - A ledger that stores it keeps a live admission token on disk.
  - Fix: use `AKROGON_RUN` only as the "under akrogon" flag. The row stores the working directory and HEAD sha. The reader joins on `path`, which ends in `verify-<run>` (checked on row a497df3d ✓). Criterion 1 then reads "the worktree path and HEAD sha", not "the run".
- **G2 Missed consumer: akrogon needs two lines the runner path does not print.**
  - Today bun prints `<member> | Done in ...` and `<member> | Exited with code N` for each member (LOG ✓ for `Done in`).
  - The runner's lane path prints only child lines and `verify-lane <name> exit_code=N` (RVS:170-172 ✓, :216 ✓).
  - Akrogon names a failed script from `Exited with code` (ak/src/flaky.ts:61 ✓). Without it, a red member with no `(fail)` line scans as `(no test name)` (flaky.ts:135 ✓). That blocks the rerun (ak/src/verify.ts:796) and the main-red cover (verify.ts:436).
  - Members like that exist: `node .../hero-first-paint/run.js`, `bun .../run-fixtures.ts`, a guard failure, a crash.
  - The design line "adds no line that matches akrogon's failure ... patterns" forbids the fix.
  - Fix: the runner prints both lines per member as bun does. Add a criterion: a member that exits non-zero with no test line still leaves `<member> | Exited with code N` in the output.
- **G3 Runner tests would write to the real ledger and store. Lane-cache item 3 is misapplied.**
  - The runner's tests start the real runner with `{ ...process.env }` (fw/.claude/hooks/tests/run-with-root-state-guard.test.ts:542 ✓).
  - Under akrogon, `hooks:selftest` has `AKROGON_RUN` set, so a test-started runner meets "`AKROGON_RUN` is set".
  - "The runner alone passes the real path" does not stop it, because the caller is the runner.
  - Fix: every test that starts the runner sets `XDG_CACHE_HOME` and `XDG_STATE_HOME` to a temp dir. Add a criterion: the runner's own tests leave the real ledger and store unchanged.
- **G4 Missing blocked-by: `hook-cli-trim-area`.** The runner's lane tests sit in `run-with-root-state-guard.test.ts` (:617, :657 "without TAMDOMA_VERIFY_JOBS every parallel lane starts without waiting" ✓). That file is owned by `hook-cli-trim-area` (TT/hook-cli-trim-area/design.md:283 ✓), still at plan.synthesis. This leaf changes the default path and must edit it (G3 too). Fix: add the blocked-by and list the file under Owned surfaces.
- **G5 Criteria 1 and 7 cannot be met as written.**
  - "A run of the core stage ... starts every member" needs every core member, which is most of a full verify. Signpost 3a bans that.
  - Criterion 7's "same few small members" names no stage, and lane scripts belong to `verify-collapse`.
  - The existing runner tests show the way: a temp root with its own `package.json` scripts (same test file, :617-662 ✓).
  - Fix: prove criteria 1 and 7 on a fixture root with a few small members. The full-core evidence is the first land's own log, read after merge, and is not a criterion. Settle "how the runner learns which members are core" so a fixture stage qualifies: the stage is the one the inputs file names.
- **G6 The runner ships to client installs.**
  - The release build rewrites `framework:verify:cheap` token by token (fw/.claude/skills/admin-factory-update/scripts/release-build.ts:72-74 ✓), so these scripts ship.
  - Criterion 1 appends a row with "`AKROGON_RUN` or none". That writes into every client's home on each run. Signpost 4a's stated reason is to keep this off client sites.
  - Fix: no row, no record and no prediction without `AKROGON_RUN`. Proof runs set a temp XDG pair and a dummy value. Name `release-build.ts` as a consumer: the plan says whether the new cheap entry ships or is dropped like `test:stop-census`.
- **G7 Exclusions contradict Owned surfaces.** "No change to lane membership or lane scripts" against "its `package.json` script entry under `framework:verify:cheap`". A new cheap entry is a membership change. Fix: the exclusion covers core membership only. The wiring check from `verify-collapse` is a consumer that must learn the entry, not "Open for the plan".
- **G8 Three places I would have to guess.**
  - "Declared env allowlist": no names given, and akrogon's env holds per-run values (`TMPDIR`, `AKROGON_*`, `XDG_RUNTIME_DIR`) that would change every key. Fix: names sit in the inputs file per member, default none.
  - Criterion 3 "the run is a full `framework:verify`": the runner cannot see its caller, and this cites the `merge_checks` command (fw/issues/config.yaml). Fix: "a runner invocation that ran the cheap stage first and it exited 0".
  - Criterion 5 "a test file of a member": several members are `node run.js` or `bun script.ts` with no test file. Fix: "an entry file".

## emdash-shared-setup

- **H1 Criterion 2 "first-run and final" has no final outside akrogon.** The rerun step is akrogon's (ak/src/verify.ts:794-818). A paired lane run has none. Fix: compare first-run names and outcomes. For a name red on one side only, say how it is rerun (`bun run framework:rerun` with a names file), or drop "final".
- **H2 `fixture-install` as "Open for the plan" reaches outside the leaf.**
  - Its importers include `mpa-navigation/run.js`, `lead-trigger/run.js`, `version-migration/run.js` and `committed-site-env*.mjs`, which are `site-build-trim-area` folders, plus `.claude/hooks/tests/csp-spine.test.ts` and `fixture-install.test.ts` [grep].
  - A change there changes those consumers, and criterion 6 does not say whether it counts as a test helper.
  - Fix: exclude `_shared/libraries/fixture-install` and share at the `emdash-kit` call sites. Otherwise add blocked-by `site-build-trim-area` and `hook-lane-trim-area`.
- **H3 Criteria 3 to 5 are conditional, but the planner writes a test per criterion at plan time.** plan-issue: "A writes a test for each done-criterion no existing test or `checks` command already proves". No shared setup exists then. Fix: the design says criteria 3 to 5 apply only when the plan records a change, their proofs are recorded runs made in implement, and none gets a plan-time test.
- **H4 Criterion 1 reads as impossible: "before any code change" against a measurement that needs timing code.**
  - No helper logs phase times today, and `plan.md` is written in plan.synthesis, before any run.
  - Fix: the measurement uses scratch timing that is never committed and runs in implement. Its result and the minimum go into a dated `## Implementation notes` section of `plan.md`, which implement-issue allows before coding, committed before the first code commit.
- **H5 Criterion 2 "each affected lane" may be one giant group.** `verify-collapse` puts every browser, server and build test in one serial group (map-merged.md K1). Three runs each way of that group is the load 3a avoids. Fix: "the affected test files' own `bun test` invocation" when the member holds other areas.

## Most important

G1, G2 and G3. As drafted, the reader cannot join, a red member can lose its name in akrogon's scan, and the runner's own tests write into the real ledger.
