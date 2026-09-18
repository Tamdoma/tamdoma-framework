# Brief 1: module moves + reconcile extension

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/single-skill-factory-update`

## 1. Goal

Move the seven update modules into `admin-factory-update/scripts/` (plan D2) and extend `reconcile.ts` into the full set-wide reconciliation engine (plan D7, notes N4). Plan decisions D2, D7.

## 2. Numbered acceptance criteria

1. `git mv` (or equivalent move preserving content) places: `risk-scan.ts` ← `admin-pre-update-check/scripts/run-risk-scan.ts`; `root-artifact-merge.ts` ← `admin-fetchmerge/scripts/run-root-artifact-merge.ts`; `delta-scan.ts` ← `admin-factory-update/scripts/run-delta-scan.ts` (split: pure module keeps all exports, a thin `run-delta-scan.ts` CLI stays at the old path calling it); `schema-version-check.ts` ← `admin-schema-sync/scripts/run-version-check.ts`; `schema-producer-gate.ts` ← `admin-schema-sync/scripts/run-producer-gate.ts`; `analyze-schema-versions.ts` ← `admin-schema-sync/scripts/analyze-schema-versions.ts`; `reconcile.ts` ← `admin-apply-framework-update/scripts/run-reconcile.ts`.
2. Moved fixtures land at `admin-factory-update/test/`: `delta-scan.fixtures.ts` ← `admin-factory-update/test/run-fixtures.ts`; `risk-scan.fixtures.ts` ← `admin-pre-update-check/test/run-fixtures.ts`; `root-artifacts.fixtures.ts` ← `admin-fetchmerge/test/run-fixtures.ts`; `schema-version.fixtures.ts` ← `admin-schema-sync/test/run-fixtures.ts`; `reconcile.fixtures.ts` ← `admin-apply-framework-update/test/run-fixtures.ts`. Import paths inside fixtures updated (`../scripts/<new-name>`). Each moved fixture still passes standalone: `bun .claude/skills/admin-factory-update/test/<name>.fixtures.ts`.
3. `reconcile.ts` gains, exported and unit-covered by new assertions appended to `reconcile.fixtures.ts` (write the assertions first, watch them fail, then implement):
   a. `buildRenameMapFromDiff(cwd, preRef, postRef)`: runs `git diff -M --name-status <pre> <post> -- .claude/skills/`; `R` entries → deterministic map old→new; `D` entries without an `R` → removed; everything else referencing a deleted name → ambiguous. Returns `RenameMap`.
   b. `buildPhaseRenames(oldPhases, newPhases)`: pure function over two `phases[]` arrays (`{name, skill}`); a name absent in new whose index slot holds a new name with the same `skill` → rename; anything else → ambiguous list.
   c. `rebuildRemainingPhases(state, blueprintPhases, phaseRenames)`: implements the old SKILL.md Step-5 algorithm — anchor on `current_phase_index`, name-remap fallback, remaining = blueprint tail from index+1, carry annotations through renames, phantom logging. Returns `{ kind: "ok", remaining } | { kind: "manual_attention" | "block", reason }`.
   d. `applyFrontmatterFields(frontmatterRaw, fields)`: field-replacement writer limited to `last_updated`, `framework_update_applied`, `phase_reset.phases_remaining`, `revision.phases_remaining`; every other line byte-identical.
   e. `planReconciliation(cwd, preRef, postRef, workspacesRoot)`: enumerates `*/orchestrator/state.md`, computes per-workspace outcomes using a–d, records each file's byte hash (sha256), returns `{ plan, blockers, manualAttention, fileHashes }`. Blockers: live+stale ref, unparseable state, unresolvable index/name mismatch, reset/revision block whose `phases_remaining` would empty or drop the current phase. Any blocker → the caller halts; MANUAL ATTENTION rows never block and carry no write.
   f. `applyReconciliationPlan(plan)`: performs the writes (body renames + rebuilt remaining-phases table + allowed frontmatter fields); completed workspaces never opened for writing.
   g. `finalizeReconcileLog(...)`: renders and exclusive-creates the `-reconcile-` log under `/.spec/administration/logs/admin-factory-update/` — `RECONCILE_SKILL` constant becomes `"admin-factory-update"`; legacy migration source dir becomes `/.spec/admin/logs/admin-factory-update/`.
   h. All git spawns in the module take an explicit `cwd` parameter (N4).
4. The existing handoff-v1 CLI in `reconcile.ts` keeps working unchanged in shape (`dry_run`, `-rehearsal`/`-no-mutations` identities, legacy migration) but now composes the new functions; its fixtures keep passing.
5. `root-artifact-merge.ts` exports `runRootArtifactMerge(cwd, localRef, upstreamRef)` (N6) containing today's `main()` logic parameterized on cwd; the `import.meta.main` CLI block calls it with `process.cwd()`. Its fixtures keep passing.
6. `bun run hooks:parity && bun run contracts:verify` pass with `AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811`.

## 3. Read-first list

- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts` — the file being moved and extended; copy its existing style (exported pure functions, `HALT:`-prefixed errors, `import.meta.main` CLI at bottom).
- `.claude/skills/admin-apply-framework-update/SKILL.md` Step 5 + 5.1 — the remaining-phases algorithm and invariant guards being coded.
- `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts` — fixture style to copy (plain asserts, `passed` counter, temp dirs).
- `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts` — `main()` to extract per N6.
- `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts` — module/CLI split pattern.
- `learnings/LESSONS.md` lesson: `bun test` needs `./` prefix — irrelevant here, fixtures run via `bun <file>` directly.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `git mv` the seven scripts and five fixture files per criterion 1–2; update fixture imports; update `run-delta-scan.ts` into a thin CLI importing `./delta-scan.ts`.
- `reconcile.ts`: add exports in criterion 3; keep every existing export signature intact (fixtures depend on them); `RECONCILE_SKILL = "admin-factory-update"`; thread `cwd` through `deletedSkillsFromDiff`/`buildRenameMap` and the CLI.
- `root-artifact-merge.ts`: extract `runRootArtifactMerge(cwd, localRef, upstreamRef)`; git calls inside `main()` currently use process cwd — parameterize via a `git(args)` helper bound to cwd.
- New types: `ReconcilePlan = { workspace, statePath, outcome, writes?: { statePath, newContent } }`; `fileHashes: Map<string, string>`.

## 5. Do-not, reasons and exceptions

- Do not change `resolveProtectedArtifacts`/`applyResolutionPlan` logic, partition rules, or lockfile command — design excludes connector changes; exception: the `cwd` parameterization of N6.
- Do not write `run-factory-update.ts` — that is brief 2.
- Do not touch `package.json`, docs, hook tests, or `contracts-verify.ts` — brief 5.
- Do not delete the old `admin-schema-sync`/`admin-apply-framework-update`/`admin-pre-update-check`/`admin-fetchmerge` SKILL.md files yet — brief 2 owns deletions and forwards. (After your moves those folders hold only SKILL.md + the forward script path.)
- Do not weaken or skip existing fixture assertions — they are the regression net; exception: assertions naming the old log folder `admin-apply-framework-update` must be updated to `admin-factory-update` (the re-root is required by design).
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B.

## 6. Ordered steps

1. `git mv` all scripts and fixtures; fix imports; run each moved fixture file — green. (criteria 1, 2)
2. Extract `runRootArtifactMerge` per N6; rerun `root-artifacts.fixtures.ts`. (criterion 5)
3. Append new failing assertions to `reconcile.fixtures.ts` for 3a–3g (temp git repos for the diff-driven parts: `git init`, commit skill trees, diff). Watch them fail. (criterion 3, red)
4. Implement 3a–3h in `reconcile.ts`; refactor the CLI to compose them; rerun `reconcile.fixtures.ts` — green. (criteria 3, 4, green)
5. Run `AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity && bun run contracts:verify`. (criterion 6)

Advisory size: ~13 files touched, under 60 turns.

## 7. Commands

```bash
AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity && bun run contracts:verify
```

Plus per-fixture runs: `bun .claude/skills/admin-factory-update/test/<name>.fixtures.ts`.

## 8. Done-when, evidence and report

All moved fixtures pass standalone; new reconcile assertions fail-then-pass; `test_changed` green; report below filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
