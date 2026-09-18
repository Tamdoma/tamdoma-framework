---
name: admin-factory-update
model: sonnet
effort: medium
description: |
  Single entry for framework updates. One program runs remotes repair, risk preflight, merge, candidate build, schema and reconcile gates, runtime apply, commit, and report with typed halts. Use --check for a read only verdict. Answer prompts with confirm flags, major decisions, origin or no origin. Rehearse reconciliation with reconcile dry run. Forwards remain for one release.
lane: script
user-invocable: true
argument-hint: "[--check] [--resume-paused-merge] [--confirm-*] [--major-decisions] [--origin|--no-origin]"
argument-kind: positional
paper-trail: /.spec/administration/logs/admin-factory-update/<date>-<pre12>-<upd12>.md
---

# Admin Factory Update

Single entry. One command runs all stages with typed halts. No other update skill is a step here.

## Command

```bash
bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts [--check] [--resume-paused-merge] [--confirm-at-risk <pre>:<upstream>] [--confirm-unbumped <pre>:<upstream>] [--confirm-minor <pre>:<upstream>] [--major-decisions <json-path>] [--origin <url>|--no-origin]
```

Stdout is JSON with stage, outcome, halt, and report. Exits are 0 done or noop, 2 halt, 3 committed report failed, 1 error. All git runs with explicit cwd. Remotes repair runs first and blocks push to the source remote.

## Prompts

Five prompts can pause the run. Each prints a halt key and a rerun command. Rerun with the named flag.

### 1. Committed only at risk

Halt key: `at-risk` at stage `preflight`, kind `answerable`. Rerun: `bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts --confirm-at-risk <pre>:<upstream>`. Use when the scan reports committed only overlap under `.claude` and no mutable overlap.

### 2. Unbumped schema

Halt key: `unbumped-schema` at stage `gates`, kind `answerable`. Rerun: `bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts --confirm-unbumped <pre>:<upstream>`. Use after review of the schema diff with no version bump.

### 3. Minor schema

Halt key: `minor-schema` at stage `gates`, kind `answerable`. Rerun: `bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts --confirm-minor <pre>:<upstream>`. Use after review of the minor bump diff.

### 4. Major schema

Halt key: `major-schema` at stage `gates`, kind `answerable`. Rerun: `bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts --major-decisions <json-path>`. Write migration decisions JSON first, then rerun with the path.

### 5. Origin

Halt key: `origin` at stage `remotes`, kind `answerable`. Rerun: `bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts --origin <your-project-url>` or with `--no-origin` to continue with no project origin. The framework repo is never accepted as origin.

## Check mode

```bash
bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts --check
```

Check prints a typed verdict for the current HEAD against the release ref and makes no writes. Verdicts are VERIFIED_CLEAR, LOCAL_DIVERGENCE, AT_RISK, or NOT_DETERMINED with at risk paths and indeterminate reason.

## Recovery per outcome

Done, exit 0: update complete. Report and reconcile log are written. Nothing to undo.

Noop, exit 0: upstream already merged or already an ancestor. Nothing to undo.

Halt, exit 2: stdout names stage, halt key, evidence, and recovery. Stderr repeats the rerun command. Pre merge halts made no write, so only rerun. Paused merge halts left MERGE_HEAD in place with runtime snapshot already restored, so run `git merge --abort` then rerun.

Committed report failed, exit 3: commit succeeded but report or log write failed. Rerun the same command to regenerate the missing report with no second commit.

Error, exit 1: structured stderr with error detail. Fix the cause and rerun.

## Rehearsal

Rehearse reconciliation without writes through the reconcile entry. It keeps a handoff version one CLI with dry run mode and rehearsal identity. Under dry run it performs no state write and no log move.

```bash
bun .claude/skills/admin-factory-update/scripts/reconcile.ts <handoff-json>
```

Set dry run true in the handoff to rehearse. The log path uses a rehearsal name so no live log is touched.

## Forwards for one release

Three forwards remain for one release for callers of the old chain. They are removed after known consumers update once. They are not steps of this skill.

The merge compat forward at `admin-fetchmerge/scripts/run-root-artifact-merge.ts` runs the update program with resume paused merge and propagates the exit code.

The `admin-schema-sync` entry and the `admin-apply-framework-update` entry are no-op forwards. Gates and runtime writes already ran inside the merge step. Each only names the report for the current HEAD and exits 0. Neither invokes the update program.
