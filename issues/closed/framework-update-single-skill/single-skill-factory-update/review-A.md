# Review A: single-skill-factory-update

Base: `819b4bc6f29fd3080161a20baa854c0e7fc02811` — Reviewed head: `281c060bf` (one commit on the leaf branch). Debate off; no positions/rebuttal artifacts, as expected for `debate: no`.

## Verification evidence

- `AKROGON_BASE=819b4bc… bun run hooks:parity` — 17 pass, 0 fail (rerun by A).
- `bun run contracts:verify` — `contracts: ok`; only pre-existing `test-audit-backlink-portfolio` warnings (rerun by A).
- `bun run test:factory-update` — all 14 fixture files pass (rerun by A).
- `bun run skills:typecheck` — clean (rerun by A).
- `bun test --isolate ./.claude/hooks/tests` — 1498 pass, 0 fail, 101 files (rerun by A; covers the three repointed hook tests).
- `git status --porcelain` clean; no `issues/` edits in the diff; no AREA.md files in the diff.
- Folder surface matches criterion 1: `admin-pre-update-check/` gone; `admin-fetchmerge/` holds only the script forward; `admin-schema-sync/` and `admin-apply-framework-update/` hold only SKILL.md forwards with `forward_to`/`remove_after: one release`; both forwards are in `SCRIPT_LANE_SKILLS`, the two retired names removed.
- `release-publisher.ts` replicates `release-branch.yml` (temp `GIT_INDEX_FILE`, `read-tree`, `git rm --cached -- issues`, `write-tree`, `commit-tree` with prev+main parents).
- Docs (`orchestrator.md`, `commands.md`, `getting-started.md`, `llm-context.md`, `architecture.md`) name the retired skills only inside transition notes; `context-loading-coverage.md` regenerated.
- Report records both wall times (189ms structural, 116ms noop) and the forward removal condition (criterion 8).

## Findings

### Fix

**F1 — `major-schema` halt prints a rerun command that cannot resume the run.**
`run-factory-update.ts` `stageGates` prints `--major-decisions <json-path>` as the rerun for the `major-schema` halt, and SKILL.md prompt 4 documents the same command. But `checkResumeBinding` (runResume) requires at least one `<pre>:<upstream>` pair flag and `--major-decisions` carries none, so the printed command halts `paused-merge` when run verbatim. gates.fixtures.ts:69-73 encodes the dead end: decisions-only resume exits 2 with `paused-merge`, and only adding `--confirm-at-risk <pair>` proceeds. The design's stage contract requires each halt to print "the full rerun command with all answer flags accumulated so far" — the printed command is the operator's answer channel and it fails as printed. The second halt's printed command does work, so the operator self-corrects after one wasted invocation, but the documented/printed answer to one of the five required prompts is non-functional. Repair options: bind `--major-decisions` to the pair (e.g. `<pre>:<upstream>:<path>`, or treat it as satisfying the binding when `MERGE_HEAD` matches), or include a pair flag in the printed rerun and SKILL.md.

### Nits

**N1 — Report-only detection pins the current release ref.** `runNormal` enters `reportOnly` only when `refs/remotes/tamdomasource/release` still equals HEAD's second parent. If the release moved between the original merge and a `committed-report-failed` rerun, the rerun reports `noop` ("upstream is already an ancestor") and the missing report is never regenerated. Narrow edge (requires upstream motion between runs); manual report write is the workaround.

**N2 — Resumed-run report omits the preflight verdict.** `runResume`/`runCompat` call `renderReport` with `scan: null`, so the markdown report's `Preflight:` line is absent on resumed runs. D14 asks the report to record the preflight verdict; the verdict was emitted in the first run's output but is not durable in the report.

**N3 — Patch-lane doc assertion dropped vs plan D12.** Plan said `write-lane-reachability.test.ts` asserts the patch-lane doc and exact-SHA merge survive in the new skill text; the test now asserts `git merge --abort`/`MERGE_HEAD` instead. The `/.spec/patches/` lane is no longer documented in any user-facing skill (the lane itself remains tested via `decideSpecPath`). Minor doc-coverage regression relative to the plan.

**N4 — Spec-tree byte comparison covers only composed halting cases.** Criterion 5 says a fixture compares spec tree bytes before/after "each halting case"; `specSnapshot`/`diffTrees` appear only in composed.fixtures.ts (unbumped, reconcile-blocked, both replays). Per-stage halting fixtures (dirty, mutable-overlap, at-risk, not-determined, ignored-collision, commit-failed) assert no commit/no write but not spec bytes. The risk-relevant post-merge halts are covered; literal coverage is partial.

**N5 — Legacy-log migration re-roots only the new identity.** `legacyDir()` is `.spec/admin/logs/admin-factory-update`; old `.spec/admin/logs/admin-apply-framework-update/` logs are never migrated to the new identity. Consistent with "old logs are never rewritten," but D7's "legacy-log migration re-rooted" reads broader than implemented.

## Verdict

`fix` — F1 is a reproducible defect in the printed/documented resume contract for one of the five required prompts.

## Re-check after check.fix (round 1)

Reviewed repair diff `281c060bf..7e1add8db` only.

- F1 confirmed fixed: `checkResumeBinding` now accepts `--major-decisions` alone (it carries a path, not a pair, so it cannot mismatch; the paused merge pins pre:upstream). gates.fixtures.ts now asserts decisions-only resume exits 0/`done`. The printed `major-schema` rerun works verbatim.
- Bonus correction in the same diff: SKILL.md/commands.md now name the real `--check` verdicts (VERIFIED_CLEAR, LOCAL_DIVERGENCE, AT_RISK, NOT_DETERMINED), matching the `RiskVerdict` enum.
- No defect introduced by the repair: the binding still rejects mismatching pairs; a paused merge with no flags still halts `paused-merge` with `git merge --abort` recovery.
- Rerun after repair: `bun run test:factory-update` all 14 fixture files pass; `skills:typecheck` clean; `hooks:parity` 17/0; `contracts:verify` ok.
- N1–N5 stand as nits.

Verdict: `nits`.

## Merge evidence

- Rebase: `281c060bf`/`7e1add8db` rebased onto `origin/main` `fe45d4f0798d447d30f6fa5098c018f02c595d56` with no conflicts; resolved head `e193d6099` (repair) over `0d5f5c96c` (implementation). AKROGON_BASE refreshed to `fe45d4f0`.
- Checks on rebased head: `hooks:parity` 17/0; `contracts:verify` ok (pre-existing warnings only); `test_changed` (parity+contracts) ok; `hooks:selftest` 1538 pass/0 fail; `test:factory-update` all 14 fixture files pass.
- Lesson recorded: `learnings/history/2026-09-19-plan-assertion-swapped-when-property-removed.md` + LESSONS.md line (N3), left uncommitted for the operator.
