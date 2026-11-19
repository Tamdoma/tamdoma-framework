# Review B: verify-history-free

Date: 2026-11-18. Phase: check.review. Verdict: **fix**.

Base: `5c72519c8c6264d62744ebcd7a1896833bbf0377`.
Reviewed head: `00a43368317ecee623fd192e4d4ce2abc19db5b1`.
Initial blind review. No peer review read, no code edits or commits.

## Fixes

### F1: The consumer proof retains access to the producer's framework history

Location: `.claude/hooks/tests/verify-history-free.test.ts:58-75,112-117`.

Source: criterion 1's real `bun run test:satellite-content` invocation. The
historical failure in #690 came from `finding-records.test.ts` computing
`REPO_ROOT` from `import.meta.dir` and reading the base table with git there.
The new scratch links `.claude/skills` to the producer checkout. Bun resolves
the test module to the producer's physical path, so that same computation
still selects the producer repo, which has the framework objects.

Observed trace: `Bun.resolveSync` from a scratch with the reviewed directory
link resolves the real finding-records test to this leaf worktree. Replaying
the historical caller's root calculation and git read succeeds there
(132213 characters); the identical read against the scratch site commit
fails with the original missing-path error. This directly contradicts plan
D8 and the condition trace's claim that any retained framework history read
would fail in the nested suite.

Consequence today: the green consumer run does not establish criterion 1's
history isolation or catch the original finding-records regression. Its
snapshot also commits directory links instead of the required framework
files. The existing full-suite green result cannot prove that boundary.

Required repair: materialize the exercised framework source as real files
inside the scratch repo, commit that tree over the site-only origin, and
rerun the planned consumer proof. Demonstrate that the historical
finding-records read fails in that scratch rather than escaping to producer
history. Dependency links can remain where they cannot redirect repository
root discovery.

Evidence: `check review-b-boundary-and-pairs: 0 implementation/check-review-b-boundary-and-pairs-1795035143879-3461475.log`.

### F2: Running verification in an installed consumer overwrites its real release marker

Location: `.claude/hooks/tests/verify-history-free.test.ts:68-69,95`.

Source: an installed consumer, whose regular `.claude/installed-release` is
written by the updater, running the documented `bun run framework:verify`.
Its core stage runs `hooks:selftest`, which discovers this new test. In
that consumer, `materializeFramework` links the existing marker into the
scratch. `writeFileSync` at line 95 follows that link and overwrites the
consumer's original marker with forty zeroes.

Reproduction executed `materializeFramework` extracted unchanged from the
reviewed head against a temporary installed-consumer source. The scratch
marker was a symlink, and writing its fixture marker changed the source
marker from its prior SHA to `0000000000000000000000000000000000000000`.
Only disposable files were modified.

Consequence today: ordinary verification corrupts installed-release state.
`loadReleaseTrees` and the updater subsequently try to resolve the zero SHA
as the installed tree. The scratch gate also sees a symlink instead of a
regular marker, so the new consumer test fails in its intended deployment.
This violates criterion 1's installed-consumer scenario and test isolation.

Required repair: keep the installed source marker out of scratch links and
create a separate regular marker there. Verify the source marker remains
byte-identical when the consumer proof runs with an existing marker.

Evidence: `check review-b-marker-isolation: 0 implementation/check-review-b-marker-isolation-1795035184738-3483864.log`.

## Verification and contract audit

- Read brief, design, plan, implementation report, reference index, affected
  area entry points, updater skill, fixture-network README, and
  `.claude/docs/getting-started.md` verification/update contract. No agent
  or user documentation needs a changed invocation. The gate's inserted
  consumer skip is documented in its source and plan. No AREA.md changed.
- Gate inspection confirms unchanged argument validation, explicit flag
  precedence, trimmed env precedence, a content-blind regular-file probe,
  skip before origin/HEAD, and unchanged remaining resolution. Existing
  malformed/missing/non-file and unbumped-schema fixtures cover criteria
  2-3. No finding against the product gate.
- Read back implementation's current-head logs with `akrogon log`:
  `check-schema-gate-fixtures-1795034870936-3222268.log` (28 cases),
  `check-consumer-verify-1795034917714-3231203.log` (2 pass),
  `check-satellite-content-1795034963546-3285851.log` (926 pass), and
  `check-cheap-1795034999525-3343058.log` (configured cheap check green).
  These follow the latest test/helper changes. Commands match the plan and
  no changed runner skips, filters or disables a planned test. No full
  rerun was needed to review the unchanged head. The report mistakenly
  says cheap includes hooks:selftest, but the separate consumer proof was
  actually run, so that statement adds no independent blocking gap.
- Independently compared every fixture generation and judgment tuple,
  including page slug, position, session_id and tool_use_id, with
  `c660cdb05e`: site-1 45, site-2 66, site-3 63, site-4 122, total 296
  identical. Every URL hostname in these fixtures ends in `.example`.
  Evidence is the boundary-and-pairs log above, read back with `akrogon log`.
- Criterion 4 retains working-tree manifest validation and committed
  id-bearing inputs, asserts a positive population, and deliberately
  deletes a judgment session_id to exercise refusal. Criterion 5 directly
  checks both live tables without git. No additional defect found there.
- No model-choice or live/paid proof, grant, operator action, or lesson
  retirement is involved. All review scratch files were automatically
  removed. The first two review probes (`review-b-history-boundary` and
  `review-b-manifest-pairs`) produced empty logs because the runner does
  not forward heredoc stdin; they are not evidence and were superseded by
  the complete boundary-and-pairs invocation using `python3 -c`.

## Test-Change trailers

Read `src/test-files.ts` from the installed akrogon source. Commit
`b3e30d14b4e280aba249a10e4cd845323e22d2a1` has these trailers in the
final trailer block, covering all five changed pre-existing test paths:

- `.claude/skills/admin-factory-update/test/schema-gate.fixtures.ts`:
  brief criteria 2-3, marker and precedence cases. Valid cited outcome.
- `.claude/skills/write-satellite-content/test/content-batch-cleanup.test.ts`:
  brief item 3, delete cleanup proof with removed replay machinery. Valid.
- `.claude/skills/write-satellite-content/test/content-batch-replay.ts`:
  brief item 3, delete historical replay machinery. Valid.
- `.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts`:
  brief items 3-4, committed fixtures replace historical reads and delete
  the base/head equality proof. Valid cited outcome.
- `.claude/skills/write-satellite-content/test/finding-records.test.ts`:
  brief items 1,5, remove historical table pin and keep retired-code checks.
  Valid cited outcome.

Judged deletions together against the brief and binding design. These are
explicitly requested retired historical proofs. Newly added tests and
fixtures need no trailer for a changed old file. Product commit
`00a43368317ecee623fd192e4d4ce2abc19db5b1` changes no test path.

## Disposition

Request check.repair for F1 and F2. No Nits or Operator actions.

## 2026-11-18 check.repair

Input head: `00a43368317ecee623fd192e4d4ce2abc19db5b1`.
Repair head: `980f24492a8d69e0ae5ba9f80c7e4cb7ae5edf80`.
Read both reviews, brief, design, plan, report and current skill references.
A has no Fixes. Its grammar Nit is not a reusable mechanism and remains
deferred. No Operator actions or covered launches.

### F2 repaired

- Reproduction commit `245bb0d0a4a403c4a9c407c1ff68a0dbc224ac37` adds
  one test through the actual materializer using a temporary installed
  consumer whose source marker already exists. The materializer now takes
  its source explicitly so this test never changes the real checkout.
  The test writes the scratch marker, verifies the source bytes are
  unchanged, and verifies the scratch marker is a regular file.
- Fix commit `980f24492a8d69e0ae5ba9f80c7e4cb7ae5edf80` omits
  `installed-release` from the `.claude` child links. The existing caller
  then creates its own regular scratch marker, with no link to the source.
  Both existing proof cases use that same caller. No expectations changed.
- Both commits carry a `Test-Change` trailer for the changed existing test
  path, citing F2's real installed-consumer verification action.
- The reproduction failed before the fix: expected the source's forty
  ones, received forty zeroes. It passed after the fix with both isolation
  assertions. All temporary source and scratch files are removed in
  `finally`, including on the expected red run.

Kept evidence, all read back with `akrogon log`:

- `check repair-b-marker-red: 1 implementation/check-repair-b-marker-red-1795035328572-3533545.log`.
- `check repair-b-marker-green: 0 implementation/check-repair-b-marker-green-1795035341653-3534598.log`.
- `check repair-b-consumer-proof: 0 implementation/check-repair-b-consumer-proof-1795035377426-3535477.log`.
  Exact planned command: `bun test --isolate ./.claude/hooks/tests/verify-history-free.test.ts`.
  On the committed repair head: 3 pass, 0 fail, including the two original
  proof cases B did not write and the new reproduction. Nested satellite
  suite took 26.73 seconds. This establishes F2's repair, but does not clear
  F1's separately demonstrated history escape.
- `check repair-b-hooks-typecheck: 0 implementation/check-repair-b-hooks-typecheck-1795035358885-3535539.log`.
  Command: `bun run hooks:typecheck` on the committed repair head.

Ran the configured locked install first. No gate, manifest fixture,
satellite test, config or lockfile changed, so criteria 2-5 keep their
earlier evidence. The nested satellite suite also ran after this helper
change. No merge_checks or akrogon verify run: this pass requests check.fix,
not merge. Worktree is clean. Background proof terminals were removed.

### Handed to A

- F1: criterion 1 still lacks a genuinely isolated consumer case. The
  existing `bun test` runner, Git snapshot commands and temporary repo
  setup can provide it. This meets check.repair's exception for a criterion
  whose proof lacks a case using existing tools. A must replace plan D8's
  linked source setup with real framework files, preserve F2's separate
  marker, show the original history read fails against that scratch, and
  rerun the unchanged planned consumer command. No new proof machinery,
  locked design change, live action or operator permission is needed.

Disposition: F2 repaired, F1 open. Request check.fix for A's criterion-1
proof correction. No other Fix or Operator action remains.

## 2026-11-18 check.review after check.fix

Verdict: **ready**. F1 and F2 resolved. No new Fixes, Nits or Operator actions.

Prior reviewed base/head:
`5c72519c8c6264d62744ebcd7a1896833bbf0377` /
`00a43368317ecee623fd192e4d4ce2abc19db5b1`.
B's repair handoff head: `980f24492a8d69e0ae5ba9f80c7e4cb7ae5edf80`.
Refreshed base/reviewed head:
`0b8ae046ae8be815e8fdb85345c837b95f0be1b0` /
`27f33ab9cc5f9d71df296850ed0482b3a6e6c66a`.

Computed both range comparisons, not relying on the report's rebase claim:

- `git range-diff 5c72519c8..00a433683 0b8ae046a..27f33ab9c`:
  both original commits unchanged; four repair commits added.
  `check review-b-final-range: 0 implementation/check-review-b-final-range-1795038637350-1078775.log`.
- `git range-diff 5c72519c8..980f24492 0b8ae046a..27f33ab9c`:
  all four pre-handoff commits unchanged; only A's F1 repair and timeout
  adjustment added. No conflict resolutions to review.
  `check review-b-repair-range: 0 implementation/check-review-b-repair-range-1795038549766-1065515.log`.

Reviewed the added/changed repair work only, excluding main's commits.
Both range logs were read back with `akrogon log`.

### Finding disposition

- F1 resolved by `e7836746c`: framework files are copied into the scratch
  instead of linked. The source marker remains excluded; node_modules is
  the only intentionally created directory link. Both original criterion-1
  test cases still run, with added checks for the site-only merge-base and
  unavailable historical framework paths. Plan's Implementation notes
  explicitly supersede D8's incorrect linked-tree assumption. The planned
  consumer command and locked product invocation are unchanged, so no
  proof-command replacement is being accepted.
- Independently exercised the reviewed materializer on the actual
  finding-records test module. Bun resolved that module inside the scratch;
  its historical import.meta.dir-rooted repo calculation selected that
  scratch; the original git read failed there with exit 128. This is the
  previously missing distinction from a git command given scratch cwd
  directly. Source marker bytes also remained unchanged. All temporary
  files were removed.
  `check review-b-copied-module-root: 0 implementation/check-review-b-copied-module-root-1795038615694-1074637.log`,
  read back with `akrogon log`.
- F2 remains resolved: the source-marker exclusion and reproduction test
  survive both rebases unchanged, and the new full consumer run passes its
  source-byte and regular-file assertions.
- `27f33ab9c` changes only one existing test's timeout from Bun's default
  5 seconds to 30 seconds. The kept red consumer log names that exact
  subprocess-heavy phase-close test timing out at 5022 ms; all its
  behavior assertions remain unchanged. Accepted as a repair to the
  observed proof failure, not disabled coverage or a changed outcome.

### Evidence freshness and trailers

Read the final proof logs with `akrogon log`:

- `check consumer-verify: 0 implementation/check-consumer-verify-1795038392482-980896.log`:
  3 pass, 0 fail, 26 assertions, 37.16 seconds, after the latest helper and
  timeout edits on `27f33ab9c`. Includes the real-file scratch's satellite
  suite, marker isolation and all four gate-skip invocations.
- `check satellite-content: 0 implementation/check-satellite-content-1795038424562-996976.log`:
  926 pass, 0 fail, 8509 assertions after those same edits.
- `check schema-gate-fixtures: 0 implementation/check-schema-gate-fixtures-1795038425529-1007671.log`:
  all 28 fixture assertions execute. This capture uses Bun's test loader
  for the top-level fixture module and reports zero registered Bun tests;
  the module's checks execute and print their individual results. The
  unchanged gate/fixture code also retains its earlier direct-script proof.
- Current-head configured verification is green. Verified run record
  `66fcf7aa-26d2-4304-971e-05b5061519b5` binds base `0b8ae046a`, head
  `27f33ab9c` and `bun run framework:verify:cheap`; status is 0 and the
  output ends `verify leaf 27f33ab9cc5f9d71df296850ed0482b3a6e6c66a: green`.
  Kept check: `implementation/check-cheap-1795038492735-1037843.log`.
  No known-red cover or blocked criterion is being accepted.

Rechecked the test-file path rule and trailers. The original five trailers
remain unchanged and retain the initial review's judgment. B's two repair
trailers were already judged above and replay unchanged. Added trailers:

- `e7836746c`: `.claude/hooks/tests/verify-history-free.test.ts`, citing
  review-B F1's demonstrated linked-root escape. Valid source and repair.
- `27f33ab9c`: `.claude/skills/write-satellite-content/test/phase-close.test.ts`,
  citing the real 5-second consumer-proof timeout. The kept red supports
  that source; only runtime allowance changes, with every assertion kept.

No planned case, runner prerequisite or assertion is skipped or removed.
Reopened getting-started's verification/update contract and the hooks area
entry point. No documented user invocation changes. No AREA.md changed.
No paid/live activity or lesson retirement in the repair. No reusable Nit
held. Worktree clean; no code edits, commits or unnecessary suite reruns
during recheck. Request merge.
