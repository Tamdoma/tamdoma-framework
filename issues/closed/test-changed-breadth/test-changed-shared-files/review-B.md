# Review B

Date: 2026-10-13
Base: `92b9f313162b73f26b369313bebe09d8449ab2c9`
Reviewed head: `0a2058f338decebe8863e578fd9d722aa5da78bb`
Verdict: **fix**

Read brief, plan, design, implementation report, workflow AREA and reference index before reviewing the whole diff. Debate is disabled, so there are no B position/rebuttal artifacts. No peer review was read. No code was edited or committed.

## F1 — Fix: unresolved point reads lose their subtree

Location: `test-changed-reads.ts:347-353`, `concatRes`, generated paths map.

The resolver converts an unresolved point-read argument into `punder`, then puts its directory prefix into `files`, without a trailing slash. Selection matches that key only as an exact path. Empty-prefix `punder` is dropped entirely. This contradicts D2 and brief criterion 2: computed reads must widen to everything under their root, or the repository.

Real source: `package.json` runs `test:journey-diffusion`, whose `scripts/test/diffusion-scorer.test.ts:16-27,108` reads the committed calibration snapshot and tribe codebook through `join(import.meta.dir, relativePath,)`. The trailing empty join argument becomes UNKNOWN, so even these literal paths are widened internally, then narrowed to exact directory keys by the point-read handling. The resolver records `.claude/skills/_shared/libraries/diffusion-curve-method` and its `calibration-reference` directory, but neither actual file for this leaf.

Live proof at the reviewed head, using the real manifest, ownership and committed map with `selectionForChanges`:

```text
changed: .claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md
selectedCount: 42
journeySelected: false
changed: .claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/calibration-snapshot.json
selectedCount: 42
journeySelected: false
```

Consequence today: editing either file omits the test that reads it. Other directory readers account for the change, so the select-all fallback does not rescue it. The generated check accepts the same faulty resolver output.

Independent criterion-2 probe in a temporary repository: `reader.ts` reads `fs.readFileSync(path.join("shared", filename), "utf8")` with an unresolved filename, while `other.ts` reads `shared/a.json`. Both have unrelated ownership folders. `computeReadSets` returns reader files `[reader.ts, shared]`, no directories, and `repoAll:false`. `expectedPathMap` lists `shared:[reader]` and `shared/a.json:[other]`. `checkPathsFile` returns `[]`. Changing `shared/a.json` selects only `other`. The temporary repository was removed in `finally`.

Repair: preserve subtree coverage for unresolved point reads, preserve repoAll for an unresolved repository prefix, correctly handle trailing argument commas, and regenerate the map/ownership. Retain exact-path handling for fully resolved point reads. Add proof that the criterion-2 scenario selects the reader, not just that a directory string appears in its set. The existing unresolvable-root test permits an exact directory in `files`, so it does not catch this failure.

## F2 — Fix: directory skips are not checked against descendant reads

Location: `test-changed-reads.ts:1012-1017`, `coveredBy`.

Source is the directory skip configuration explicitly supported by D1/D5 and criterion 1. `checkPathsFile` asks whether a read root covers the skip key. For a directory skip, it must also reject read roots inside the skipped directory. With the same computed sets and correct generated map from the F1 probe, adding `skip:["shared/"]` returns `[]`, although `other` explicitly reads `shared/a.json`.

Consequence: the blocking cheap reference check accepts a skip-listed directory containing files read by non-always leaves. This violates criterion 1's required rejection of a skip path read by a leaf. The current selector also unions the file map, so this finding does not claim the current map alone suppresses that reader. The broken contract is the checker accepting an invalid skip entry.

Repair: check overlap in both directions between skip subtrees and read roots. Add a criterion-1 directory-skip proof. The existing skip violation test checks only a file path, so it misses this case.

## F3 — Fix: package delta walks callees instead of callers

Location: `run-test-changed.ts:149-150`, plan D4.

Brief criterion 3 requires the edited script and scripts reaching it. D4 instead specifies `reachableScriptNames(scripts, editedKey)`, which walks scripts the edited key invokes. Implementation follows D4 but fails the brief's caller requirement.

Criterion-3 probe:

```text
framework:verify = bun run caller
framework:verify:fast = echo fast
caller = bun runner.ts && bun run helper
helper before = bun helper.ts
helper after = bun helper.ts --strict
packageScriptsDelta(before, after, false)
=> {"selectAll":false,"names":["helper"]}
```

`caller` is a non-composition leaf that reaches `helper`, but is omitted. Consequence: a scripts-only edit skips the caller's own setup/checks even though the required outcome includes that caller. This is a named done-criterion failure, not a claim about an unsupported hypothetical requirement.

Repair requires A to correct D4 and implement reverse reachability over leaves, with proof for a non-composition caller. The current package edit test has no caller edge, so it cannot catch this failure.

## Verification and scope

- Ran setup under the repository install lock: `bun install --frozen-lockfile --backend=copyfile`, exit 0.
- Reran the planned command `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` at the reviewed head: 22 pass, 0 fail, 130 assertions. The three targeted probes above demonstrate gaps in those passing assertions.
- Computed real read sets and inspected directory entries stored as files. Checked actual selector output for the two real diffusion inputs above.
- Reviewed recorded check logs/report. Cheap and selftest have reported current-head green evidence. The report attributes test_changed to `cd2cf9257+`, before the resolver repair, selector repair and test corrections. This is not current-head evidence for the final changed-check behavior. Repair must run all configured checks and criterion proofs at its final head, as required by check.repair.
- No red runner command occurred during this review. No base comparison was needed.
- `test:changed-reads` is wired through cheap, not only merge. Merge composition outside cheap remains unchanged. No AREA.md changed. No lessons were removed.
- The changed selector's header documents its new selection behavior. The workflow AREA/reference index has no additional description of test:changed to update.
- No operator actions. No deferred Nits.

## Test-Change trailers in base..HEAD

1. `1aa82e837199532cc83f2322900d1c7c7129cf6d`: `.claude/workflow/scripts/run-test-changed.test.ts` adds nine criteria-driven cases and fixtures. Valid source: the leaf's six criteria and recorded missing-machinery failures. Existing assertions were not removed.
2. `4adf8093ead7fa36a6fc371025b93934bec26bdf`: `.claude/workflow/scripts/run-test-changed.test.ts` removes `fast:leaf` instead of the still-invoked `test:suite-pages`. Valid source: the real fixture run reached select-all but failed with exit 127 because the deleted script remained in core. The correction preserves the intended removed-key/select-all assertion.
3. `0a2058f338decebe8863e578fd9d722aa5da78bb`: `.claude/hooks/tests/verify-aliases.test.ts` adds `test:changed-reads` to fastBaseline. Valid source: criterion 5 deliberately changes the executable cheap composition. This asserts command membership, which is a literal contract.

These are all trailers in the reviewed range. Both modified existing test paths match the installed akrogon `src/test-files.ts` rule. No other changed pre-existing test file lacks a trailer.

## check.repair — 2026-10-13 — slot B

Repair started at reviewed head `0a2058f338decebe8863e578fd9d722aa5da78bb`. Both initial reviews were read. No operator actions exist. Each repaired Fix has its own reproduction commit and fix commit.

### Repaired findings

1. **A F1:** reproduction `141d1ca5b`, fix `92d1e1b9e`. The regression covers direct repository-root reads, a deferred function read bound by its caller, and subprocess path arguments. Before: `repoAll` expected true, received false, exit 1. After: 1 pass, 3 assertions, exit 0. `record` now preserves `pbound` as repoAll, deferred reads retain it, and subprocess scanning records it. Function declarations are excluded from call-site domains because they otherwise add an invalid pseudo-call and discard the real caller binding. Regenerated ownership/map. The whole planned suite at this fix: 23 pass, 0 fail. Reference check: ok.
2. **B F1:** reproduction `25320eac4`, fix `1d46f3440`. Before: changing the shared file selected `[test:scan-all,test:suite-workers]`, omitting the computed reader `test:suite-pages`, exit 1. After: the computed reader is selected, and a resolved trailing-comma join records the exact file without a subtree. Targeted proof: 1 pass, 4 assertions, exit 0. Unresolved point reads now widen to their directory subtree; an empty repository prefix becomes repoAll. Join scanning ignores the absent argument after a trailing comma. Regenerated ownership/map, adding required always owners for newly visible repoAll reads. Whole planned suite: 24 pass, 0 fail. Reference check: ok after regeneration.
3. **B F2:** reproduction `6142d4dfd`, fix `e72345917`. Before: skipping a directory containing the pages leaf entry returned no violations, exit 1. After: both directory spellings, with and without trailing slash, reject the descendant read. Targeted proof: 1 pass, 2 assertions, exit 0. The checker now tests both read-root coverage and read roots descending from the skip key.

Each reproduction commit has a Test-Change trailer citing its review finding/source. Existing test expectations were unchanged.

### Real-input verification

At `e72345917`, the real selector selects `test:journey-diffusion` for both the tribe codebook and calibration snapshot. Each change selects 101 leaves. Ownership has 97 always entries and the map has 136 keys. The wider sets are the conservative result required by D2, rather than dropping unresolved reads.

`bun test ./.claude/workflow/scripts/run-test-changed.test.ts` at `e72345917`: **25 pass, 0 fail, 139 assertions**. This includes skip selection/rejection, shared selection/staleness/computed roots, existing package edit/removal cases, checksums cases, cheap wiring, and the frozen 27-range replay limit. Criterion 3's additional caller outcome remains unresolved under B F3 below.

### Handed to A

- **B F3:** plan D4 specifies forward reachability, contradicting brief criterion 3's requirement to select scripts reaching the edited key. A must correct D4, implement caller selection, and add its reproduction proof. B has not edited plan/design or implemented this plan correction.

### Configured checks

Running the three exact configured check bodies at `e72345917`, through `akrogon run-check` with setup and own-modules guards. Each runner requires argv after `--`; preliminary name-only invocations rejected usage before any check started. No merge check was run. Final results and log paths follow below.

- `test_changed`: exit 0, final-head log `implementation/check-test_changed-1791851426032-1369325.log`.
- `cheap`: exit 0, final-head log `implementation/check-cheap-1791851434547-1369324.log`.
- `selftest` first run: exit 1, 3731 pass / 1 fail, log `implementation/check-selftest-1791851299061-1369323.log`. `gitCommitOnly: commits only the listed files, returns sha` failed with an existing temporary `.git/index.lock` after the preceding intentional 1ms timeout test. No changed file or plausible change affects that test/helper. The checkout guard also detected concurrent `test_changed` browser outputs in four `.temp/homepage-variant-process/rendered-variant-review` directories. The comparison record `comparison-B-selftest.json` was written before the single retry. The other checks finished green, then their newly created directories and untracked Python bytecode were removed. Retrying the identical selftest command, arguments, cwd and whole-folder scope once, with the same runner/setup/environment and no concurrent changed-test writer.
- `git diff --check 92b9f313...HEAD`: exit 0.

Selftest retry: **exit 0, 3732 pass, 0 fail, 256 files**, log `implementation/check-selftest-1791851571256-1699505.log`. Both initial failing units pass on retry. The comparison is **inconsistent**, with no base run and no known-red claim. Its unit verdicts are unverified against a counterpart because the green retry correctly stops comparison before a base run. All three configured checks therefore have final-head green results, with the selftest inconsistency retained explicitly.

Final repair head: `e7234591721e20dc4d6ffeb3f6baffb94708be23`. Worktree status is clean. No temporary helpers remain. Routing to `check.fix` for A's B F3 plan correction. The leaf is not ready for merge until that criterion-3 outcome is repaired and verified.

## check.review re-check — 2026-10-13 — slot B

Base: `92b9f313162b73f26b369313bebe09d8449ab2c9`
Prior initial reviewed head: `0a2058f338decebe8863e578fd9d722aa5da78bb`
B repair handoff: `e7234591721e20dc4d6ffeb3f6baffb94708be23`
Reviewed head: `d09a6f323f6fd3d36db9597d9adc1625ebd13cc5`
Verdict: **ready**

Reused the completed B repair review/proof for `0a2058f33..e72345917` above, and inspected A's two new commits in `e72345917..d09a6f323`. No branch refresh or base movement occurred, as recorded in the check.fix report. No range-diff or rejected-merge replay is required.

**B F3 resolved:** plan D4 now specifies caller reachability. `reacherScriptNames` builds the reverse bun-run graph and traverses it with a visited set, including the edited key itself. `packageScriptsDelta` intersects those reachers with the verify leaves. The original F3 probe now returns `{"selectAll":false,"names":["helper","caller"]}`. A cyclic graph probe terminates and returns all three reachers `[a,b,c]`.

The changed package fixture establishes the caller edge in its committed base before editing only the callee. Its old caller-exclusion assertion is replaced by inclusion because the fixture now has that explicit edge, as required by criterion 3. The report records the red reproduction before the fix and green proof afterward. Commit `157d5ffe1a3f4c9ec0d2ef1530333a84dab378c8` has the required Test-Change trailer for `.claude/workflow/scripts/run-test-changed.test.ts`, citing B F3. That path matches the previously inspected installed `src/test-files.ts` rule. No planned test was disabled, filtered, removed or bypassed.

Earlier findings **A F1, B F1 and B F2 remain resolved** by B's repairs and current passing regressions. No new blocking defect was found in the repair diff. No B Nits or operator actions remain.

Verification at the reviewed head:

- Reran the exact planned command `bun test ./.claude/workflow/scripts/run-test-changed.test.ts`: **25 pass, 0 fail, 140 assertions**, including the updated caller scenario and frozen replay bound.
- Inspected A's current-head check logs and report: cheap exit 0, with `test:changed-reads: ok` and the exact reviewed SHA in schema proof, log `implementation/check-cheap-1791852338184-1779815.log`; selftest exit 0, **3732 pass / 0 fail**, log `implementation/check-selftest-1791852422109-1782032.log`; test_changed exit 0, all 138 leaves through core, log `implementation/check-test_changed-1791852659673-1841196.log`.
- `git diff --check e72345917..HEAD`: exit 0. Worktree status is clean.

No implementation mutation or commit was made during this re-check. Routing to merge.

## merge — 2026-10-13 — slot B

Attempt: `5ca1ccfa-c2fb-4412-97c5-a298303e1b3e`
Batch base: `92b9f313162b73f26b369313bebe09d8449ab2c9`
Top: `d09a6f323f6fd3d36db9597d9adc1625ebd13cc5`
Carried members: none.

HEAD matches the applied top and worktree status was clean. Config refreshed AKROGON_BASE to the batch base. No fetch, rebase or commit was performed. All checks (`test_changed`, `selftest`, `cheap`) are named in merge_covers, so the filtered merge run contains only the configured `verify` merge check.

Exact check: `akrogon run-check --name verify -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''flock /home/ivan/.akrogon/framework-tests.lock bun run framework:verify'\'''`.

Merge check **exit 0** on the recorded top. Log: `implementation/check-verify-1791854889420-2206278.log`. Cheap, selftest and core ran through the full configured verifier. No red comparison or advisory failure occurred.

The first `merged --check` rejected test-created untracked Python bytecode under `.claude/skills/test-audit-backlink-portfolio/scripts/__pycache__/`. Removed that generated directory only; HEAD and tested code are unchanged, and worktree status is clean. Repeating the merge gate with the same attempt. Read completion owner's `test-changed-breadth/ISSUE.md` and its sole leaf brief for the completion notice.

`merged --check --attempt 5ca1ccfa-c2fb-4412-97c5-a298303e1b3e` returned **ok**, recording the tested top and accepting its Test-Change trailers. Proceeding with the command-owned push and completion.
