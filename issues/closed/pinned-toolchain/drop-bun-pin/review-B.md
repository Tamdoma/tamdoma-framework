# Review B: drop-bun-pin

Date: 2026-11-12. Phase: check.review. Verdict: **fix**.

Base: `25b9ba5ad3f090dc8980720babc44c53b1b164c1`.
Reviewed head: `55d7bcd955ba19c62a60a08c1473514fba50550c`.
Reviewed the whole diff, brief, locked design, plan, implementation report and affected live contracts. Initial review conducted independently, without reading A's review.

## Fixes

### F1: The new factory-update fixture requires the caller's origin/release

Location: `.claude/skills/admin-factory-update/test/bun-pin-drop.fixtures.ts:62-67`.

Real source: `bun run test:factory-update` automatically imports this new fixture through `run-fixtures.ts`. Framework consumers use `tamdomasource/release` (`run-factory-update.ts:13-14`), while their `origin` is their own repository. A normal local clone of this reviewed worktree also has no `refs/remotes/origin/release` because cloning does not copy the source's remote-tracking refs.

Trace: the fixture calls `git ls-remote WORKTREE_ROOT refs/remotes/origin/release`, receives no advertised SHA, and throws at line 65 before any install or update. This makes the existing factory-update suite fail for these checkouts, and therefore also fails its caller `framework:verify:rest-b`. The fixture is shipped to consumers because `release-build.ts` drops only `issues/` and the release workflow.

Reproduction: cloned the actual reviewed head with `git clone -q --no-hardlinks <worktree> <scratch>/checkout`, confirmed the clone has no `origin/release`, then ran the unchanged fixture there with system Bun 1.4.4. No fabricated input or product edit. The kept result is:

`check b-fresh-clone: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/pinned-toolchain/drop-bun-pin/implementation/check-b-fresh-clone-1794485521668-650163.log`

Read back with `akrogon log`. It reports `fresh-clone origin/release: ''` followed by `error: no published release advertised by the worktree`. The entire scratch checkout and nested fixture directories were removed by the enclosing temporary-directory context, including on failure.

Gap: the new criterion-3 proof regresses the real factory-update test entry point by depending on developer-checkout ref state. Use the recorded historical release as a reproducible broken starting state without requiring the caller's `origin/release`, then demonstrate the fixture passes from a clean clone as well as the planned consumer proof. Keep the real manifest, lock, placeholder and ffmpeg assertions.

## Verification evidence

Existing logs below were read through `akrogon log`; no required suite was rerun without a change or missing evidence. All green proofs postdate the latest changes to their tests, harness and product inputs.

| Criterion | Kept evidence under implementation/ | Judgment |
|---|---|---|
| C1: frozen install removes project Bun | `check-c1-install-1794485255106-567100.log`, exit 0; base red `check-c1-install-red-1794485134885-543496.log` | Manifest/lock remove Bun and all `@oven/bun-*` entries. Current worktree also has neither Bun path. |
| C1: cheap lane | `check-cheap-1794485284442-567468.log`, exit 0; verify receipt `e07ccffe-9395-49b8-9738-be0dac50a510` at reviewed head, setup 0 and cheap 0, log `check-cheap-1794485393993-635001.log` | Configured check passed through `akrogon verify`. No pin command remains. |
| C2: running-runtime stall repro | `check-c2-repro-1794485257771-567204.log`, exit 0; `check-hooks-selftest-1794485351080-577411.log`, exit 0 | Single repro passes on Bun 1.4.4. Full selftest records the same named repro and 5047 pass, 0 fail. Repro body is unchanged and still spawns `process.execPath`. Missing-file red read in `check-c2-repro-red-missing-1794485159542-546899.log`. |
| C3: broken consumer update | `check-c3-consumer-1794485367464-633931.log`, exit 0, `bun-pin-drop-ok`; base red `check-c3-consumer-red4-1794485125365-541231.log`, exit 1 | Fixture asserts the old placeholder and missing ffmpeg, actual update, absent Bun paths, installed ffmpeg and working `bun run ... --check`. Green proves the planned worktree scenario but does not clear F1. |
| D6: renderer check uses PATH Bun | `check-d6-render-1794485258216-567279.log`, exit 0; before red `check-d6-render-red3-1794485148631-545252.log` | PATH replacement has a real source: the leaf removes the old executable path. |

Proof commands match the plan. No planned test was skipped, filtered or disabled by this diff, and no proof-command correction is claimed. The new fresh-clone failure has a direct cause in this diff, so the unrelated-red retry/known-red rule does not apply.

The changed harness raises git's output buffer without changing existing assertions. The earlier `check-c3-consumer-red3-1794485088793-537686.log` records a real release-tree `ls-tree` failure through `ownedFiles`, supporting the cited change.

No paid or authorized live mutations were launched. Existing runs are local plus public downloads, consistent with the plan's no-grant classification. B's one additional run is local and performs no registry or binary download because it fails before installation. No count bound or operator action applies.

## Test-Change trailers

All trailers in base..HEAD, listed by commit and judged against their cited source:

- `1dedc71949`: `.claude/skills/admin-factory-update/test/fixture-harness.ts` cites the real release-tree `ls-tree` ENOBUFS failure through `ownedFiles`. Supported by the kept red3 log and the shared helper's call path.
- `1dedc71949`: `.claude/skills/dev-render-satellite/test/render-pinned-runtime.test.ts` cites removal of `node_modules/.bin/bun` and PATH resolution. Supported by criterion 1, plan D6 and the red/green renderer logs.
- `90748cd21`: `.claude/skills/admin-factory-update/test/fixture-harness.ts` repeats the same ENOBUFS source. This is an empty citation-only commit, not another test change.
- `55d7bcd955`: `.claude/hooks/tests/verify-bun-pin.test.ts` cites deletion of the pin and its checker under design Q3/3a. Deleting these obsolete assertions is authorized.
- `55d7bcd955`: `.claude/hooks/tests/bun-runtime-pin.test.ts` cites deletion of the revision expectation while retaining the stall repro under design Q3/3a. Diff confirms this.

Checked against the installed akrogon `src/test-files.ts` path rule. The fixture is new and needs no old-expectation citation. No changed existing test file lacks a supported trailer.

## Documentation and scope

Opened `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/hooks/README.md` and `.claude/skills/admin-factory-update/SKILL.md`. No documented behavior changed. No AREA.md is changed or deleted in this diff, and no live documentation pointer names the removed checker. The package script definitions are updated with the removal. Engines and static-binary trust entries remain as the locked design requires.

No Nits or operator actions. No code edits or commits during review.

## check.repair — 2026-11-12

Read both initial reviews against unchanged head `55d7bcd955ba19c62a60a08c1473514fba50550c`. A records no Fixes. B's F1 remains the only Fix. The prior fresh-clone reproduction remains current evidence, so it was not repeated. No code changes, commits or new proof runs in this pass.

### Handed to A

- **F1:** Correct criterion 3's fixture expectation that the running checkout advertises the broken starting release under `refs/remotes/origin/release`. This changes the proof's release input/setup, not product behavior, and falls under check.repair's exception for “any correction of a test expectation.” Preserve the actual historical release manifest/lock and every before/after assertion. Existing tools are `bun-pin-drop.fixtures.ts`, `fixture-harness.ts`, `publishRelease` and `runRunnerWithGenesis`; add the clean-clone case demonstrated by `check-b-fresh-clone-1794485521668-650163.log`, then rerun the planned `c3-consumer` proof after the fixture's latest change and record the equivalent starting state and results in the implementation report.

No missing proof machinery, unmerged dependency, operator action or B-owned Fix remains. Request `check.fix` for A's proof correction. Earlier criterion-1/2 proofs remain valid because their inputs have not changed. No verification is required for this handoff under the check.repair rule.

## check.review re-check — 2026-11-12

Verdict: **ready**. F1 resolved. No new Fixes, Nits or operator actions.

Prior reviewed base/head: `25b9ba5ad3f090dc8980720babc44c53b1b164c1` / `55d7bcd955ba19c62a60a08c1473514fba50550c`.
Handed-off and reviewed base/head: `25b9ba5ad3f090dc8980720babc44c53b1b164c1` / `1ade05db399bd8f8ab51cea4b91dcb5ec1dc5f3a`.

Computed `git range-diff` between those two ranges through run-check. All three previously reviewed commits are unchanged; only repair commit `1ade05db39` is added. Reviewed that commit's complete diff, confined to `bun-pin-drop.fixtures.ts`.

`check b-repair-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pinned-toolchain/drop-bun-pin/implementation/check-b-repair-range-diff-1794485886845-686573.log`

Read the kept log through `akrogon log`. The report's refresh was a no-op, with no changed base, conflict resolution or main commit to review.

F1 repair replaces the ambient `origin/release` lookup/fetch with the exact historical release SHA already recorded in plan D7/D8: `16d679d841006c0f235cd8fa9ad7a153f105e2e9`. Confirmed the object is a commit and an ancestor of the current `origin/release`, whose history consumers fetch through `tamdomasource`. Every broken-state, install, update, package-absence, ffmpeg, check-command and commit/marker assertion is unchanged. The new input therefore preserves criterion 3's outcome and removes the missing-ref failure reproduced on the prior head.

Current proof evidence, all read through `akrogon log`:

- `check-c3-consumer-f1-1794485780856-664876.log`, exit 0, `bun-pin-drop-ok`: planned fixture command passes after the repair.
- `check-f1-fresh-clone-1794485805509-665845.log`, exit 0, `bun-pin-drop-ok`: same fixture passes inside a fresh clone without `origin/release`, matching B's prior red setup.
- Verify receipt `8642003f-0411-489e-9146-2d6cac8d51c9` at reviewed head: setup 0 and cheap 0, with `check-cheap-1794485841018-667618.log` read back. No blocked or known-red command.

The commit predates both repaired proof runs. Criteria 1/2 and renderer proof inputs are unchanged, so their previously reviewed green evidence stands. No proof command was replaced, test disabled or acceptance assertion weakened. The report records the old release lookup, replacement SHA, reason, identical assertions and both current runs. No new deliberate-break run is needed for this input correction: B's existing fresh-clone red and A's matching green prove the repaired failure, while the prior criterion-3 product red remains applicable.

Repair trailer reviewed: `Test-Change: .claude/skills/admin-factory-update/test/bun-pin-drop.fixtures.ts drop-bun-pin review F1: test:factory-update (glob runner) fails in any checkout without origin/release — reproduced by B on a real fresh clone (check-b-fresh-clone-1794485521668-650163.log); the release input switches from remote-ref discovery to the recorded SHA 16d679d841 verified by cat-file.` Supported by the actual prior reproduction and the unchanged acceptance assertions.

Reopened `admin-factory-update/SKILL.md`; no documented behavior changed. No AREA.md or lesson file is in the repair diff. No reusable Nit remains to record. No code edits, commits, paid launches or live mutations in this re-check. Worktree clean at the reviewed head.
