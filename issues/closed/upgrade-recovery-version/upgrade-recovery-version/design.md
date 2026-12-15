# Design: upgrade-recovery-version

## Binding decisions, verbatim

### upgrade-serving-version (issues/chart/reachable-lessons/forks/upgrade-serving-version.md)

A's pick under Full autopilot, 2026-12-13, not operator words: H0. Q2 is moot.

Reason: the field is wrong and has no reader, and the documented rollback never needs it. Deleting it removes the wrong copy of the rule instead of adding a validated copy and a new pre-freeze Cloudflare read. Decided by signposts 2a ("Can we use less code than needed, and can we actually remove redundant code") and the evidence above. Rejected: H1 (correct, but adds a halt and a read for a value nothing uses), H2 (a new shared module for no reader), H3 (touches the shared client launch and join rely on), and T1-T3 (only matter if the field stays; T3 brings back the frozen-site trap 4a avoids). No trap from the taken signposts returns.

The Destination's #1063 sentence is rewritten to match: the recovery point no longer holds a deployment id under a version name.

### split (issues/chart/reachable-lessons/forks/split.md)

A's pick under Full autopilot, 2026-12-13, not operator words: P1. Each report has its own owner and closes on its own land. Decided by the evidence (no dependency, no shared file) and the standing value of speed. Rejected: P2 (ties two closes together and puts a report on a leaf that does not fix it), P3 (one review across two unrelated surfaces).

### Excluded

`lint-orphan-rule` (L1, S1, C1) belongs to the `lint-orphan-expressions` issue and does not apply here.

/home/ivan/.akrogon/releases/29d8ed949d363deadeb54bd5583edf64b57cdc7d/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Proof order: criterion 2 is the kept test "recovery point saves the recorded bookmark and the uploaded export holds the recorded SQL" in `.claude/skills/dev-build-emdash/test/upgrade.test.ts`, which already catches a lost bookmark or export, adding nothing. Criterion 1 is a recorded run through `akrogon run-check`. The harness pieces in `upgrade.test.ts` (`newRunHarness`, `captureCode`, `gateClient`) are file-local and importing the file registers its suite, so the run uses a throwaway copy of `upgrade.test.ts` kept outside the worktree (the leaf folder or a temp directory), never committed, with its relative imports rewritten to the leaf worktree's absolute paths and one appended case run alone (`bun test <copy> -t <case name>`, working directory the worktree). The case calls `newRunHarness({ decisions: { bump: "no-go" }, commitSha: BUMP_COMMIT })` (without a changed `commitSha` the run exits `UPGRADE_BUMP_NO_CHANGE` before the decision), wraps the harness client's `listDeployments` to count calls, confirms `captureCode(...)` returns `UPGRADE_NO_GO`, and prints the saved record's `recovery` keys, its `active_worker_version` value and the call count. Base: keys include `active_worker_version` equal to `deploy-1` (the harness fake's deployment id), one call. Head: keys exactly `bookmark`, `export_key`, `collections`, zero calls. Both quoted. The no-op path adds `pre_bump_head` later by design and is not this run.
- Keep rule: no new kept assertion about an absent key (no consumer needs the key absent; chart rebuttal `upgrade-serving-version-rebuttal-1`). The removal is visible in the diff.
- Lesson: `learnings/LESSONS.md:118` still governs the fleet backup and launch paths, which keep reading `versions[].version_id`. This leaf removes one site and does not stop the lesson on every path, so it keeps the line and history file unchanged.

## Leaf architecture

- Owned surface: `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts` (`newestDeployment`, `recoveryPoint`), plus `.claude/skills/dev-build-emdash/test/upgrade.test.ts` only where a fake or helper becomes dead because of the removal.
- Change: delete `newestDeployment`. In `recoveryPoint`, delete the `listDeployments` call and return `{ bookmark, export_key: exportKey, collections }`.
- Consumers of the changed state: the run record's `recovery` object is saved by `saveRecord` and mirrored to the bucket. `upgrade-record.schema.json` types `recovery` as any object, so the schema needs no change. Readers of `record.recovery` in `run-upgrade.ts` read `pre_bump_head` (resume and bump bookkeeping) and `bookmark` (DB restore), never `active_worker_version`. Charting grep found no other reader under `.claude`.
- `getClient(ctx)` stays: other steps use it. Open for the plan: whether the `listDeployments` fake in `upgrade.test.ts` becomes unused and can go, given the `CfRestClient` type the harness satisfies.
- Exclusions: the fleet backup (`admin-emdash-fleet`), launch (`launch-core.ts`) and join (`deploy-core.ts`) deployment reads are correct and untouched. Old upgrade records in the backup bucket are not rewritten. No schema change. No change to `learnings/`.
- Charting fact: `bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts` is 28 pass, 0 fail on main `3a145c8fd0` (fork `## Charting proofs`).
