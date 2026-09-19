# Leaf merge record: single-skill-factory-update

Draft A: scratchpad brief.md/design.md (2026-09-18). Review B: slots/leaf-review-B.md (R1–R11). Merged by A. Lines below marked `(A)` kept from the draft, `(B)` changed on B's evidence, `(both)` changed jointly. Untagged lines are unchanged draft text. The untagged copy is the leaf contract under issues/open/.

# Brief: single-skill-factory-update

## What
`admin-factory-update` becomes the only framework-update skill. One entry script, `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`, performs the whole update in order and returns one typed result: remote repair, exact-SHA risk scan, `git merge --no-commit` of `tamdomasource/release`, restore of the consumer's `issues/` tree, protected root artifacts and lockfile, delta scan, schema version gates, workspace runtime-state reconciliation plan, application of approved runtime edits, one merge commit, one report. Operator prompts surface as typed halts that leave the merge paused; the operator answers by rerunning the script with the answer flag printed in the halt, bound to the exact pre-merge and upstream SHAs, and the rerun resumes at the gates without fetching again. (B) The folders `admin-pre-update-check`, `admin-fetchmerge`, `admin-schema-sync` and `admin-apply-framework-update` stop being skills; for one release each keeps only a forward so a consumer still running the old five-skill chain completes its next update by typing `/admin-factory-update` and nothing else. (B) A `--check` flag inspects HEAD against the already-fetched release ref and prints the risk verdict without touching remotes, refs or files. (B)

## Why
Five skills, two hand-typed git sequences and a forked handoff make the update slow and fragile. The merge is committed before the gates run, so a failure leaves a half-updated consumer that later reports "already up to date". Clean deletions from the release branch bypass the conflict list. The prose promises reconciliation the code does not do. Consumers behind main (seeds #30, #32) need one command that finishes or halts cleanly.

## Done-criteria
1. `.claude/skills/` has `admin-factory-update` as the only update skill. The four old folders contain nothing except the forwards named in the design: `admin-fetchmerge/scripts/run-root-artifact-merge.ts` and the two SKILL.md forwards `admin-schema-sync/SKILL.md` and `admin-apply-framework-update/SKILL.md`, each carrying frontmatter `forward_to: admin-factory-update` and `remove_after: one release`. The two SKILL.md forwards stay listed in `SCRIPT_LANE_SKILLS` and the hook enumerations as forwards for one release; `admin-pre-update-check` and `admin-fetchmerge` are removed from every enumeration. `bun run contracts:verify` and `bun run hooks:parity` pass. (B)
2. `bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts --check` prints a typed risk verdict for HEAD against `refs/remotes/tamdomasource/release`, performs no fetch and no remote repair, returns NOT_DETERMINED when that ref is absent, and leaves `git status --porcelain`, `git for-each-ref` and `git config --list --local` byte-identical. (B)
3. `bun run test:factory-update` passes and its fixtures run the composed command on disposable consumer repos with a locally published `release` ref built the way `.github/workflows/release-branch.yml` builds it, covering: clean update; already-current repeat with no commit; remote moved after analysis merges the analyzed SHA; committed-only overlap halts once for confirmation and proceeds on the bound answer; mutable overlap and missing merge base halt before merge; missing `release` ref halts naming the push instruction; an unstaged edit to a protected root or a tracked `issues/` file halts before merge (B); protected roots preserve consumer fields and the lockfile is regenerated once with lifecycle scripts disabled; a consumer that inherited `issues/` from an earlier main merge keeps that tree byte-identical and gets no upstream `issues/` additions; a consumer with no tracked `issues/` and one with only untracked `issues/` files update without error (B); an incoming tracked path colliding with an ignored local file halts before any overwrite and the local bytes are preserved (B); an unbumped-schema halt followed by a minor-diff halt is answered by two successive reruns, and the remote moving between those reruns changes nothing because the paused merge pins the upstream SHA (B); a schema decline and a live workspace leave no commit and no runtime write; a workspace that becomes live between planning and apply halts with no write (B); a completed workspace is untouched; a dormant workspace with a renamed skill and a renumbered blueprint gets body renames and a rebuilt remaining-phase table with the frontmatter diff limited to the four allowed fields (B); an ambiguous rename yields MANUAL ATTENTION and no write for that workspace while the update still completes (A); a failing commit restores runtime writes and leaves the merge paused (B); a failing report write after a successful commit is completed by a rerun that writes only the missing report and no second commit (B).
4. A fixture replays the previously installed chain's exact command sequence (old `admin-factory-update` SKILL.md steps, old `admin-fetchmerge` steps 2.1 to 2.7 with halt on non-zero exit, old `admin-schema-sync` and `admin-apply-framework-update` invocations) on a disposable consumer holding the pre-consolidation skill tree, merging the consolidated release, and completes with one commit and one report at the new identity; two more replays, one with a schema decline and one with a live workspace, halt in the paused pre-commit state before the old chain's commit and leave no runtime write. (both)
5. Every run ends in exactly one of: `noop`; `done`; `halt` before merge with nothing to undo; `halt` with a paused merge that `git status` shows, runtime writes already restored, and `git merge --abort` printed as the recovery; `committed-report-failed` with the commit in place, no paused merge, and the rerun command printed as the recovery. A fixture compares the spec tree bytes before and after each halting case. (B)
6. The package scripts `test:factory-update-delta-scan`, `test:schema-version-gate`, `test:pre-update-risk-scan`, `test:fetchmerge-root-artifacts`, `test:apply-framework-update-reconcile` are replaced by `test:factory-update`; `test:schema-version-bumps` is kept and repointed; `skills:typecheck` points at the moved scripts; `orchestrator.md`, `commands.md`, `getting-started.md`, `llm-context.md`, `architecture.md` name the deleted skills only in the transition note; the full hooks and skills suites pass. (B)
7. `admin-factory-update/SKILL.md` documents: the one command, the five prompts with their halt keys and rerun flags, `--check`, the recovery command per outcome, the rehearsal entry of `reconcile.ts`, and that the forwards exist for one release; it names no other admin update skill as a step. (B)
8. The implementation report records: wall time of a clean no-op update and of a structural update on the fixture consumer, and the removal condition for the forwards: after clinique-la-roya and the seeds reporter's checkout have each completed one update through the new skill, the operator files the follow-up that deletes the four folders and their enumeration entries. (B)

# Design: single-skill-factory-update

## Binding decisions, verbatim

### Runner shape (forks/runner-shape.md)
Q1 · Is the update one program with typed halts, or a SKILL.md step list that invokes several scripts?
Taken 2026-09-18 operator: `1a`. One entry script with typed halts, thin SKILL.md. Foreclosed: prose step list.

### Commit boundary (forks/commit-boundary.md)
Q2 · Do all gates run before the single merge commit, or does the merge commit first and the gates run after, as today?
Taken 2026-09-18 operator: `2a`. Every gate runs on the resolved candidate tree; one commit at the end; a halt leaves a paused merge, updater-owned runtime writes are restored on failure. Foreclosed: commit-then-gate.

### Consumer-owned trees (forks/consumer-owned-trees.md)
Q3 · Does the merge keep the consumer's entire pre-update `issues/` and spec trees, or only resolve conflicts in them as today?
Taken 2026-09-18 operator: `3a - the files need to be protected. Any more elegant way to do it?` Answer taken as A. Mechanism (both, B-checked): `.gitignore:3` ignores the spec tree and `origin/release` contains neither `.spec` nor `issues`. While the merge is paused, the runner runs `git checkout --no-overlay "$pre_merge_sha" -- issues`, so tracked deletions are restored and upstream additions removed; untracked files untouched; requires no mutable local changes under `issues/` before the update. The runner asserts the candidate merge changes nothing under the spec tree and halts otherwise. No merge driver, attributes or hook.

### Reconciliation contract (forks/reconciliation-contract.md)
Q4 · Does the workspace runtime-state reconciliation implement everything the current prose promises, in code, or keep only what the code does today?
Taken 2026-09-18 operator: `4a`. Full set-wide reconciliation plan in code, applied only when no workspace blocks; only unambiguous renames computed, everything else MANUAL ATTENTION. Foreclosed: body-renames-only with prose promises deleted.

### Operator prompts (forks/operator-prompts.md)
Q5 · Which operator prompts does the one skill keep?
Taken 2026-09-18 operator: `5a`. All five prompts stay: committed-only AT_RISK confirm, unbumped-schema confirm, minor show-diff confirm, major migration decisions, origin URL prompt with skip. Foreclosed: dropping minor confirm and the origin prompt.

### Entry points (forks/entry-points.md)
Q6 · Do the four helper skills disappear completely, with the divergence check exposed as a flag on the one skill?
Taken 2026-09-18 operator: `6a`. All four helper skill folders deleted; divergence check exposed as `admin-factory-update --check`; producer gate stays a package script under the one skill. Foreclosed: keeping any helper as a skill.

### Transition (forks/transition.md)
Q7 · How does a consumer still running the old five-skill updater get across to the one skill?
Taken 2026-09-18 operator: `7 - this has to be inside of one command,`. Taken as B: the operator types `/admin-factory-update` on an old consumer and nothing else. The release keeps forwards at every path the old chain touches after its `merge --no-commit`: `admin-fetchmerge/scripts/run-root-artifact-merge.ts`, `admin-factory-update/scripts/run-delta-scan.ts`, and the `admin-schema-sync` and `admin-apply-framework-update` SKILL.md entry points, each delegating to the consolidated code, for one release. A fixture runs the old wrapper's exact command sequence against the consolidated release on a disposable consumer, covering the paused pre-commit state. Removal of the forwards is a follow-up after known consumers have updated once. Foreclosed: a documented two-line bootstrap before running.

### Locks carried from the chart
- Merge ref is `tamdomasource/release`; `tamdomasource/main` is never merged; a missing `release` ref halts with the instruction to push framework main, never a fallback.
- The AT_RISK confirmation binds to one exact SHA pair passed as a rerun argument; nothing is persisted between runs.
- Unrelated histories (no merge base) stay NOT_DETERMINED and halt; onboarding is not added here.
- An existing `tamdomasource` fetch URL is verified against the canonical identity and a mismatch is reported, never fetched under the trusted name; push URL is set to `no_push://tamdomasource` on every run; origin handling as in old fetchmerge step 1.
- Any change under `.claude/skills/**` remains structural for the delta scan (conservative classification kept).
- Lockfile regenerated once, lifecycle scripts disabled.
- Legacy-log migration, exclusive log creation and dry-run semantics of the old reconcile core are kept as tested behavior under the new report identity; old logs are never rewritten.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: no auth or server paths exist; the "user-visible flow" is the operator running the command, exercised end to end by the fixture suite in criteria 3 and 4 on disposable consumer repos with artifacts (reports and git logs) under the fixture temp dir; every negative case in criterion 3 is a mandatory negative test; no secret is read or printed, `.env` is never staged; the leaf is agent-owned with no human prerequisite and no credential.

## Leaf architecture

### Owned surfaces
- `.claude/skills/admin-factory-update/SKILL.md` (rewritten, script lane; arguments: none, `--check`, or the answer flags below).
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (new entry), plus moved modules: `risk-scan.ts` (from run-risk-scan.ts), `root-artifact-merge.ts` (from run-root-artifact-merge.ts, unchanged logic), `delta-scan.ts`, `schema-version-check.ts`, `schema-producer-gate.ts`, `analyze-schema-versions.ts`, `reconcile.ts` (from run-reconcile.ts, extended per Q4, keeping its handoff-v1 CLI). (B)
- `.claude/skills/admin-factory-update/test/` with one fixtures file per stage plus `composed.fixtures.ts` (criteria 3, 4, 5) and a `release-publisher.ts` helper that builds a local `release` ref exactly as the workflow does (read-tree, rm issues, commit-tree with prev release and main as parents).
- Forwards, each with a one-line header naming the removal condition from brief criterion 8 (B): `admin-fetchmerge/scripts/run-root-artifact-merge.ts` runs `run-factory-update.ts --resume-paused-merge` (compat mode below); `admin-factory-update/scripts/run-delta-scan.ts` calls `delta-scan.ts` with the same arguments; `admin-schema-sync/SKILL.md` and `admin-apply-framework-update/SKILL.md` are script-lane skills whose only step prints that the gates and runtime writes already ran inside the merge step and names the report path for the current HEAD, exiting 0; they never invoke the runner. (both)
- `package.json` scripts and `skills:typecheck`; `.claude/workflow/scripts/contracts-verify.ts`; the four hook tests and docs named in brief criterion 6; `.claude/workflow/orchestrator.md`.

### Entry script contract
`run-factory-update.ts [--check] [--resume-paused-merge] [--confirm-at-risk <pre>:<upstream>] [--confirm-unbumped <pre>:<upstream>] [--confirm-minor <pre>:<upstream>] [--major-decisions <json-path>] [--origin <url>|--no-origin]` where `<pre>` is the pre-merge HEAD and `<upstream>` the resolved release SHA. (B)
Stdout: one JSON result `{ stage, outcome: "done" | "noop" | "halt" | "committed-report-failed", halt?: { kind, key, evidence, recovery }, report?: {...} }`. Exit 0 on done/noop, 2 on halt, 3 on committed-report-failed, 1 on error with structured stderr. (B)

Modes: (B)
- `--check`: stage 3 risk scan only, HEAD against `refs/remotes/tamdomasource/release` as already fetched; absent ref → NOT_DETERMINED verdict; no remote repair, fetch, ref or file write.
- Resume: when `MERGE_HEAD` exists and every answer flag given carries `<pre>:<upstream>` equal to `HEAD:MERGE_HEAD`, skip stages 1 to 4 and continue from stage 4b with the given answers; `MERGE_HEAD` present with no flags or a mismatching pair → halt `paused-merge` with recovery `git merge --abort`. Each halt prints the full rerun command carrying every answer flag already given plus the new one, so sequential prompts are answered by successive reruns and no fetch happens between them. Nothing is persisted.
- `--resume-paused-merge` (compat, used only by the old-path forward): requires `MERGE_HEAD`; runs stages 4a to 6 and writes the report; does not commit; the old chain's own commit at old fetchmerge SKILL.md:58 follows. Halts behave as in normal mode and leave the merge paused before the old commit.
- Report-only: HEAD is a merge commit whose second parent is the release SHA reached by this runner's tree and no report exists for `<pre12>-<upstream12>` → regenerate the report from `HEAD^1`:`HEAD` and the reconciliation log on disk, no merge, no commit. This is the recovery for `committed-report-failed`.

Stages in order:
1. remotes: repair per old fetchmerge step 1; origin absent and no `--origin`/`--no-origin` → halt `origin`.
2. fetch + resolve `tamdomasource/release` → `upstream_sha`; missing → halt `release-missing`. `upstream_sha` ancestor of HEAD with a report present for the pair → `noop`; ancestor with no report → report-only mode. (B)
3. preflight: for every path the updater overwrites (`.claude/**`, the five protected roots, the lockfile, tracked `issues/**`) require no staged and no unstaged difference from HEAD → halt `dirty` naming the paths (B); risk scan on `HEAD`:`upstream_sha` → NOT_DETERMINED or mutable overlap halt; committed-only AT_RISK → halt `at-risk` unless `--confirm-at-risk` matches this exact pair.
4a. merge: `git merge <upstream_sha> --allow-unrelated-histories --no-overwrite-ignore -X theirs --no-commit --no-ff`; an ignored-file collision reported by git → halt `ignored-collision` before any overwrite (B); partition unmerged paths as old fetchmerge step 2.5.
4b. candidate: `git checkout --no-overlay <pre_merge_sha> -- issues` only when `pre_merge_sha` or the index has entries under `issues/` (B); root-artifact connector and lockfile; `git add` the five protected roots, the lockfile and every path the partition resolved; assert `git diff --name-only --diff-filter=U` is empty → else halt `unresolved`; assert the candidate diff against `pre_merge_sha` touches nothing under the spec tree; `candidate_tree=$(git write-tree)`. (B)
5. gates on `pre_merge_sha` vs `candidate_tree`: delta scan (analyzers accept tree-ish endpoints); schema version check with unbumped, minor and major halts per Q5; reconciliation plan over every workspace state file, recording each file's byte hash. Blockers: live workspace with a stale reference, unparseable state, a phase index/name mismatch that name remap cannot resolve, a reset or revision block whose `phases_remaining` would become empty or drop the current phase. Any blocker anywhere in the set → halt with the set-wide list and no runtime write. MANUAL ATTENTION rows (ambiguous or removed reference on a dormant workspace) are reported, never written, and do not block. (both)
6. apply: revalidate HEAD equals `pre_merge_sha`, `git write-tree` equals `candidate_tree`, and every workspace state file still matches its recorded hash → else halt `changed-under-us` with no write (B); snapshot every file the plan touches; write the plan; on any failure restore the snapshot and halt `apply-failed`.
7. commit once (`git commit --no-edit`); on failure restore the snapshot and halt `commit-failed` with the merge still paused (B); then run the legacy-log migration and write the report and log at `/.spec/administration/logs/admin-factory-update/<date>-<pre12>-<upstream12>.md`, exclusive create; a failure here → `committed-report-failed` with the report-only rerun as recovery. (B)

Reconciliation field allowlist (B): writes to a state file are limited to renamed skill references in the body, the remaining-phases table in the body, and the frontmatter fields `last_updated`, `framework_update_applied`, `phase_reset.phases_remaining`, `revision.phases_remaining`, written by field replacement so every other line stays byte-identical. `phase`, `current_phase_index`, `active_agent`, `workflow_state`, deliverables, checkpoint and resume fields and completed phase entries are never changed. Completed workspaces are never opened for writing. Unambiguous rename means exactly one old name maps to exactly one new name in the skill tree diff; anything else is ambiguous.

Rehearsal and log semantics (B): `reconcile.ts` keeps its handoff-v1 CLI with `dry_run`, the `-rehearsal` and `-no-mutations` identities and the legacy-log migration, now rooted at the `admin-factory-update` log folder; that CLI is the executable entry for a rehearsal against an explicit `pre:post` pair and performs no state write or log move under `dry_run`. The runner calls the module with `dry_run` false only. A halting run writes no log; `done` writes exactly one; report-only writes the one missing log; existing logs are never rewritten.

Recovery printed with every outcome: pre-merge halt → nothing to undo; paused-merge halt → `git merge --abort` (runtime snapshot already restored); `committed-report-failed` → rerun `run-factory-update.ts`. (B)

### Held disagreement (B, R11)
B holds that forwarding the old paths cannot make the old chain obey the pre-commit gate lock, because the old fetchmerge commits at SKILL.md:58 before the old wrapper reaches schema and reconciliation. Resolution carried into this design: the only forward that executes anything is the pre-commit one, and it runs every gate and the runtime writes in compat mode before returning, so the old chain's commit sees a fully gated candidate; the later SKILL.md forwards execute nothing. B's remaining concern is that an old-chain operator may commit despite a non-zero exit from the forward; the criterion 4 fixtures replay the old prose with halt on non-zero exit as that prose states, and the transition note in SKILL.md tells an old-chain operator to abort a paused merge before rerunning. No operator exception was requested.

### Exclusions
- No change to the ours/theirs partition rules, the root-artifact connector's resolution rules, or the release-branch workflow.
- No data migration of schemas beyond the existing version gates.
- No onboarding of unrelated-history consumers.
- No edits under `issues/` on the leaf branch; chart and issue records live in the registered checkout only.
- No full-update dry run; rehearsal exists only for reconciliation through `reconcile.ts`. (B)

### Dependencies
None. The release branch exists (pushed 2026-09-18).
