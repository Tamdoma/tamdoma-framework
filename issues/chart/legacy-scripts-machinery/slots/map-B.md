# Map B — legacy-scripts-machinery

## Seed verification

| Seed | Verdict | Evidence |
|---|---|---|
| `issues/.scripts` is the old lifecycle machinery | Confirmed | 42 top-level entries, own `package.json`/`bun.lock`/`node_modules` (130M total, 2.6M source). Subdirs: `lifecycle/` (77 files), `quality/`, `verification/`, `merge-finalize/`, `check-overlap/`. |
| Root `package.json` still references it | Confirmed | `docs:audit-drift` (`package.json:11`), `quality:maintainer`/`quality:maintainer:diff` (`:90-91`), `issues:pull-init-payload` (`:8`), `framework:verify:core` chains `docs:audit-drift` + `docs:classify-merge` + `bun issues/.scripts/lifecycle.ts --self-test` (`:86`). |
| Hook tests import from it | Confirmed | `.claude/hooks/tests/merge-docs-scripts.test.ts:4,7` imports `auditReferenceIndexDriftFromInputs`, `buildWorktreeAuditPlan`, `parseWorktreeList`, `selectWorktreeRoot`, `DiffEntry` from `audit-reference-index-drift` and `classifyIssueRoot`, `classifyIssueRootEntry`, `classifyRootSeed`, `issuePlanCandidates`, `parseDeliverablePaths`, `DeliverableProof` from `classify-merged-issue-roots`. 30 tests pass; run by `hooks:selftest` glob; listed in `.claude/hooks/checksums.json`. |
| Workflow script imports from it | Confirmed | `.claude/workflow/scripts/classify-merge-for-docs-review.ts:5` imports `DiffEntry` **type only** from `audit-reference-index-drift`. Self-test passes; real run works (`bun classify-merge-for-docs-review.ts HEAD~1 HEAD` returns `{trigger:false,reasons:[]}`). |
| Docs reference it | Confirmed | `docs/reference-index.md:12` ("Issues lifecycle: phase model, worktrees and merge scripts, start at `issues/.scripts/lifecycle.ts`"), `.claude/docs/framework-overview.md:540` ("registered Root Artifacts `issues/.scripts/lifecycle.ts` and `issues/config.yaml` may be imported/read as durable lifecycle law"), `.claude/workflow/AREA.md:8` (`issues:pull-init-payload` pulls `issues/.scripts/` from upstream payload). |
| `.gitattributes` references it | Confirmed | `.gitattributes:2` (`issues/.scripts/*.ts text eol=lf`). |
| `issues/config.legacy.yaml` points at it | Confirmed | `issues/config.legacy.yaml:2` (`scripts_dir: issues/.scripts`), `:40` (`issues/.scripts/lifecycle.ts` in grounding index). Old-format config; `grounding.index` points at `.claude/docs/reference-index.md` which no longer exists. |
| akrogon covers the lifecycle jobs | Confirmed | `akrogon` installed at `/home/ivan/.local/bin/akrogon`, source `/home/ivan/Work/infra/akrogon/src/`. Commands: `install|init|config|phase|next|pull|park|unpark|sync|status`. `phase.ts` handles `merged` terminal state, merge-base ancestor checks, worktree add. `next.ts:231-255` creates worktrees under `worktree_root`. `park.ts` moves between `issues/open` and `issues/parked`. `phase.ts:69-101` moves completed issues to `issues/closed`. |
| akrogon does NOT cover drift audit / quality maintainer / merge-docs classification | Confirmed | No `docs`, `drift`, `reference`, `quality`, `maintainer` commands in akrogon source. `akrogon.yaml` = `issues_repo: Tamdoma/tamdoma-framework` only. |
| `issues/config.yaml` is now akrogon format | Confirmed | Has `worktree_root`, lacks `issues_root`/`scripts_dir`/`branch_prefix`. All `.scripts` code calls `readConfig` → `parseIssuesConfig` which throws `Expected issues/config.yaml.issues_root to be a string`. |
| `lifecycle.ts --self-test` is RED on main | Confirmed | Exits 1: "expected recursive-yaml-alias to classify as malformed, got unsupported-future". `framework:verify:core` is currently RED. |
| `docs:audit-drift` real run is broken | Confirmed | `--self-test` passes (fixture config only); real run fails on config parse. The drift-audit job (reference-index row coverage of changed paths) has no akrogon equivalent. |
| `quality:maintainer` is broken | Confirmed | Fails identically on config parse. Already dead on main. |
| `merge-branch`/`merge-finalize`/`create-worktree`/`prune-worktree`/`resolve-worktree` have no live callers | Confirmed | Only references are in `check-merge-recipe-coverage.ts` fixture strings and `merge-docs-scripts.test.ts` test strings. No live code calls them. |
| `issues/worktrees/state-authority` is a stale worktree | Confirmed | `git worktree list` shows it at `3f9dc807d [state-authority]`; contains its own `akrogon.yaml`, `issues/`, `node_modules`. Not managed by akrogon (akrogon creates under `worktree_root`, not `issues/worktrees`). |
| `issues/continuity` is a stale handoff doc | Confirmed | `issues/continuity/ISSUE-MASTER-HANDOFF.md` is a 2026-08-25 session handoff. Referenced only by `.scripts` code (`verification-freshness.ts:59`, `auto-commit-if-dirty.ts:32-33,71-72,122-123`) and `skill-dependencies.yaml` (redirect-continuity output paths, unrelated). No live surface reads it. |
| `issues/history` is a pre-akrogon migration archive | Confirmed | `issues/history/README.md` is empty; subdirs `leaf-migration`, `learnings-2026-09-08`, `reported-completions`, `satellite-producer-contracts`, `satellite-render-fidelity`. No live references. |
| `issues/closed` is akrogon-managed | Confirmed | `phase.ts:69-101` moves completed issues here. Contains `content-authoring`, `design-system-gates`, `domain-adoption-route`, `fetchmerge-lockfile-recovery`, `hook-ergonomics`, `hooks-selftest-green`, `hook-test-consolidation`, `network-config-load-gate`, `portal-integration-bridge`, `reconcile-recovery-contract`. |
| `issues/parked` is empty | Confirmed | `ls issues/parked/` returns nothing. |
| `pull-init-issues-payload.ts` calls installed `init-issues` skill | Confirmed | `.claude/workflow/scripts/pull-init-issues-payload.ts:8` calls `~/.claude/skills/init-issues/scripts/sync-payload.ts`. That skill exists (`~/.claude/skills/init-issues/SKILL.md`). The repo has no `init-issues` skill source. |
| `check-merge-recipe-coverage.ts` checks installed `merge-issue` skill | Confirmed | `check-merge-recipe-coverage.ts:26,306,312` checks `merge-branch.ts`/`merge workflow` recipe coverage against fixture transcripts. Self-test passes. The installed `merge-issue` skill (`~/.claude/skills/merge-issue/SKILL.md`) is akrogon-era, no `.scripts` calls. |
| `issues/.scripts/package.json` has stale `bin.akrogon` | Confirmed | Points at `reconciler/akrogon.ts` which does not exist. |

## Jobs still performed by `.scripts`

| Job | Status | akrogon covers? | Live surface covers? |
|---|---|---|---|
| `lifecycle.ts --self-test` | RED on main | No | No — `framework:verify:core` is red because of it |
| `docs:audit-drift` (real run) | Broken (config parse) | No | No — the only reference-index drift audit |
| `docs:audit-drift --self-test` | Green (fixture) | No | No — but self-test is what verify runs |
| `quality:maintainer` | Broken (config parse) | No | No — already dead |
| `docs:classify-merge` | Green | No | No — but only needs `DiffEntry` type |
| `merge-branch`/`merge-finalize`/`create-worktree`/`prune-worktree`/`resolve-worktree` | Dead code | Yes (akrogon `phase`/`next`) | No live callers |
| `status-read`/`status-write`/`status-migrate`/`status-record`/`status-verdict` | Dead code | Yes (akrogon `phase`/`status`) | No live callers |
| `seed-deferred`/`merge-hold`/`ledger-dispatch-add`/`dependency-set`/`budget-check`/`token-report`/`token-rollup`/`decisions-merge`/`reconcile-merge`/`open-block`/`resolve-block`/`preflight-block`/`pause-flag-path`/`resolve`/`resolve-bootstrap`/`record-artifact`/`retire-artifact`/`grounding-manifest`/`ledger-child-add` | Dead code | Partially (akrogon `phase`/`next`/`park`/`unpark`) | No live callers |

## Material forks

**MF1: What to do with `framework:verify:core`'s `lifecycle.ts --self-test` step.**
- O1: Remove the step. `lifecycle.ts` is dead code; its self-test is red and tests nothing live.
- O2: Fix the self-test. Keeps a test for dead code.
- O3: Replace with an akrogon self-test. akrogon has no `--self-test` flag.
- **Recommend O1.** The step tests dead code and blocks verify. Remove it; if akrogon needs a self-test, that's an akrogon feature request.

**MF2: What to do with `docs:audit-drift`.**
- O1: Delete it. The real run is broken; the self-test tests fixture config only. No live surface calls it.
- O2: Re-home it. Move `audit-reference-index-drift.ts` + `reference-index-change-classifier.ts` to `.claude/workflow/scripts/` or a new `docs/` script, fix the config read to use akrogon format or a standalone config, wire into `framework:verify` or the merge-issue skill.
- O3: Keep it in `.scripts` but fix config. Perpetuates the legacy path.
- **Recommend O2.** The drift audit is the only job with no akrogon or live-surface equivalent. It checks that `docs/reference-index.md` rows cover changed paths — a real guard. Re-home the two files, fix config to read `akrogon.yaml` or a standalone `docs/audit-config.yaml`, wire into `framework:verify` as a real check (not just self-test).

**MF3: What to do with `docs:classify-merge`.**
- O1: Delete it. Only a self-test; no live caller.
- O2: Re-home `DiffEntry` type and keep the script. The script works; it just needs the type import fixed.
- O3: Move the whole thing to akrogon. akrogon doesn't do docs classification.
- **Recommend O2.** Re-declare `DiffEntry` locally in `classify-merge-for-docs-review.ts` (it's a 5-field interface), delete the `.scripts` import. Keep the script — it's the only merge-docs classifier and the merge-issue skill may need it.

**MF4: What to do with `quality:maintainer`.**
- O1: Delete it. Already broken; no akrogon equivalent; the quality gates it ran (format/typecheck/lint/architecture/knip/jscpd/dependency-cruiser) are either covered by `framework:verify` or dead.
- O2: Re-home the quality gates. Some gates (dependency-cruiser, jscpd) may still be valuable.
- O3: Fix config and keep. Perpetuates legacy path.
- **Recommend O1.** The gates it ran are either already in `framework:verify` (typecheck, lint via `hooks:verify`) or dead weight (knip, jscpd, dependency-cruiser on a 130M `node_modules`). Delete the script entries and the `quality/` dir.

**MF5: What to do with `merge-docs-scripts.test.ts`.**
- O1: Delete it. Tests dead code.
- O2: Re-home the tested functions. The test exercises `auditReferenceIndexDriftFromInputs`, `classifyIssueRoot`, etc. — if those are re-homed, the test moves with them.
- O3: Keep it testing `.scripts`. Perpetuates legacy path.
- **Recommend O2.** If MF2 re-homes the drift audit, the test moves to `.claude/hooks/tests/` or `docs/tests/` and imports from the new location. If MF2 deletes the audit, delete the test. Overlaps open `hook-test-consolidation` leaf — coordinate.

**MF6: What to do with `issues:pull-init-payload`.**
- O1: Delete it. Pulls `issues/.scripts/` from upstream payload — the thing we're deleting.
- O2: Repoint it to pull something else. Nothing else to pull.
- **Recommend O1.** Delete the script and the `pull-init-issues-payload.ts` helper.

**MF7: What to do with `issues/config.legacy.yaml`.**
- O1: Delete it. Old-format config; `grounding.index` points at a file that no longer exists.
- O2: Keep it as a migration reference. No migration in progress.
- **Recommend O1.** Delete it.

**MF8: What to do with `issues/worktrees/state-authority`.**
- O1: Delete the worktree. Stale; not managed by akrogon; contains its own `akrogon.yaml` and `node_modules`.
- O2: Keep it. May contain unmerged work.
- **Recommend O1.** `git worktree remove issues/worktrees/state-authority` after confirming no unmerged commits. The branch `state-authority` may still exist; delete it too if fully merged or abandoned.

**MF9: What to do with `issues/continuity` and `issues/history`.**
- O1: Delete both. Stale handoff doc + empty archive.
- O2: Keep `issues/history` as archive. Empty README; subdirs are pre-akrogon migration artifacts.
- O3: Move `issues/continuity` content to a docs file. The handoff doc has operational findings (deadman latch, maintainer gate holes) that may still be relevant.
- **Recommend O1 for `issues/history`, O3 for `issues/continuity`.** The handoff doc's findings (deadman never delivers, maintainer gate hides failures, merge-skill drops series-reconcile) are real defects that may still be open. Extract them into a `docs/` findings file or file them as akrogon issues before deleting the dir.

**MF10: What to do with `.gitattributes` and docs references.**
- O1: Delete the `.gitattributes` line and update docs. `issues/.scripts/*.ts` rule is dead; `reference-index.md` and `framework-overview.md` describe a lifecycle that no longer exists.
- O2: Keep docs as historical record. They describe current state, not history.
- **Recommend O1.** Delete the `.gitattributes` line. Rewrite `reference-index.md:12` to point at akrogon (`akrogon.yaml`, `akrogon` CLI). Rewrite `framework-overview.md:540` to remove the `lifecycle.ts`/`config.yaml` registration and describe the akrogon lifecycle instead.

## Practitioner questions / pitfalls

- **P1: `framework:verify:core` is currently RED.** `lifecycle.ts --self-test` exits 1. Any leaf that runs verify will fail. This is urgent — fix before or as part of this chart's work.
- **P2: `merge-docs-scripts.test.ts` overlaps `hook-test-consolidation`.** The open leaf `hook-test-consolidation` may already be touching this file. Check before editing.
- **P3: `issues/.scripts/node_modules` is 130M.** Deleting `.scripts` removes this. Ensure no other code depends on packages installed there (e.g., `ajv`, `acorn` — check if root `node_modules` has them).
- **P4: `check-merge-recipe-coverage.ts` checks the installed `merge-issue` skill.** If the skill is updated to drop `merge-branch.ts` references, the fixture transcripts may need updating too.
- **P5: `issues/config.yaml` is akrogon format.** Any `.scripts` code that reads it will fail. This is already true; deleting `.scripts` makes it permanent.
- **P6: `issues/continuity` findings may be real defects.** The handoff doc lists `deadman-never-delivers`, `payload-baseline-omission`, `gate-consumer-completeness`, `merge-skill-drops-series-reconcile` as urgent seeds. Verify whether these are filed as akrogon issues before deleting the dir.
- **P7: `issues/worktrees/state-authority` may have unmerged work.** Check `git log state-authority --not main` before removing the worktree.
- **P8: `pull-init-issues-payload.ts` calls an installed skill.** If `init-issues` skill is uninstalled or moved, the script breaks. Deleting it removes the dependency.

## Proposed destination and split

**Destination:** Delete `issues/.scripts/` entirely. Re-home the two surviving jobs (drift audit, merge-docs classification) to `.claude/workflow/scripts/` or `docs/scripts/`. Update `package.json`, docs, `.gitattributes`, and the hook test.

**Split:**

1. **Issue: remove-legacy-scripts** — Delete `issues/.scripts/`, `issues/config.legacy.yaml`, `issues/worktrees/state-authority`, `issues/history/`, `issues/continuity/` (after extracting findings). Remove `docs:audit-drift`, `quality:maintainer`, `quality:maintainer:diff`, `issues:pull-init-payload` from `package.json`. Remove `bun issues/.scripts/lifecycle.ts --self-test` from `framework:verify:core`. Delete `.gitattributes` line. Update `reference-index.md`, `framework-overview.md`, `AREA.md`.
   - Leaf 1: delete `.scripts` + `config.legacy.yaml` + `worktrees/state-authority` + `history/` + `continuity/` (extract findings first).
   - Leaf 2: update `package.json` scripts + `framework:verify:core` + `.gitattributes`.
   - Leaf 3: update docs (`reference-index.md`, `framework-overview.md`, `AREA.md`).

2. **Issue: rehome-drift-audit** — Move `audit-reference-index-drift.ts` + `reference-index-change-classifier.ts` to `.claude/workflow/scripts/` or `docs/scripts/`. Fix config read to use `akrogon.yaml` or standalone config. Wire into `framework:verify` as real check. Move `merge-docs-scripts.test.ts` to match.
   - Leaf 1: move + fix config + wire into verify.
   - Leaf 2: move + fix test imports.

3. **Issue: rehome-merge-docs-classifier** — Re-declare `DiffEntry` locally in `classify-merge-for-docs-review.ts`, delete `.scripts` import. Keep script in place.
   - Single leaf.

4. **Issue: delete-quality-maintainer** — Remove `quality:maintainer`/`quality:maintainer:diff` from `package.json`, delete `issues/.scripts/quality/` dir.
   - Single leaf. Can fold into issue 1 if preferred.

**Sequence:** Issue 1 first (unblocks verify), then 2-4 in parallel. Issue 2 depends on 1 (needs `.scripts` gone to avoid import conflicts). Issue 3 independent. Issue 4 independent.
