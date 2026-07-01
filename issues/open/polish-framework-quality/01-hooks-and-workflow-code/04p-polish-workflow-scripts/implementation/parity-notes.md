# Parity Notes And Verification Baselines — polish-workflow-scripts

All runs executed 2026-07-02 on the same machine (Windows 11, Bun 1.3.4) inside the issue worktree `issues/worktrees/polish-workflow-scripts` at base commit `a2895e85`. Baselines are platform-bound (`contracts-verify.ts` composes paths with `path.sep`).

## Stage A Baselines

| Lane | Verdict | Exit | Notes |
| --- | --- | --- | --- |
| `contracts:verify` | `contracts: ok` | 0 | 24 pre-existing `contracts: warn - … malformed outputs_written[i]` lines, all under `.claude/skills/test-audit-backlink-portfolio/` |
| `docs:audit-drift` | `audit-reference-index-drift: self-test ok` | 0 | |
| `docs:classify-merge` | `classify-merge-for-docs-review: self-test ok` | 0 | |
| `docs:check-merge-recipe-coverage` | self-test ok + both mirror runs pass | 0 | 101 output lines captured verbatim |
| `issues:pull-init-payload` | sync-payload synced codex + repo | 0 | See mutation finding below |
| `test:satellite-network-blueprint` | all PASS | 0 | 25 output lines captured verbatim |
| `hooks:test-git` | all four git test files pass | 0 | 88 output lines captured verbatim |
| `hooks:typecheck` | clean | 0 | |
| `classify-merge-for-docs-review.ts --self-test` (direct) | `classify-merge-for-docs-review: self-test ok` | 0 | |
| `check-merge-recipe-coverage.ts --self-test` (direct) | `check-merge-recipe-coverage: self-test ok` | 0 | |

Verbatim captures stored during execution in the session scratchpad (`baselines/*.txt`); verdict lines and exit codes reproduced here are the durable record.

### Global mirror line counts (baseline)

- `~/.claude/skills/merge-issue/SKILL.md`: 142 lines
- `~/.codex/skills/merge-issue/SKILL.md`: 142 lines

### generate:deps probe (diff-audited)

One run. Output: 67 registered skills, 12 produces entries, 26 existing dependencies, 26 total entries, exit 0. Diff against `.claude/workflow/skill-dependencies.yaml`: exactly one changed line — `last_updated: '2026-06-26'` → `'2026-07-01'`. Restored via `git checkout --`. Logged as pre-existing: the generator always rewrites `last_updated`, so any run on a machine whose registry state matches produces only this date bump. Not this leaf's change.

### Pre-existing finding: `issues:pull-init-payload` mutates the checkout it runs in

The baseline run of `issues:pull-init-payload` invoked the global `~/.claude/skills/init-issues/scripts/sync-payload.ts --into <worktree>`, which overwrote `issues/.scripts/classify-merged-issue-roots.ts`, `lifecycle.ts`, and `prune-worktree.ts` in the worktree with the older global payload (repo HEAD carries newer stamped scripts than the global payload). Restored via `git checkout -- issues/.scripts/`. This is machine-state dependency of the lane, not a leaf-04 change; `issues/.scripts/` is leaf 17 territory. Every future run of this lane in the worktree re-dirties those three files and must be followed by the same restore before any diff audit.

## Exported-Symbol / Importer Map (Stage A)

- `contracts-verify.ts` → `toExitCode`, `verifyContracts`, `type ContractsReport`, `type CoverageFindingKind` consumed by `.claude/hooks/tests/test-contracts-verify.ts`. All other exports (`EnforcedBy`, `BlocksAtKind`, `AdvisoryRow`, `BlockingRow`, `CoverageFinding`, `NoBlockingRow`, `BlueprintPhaseInfo`, `BlueprintCoverageReport`, `CANONICAL_EVIDENCE`, `CROSS_CHECK_MATRIX`, `discoverBlueprints`, `parseBlueprintCoverage`, `runBlueprintCoverageChecks`, `renderCoverageFinding`) frozen as public surface.
- `git-executor.ts` → `drainQueue` consumed by `.claude/hooks/posttool/posttool-skill.ts` and `.claude/hooks/posttool/posttool-task.ts` (an importer beyond the plan's map — recorded here); `{ main, executeBranch, executeCommit, executeMerge, isEligibleFile }` consumed by `.claude/hooks/tests/test-git-executor.ts` (via `require` and subprocess invocation).
- `generate-skill-deps.ts` → `collectSkillContracts`, `generateYaml` consumed by `contracts-verify.ts`; `loadExistingDeps` exported with no external importer found — left exported (frozen surface).

## G1 Verdict

Operator APPROVED `process.cwd()` → `__dirname` anchor change in `generate-skill-deps.ts:15` (recorded 2026-07-02, also in `plan.md` `## Review Addendum`).

## Stage C Final Verification (2026-07-02, same machine as Stage A)

- All nine baselined lanes plus both direct `--self-test` invocations re-run: every verdict and exit code identical, and every captured output **byte-identical** to its Stage A baseline (mechanical `diff` per lane, zero differences).
- `framework:verify`: exit 1 — one failure, `[FAIL] dev-build-astro legacy injection remains byte-equivalent` in `.claude/hooks/tests/test-library-injection.ts` (16/17 pass). **Attributed pre-existing with evidence**: the identical single failure reproduces (a) on the control-root `main` tip (contains none of this leaf's changes) and (b) in a throwaway pristine worktree at the base commit `a2895e85` with zero leaf changes. This leaf's diff touches only `.claude/workflow/scripts/` plus one reference-index row; no import path connects those files to library injection. Not absorbed into this leaf; surfaced to the operator. Every other `framework:verify` sub-command passes.
- Global mirror line counts re-recorded: `~/.claude` 142 and `~/.codex` 142 — unchanged from baseline; recipe-coverage verdict trusted.
- Frozen-surface diff audit: `git diff a2895e85..HEAD` covers exactly the six intended scripts + new `shared-utils.ts` + one reference-index row. `KNOWN_COVERAGE`, `BLOCKLIST_PATTERNS`, `REGISTRY_HEADER_LINE`, `expectedPhases`, exit-code semantics, CLI usage strings, stdout contracts, and all exported symbols appear in the diff only as unchanged context or moved-verbatim lines (audited line-by-line).
- `pull-init-issues-payload.ts` diff: empty (0 lines).
- `issues:pull-init-payload` re-dirtied `issues/.scripts/` again (same three files); restored via `git checkout --` before the diff audit, per the Stage A finding.
- C-fix repair re-run (2026-07-02, per the Codex fix checklist): `bun run framework:verify` in the worktree exits 1 with the identical single failure (`test-library-injection` 16/17); every other sub-command passes; no probe dirt left in the worktree. Green under the operator-approved Stage C exception recorded in `plan.md` `## Review Addendum`.

## Per-File Parity Notes

Each note is also carried in the corresponding worktree commit message (one commit per file on `worktree-polish-workflow-scripts`).

### B1 `generate-skill-deps.ts` (commit f84bf244)

- `OUTPUT_PATH` anchor changed `process.cwd()` → `path.join(__dirname, '..', 'skill-dependencies.yaml')` per operator-approved G1. When run from the repo root the joined path normalizes to the identical string (verified: probe output including the printed `Generated <path>` line matches baseline byte-for-byte). The write-target change is observable only from a non-root cwd — the intended G1 behavior change.
- `ExistingProducerEntry`/`ExistingDeps` exported as type-only exports (no runtime code emitted).
- The repeated `inputProducers[produce.key].x = …` assignments hoisted into a local `entry`; insertion order and last-wins duplicate-key semantics preserved, and `yaml.dump`'s `sortKeys` governs emitted order regardless.
- Broad catch (deferred finding 2) and blind `yaml.load(...) as ExistingDeps` cast intentionally untouched — boundary-validation changes are behavior changes.
- Lane: `hooks:typecheck` green; `generate:deps` probe output identical to baseline; diff audit again showed only the pre-existing `last_updated` date bump, restored.

### B2 `classify-merge-for-docs-review.ts` (commits c2f4d3a2, f7a68999)

- `DOC_REVIEW_PATH_PREFIXES` annotated `readonly string[]` (type-level only; never mutated).
- B5 rewire: local `assert`/`defaultRoot`/`normalizeRepoPath` replaced by shared-utils imports (see B5 note). Function bodies byte-identical to the removed locals.
- Part I pass found the file otherwise conformant. Body-vs-subject trigger reporting stays deferred (finding 3); `parseArgs` stays per-file (Decision 5).
- Lane: `docs:classify-merge` + direct `--self-test` green, output identical to baseline.

### B3 `check-merge-recipe-coverage.ts` (commit f7a68999)

- Part I pass found no needed change beyond the B5 `assert` rewire; `KNOWN_COVERAGE` byte-untouched (only edit in the file is the import line plus local `assert` removal).
- `splitMarkdownRow` duplication with `issues/.scripts/audit-reference-index-drift.ts` recorded, not touched (leaf 17 territory).
- Lane: `docs:check-merge-recipe-coverage` + direct `--self-test` green, verdicts identical to baseline.

### B4 `normalizeRepoPath` input-domain proof (recorded, no edit)

The test-satellite variant (`path.replace(/\\/g, '/')` only) has exactly one call site: `normalizeRepoPath(entryPath)` inside `collectMarkdownFiles`, where `entryPath` is always a `join()` product recursively rooted at the literal `'issues'`. `path.join` output is never whitespace-padded and never carries a leading slash, so the shared variant's extra `.trim()` and `^\/+` strip are no-ops on this domain. **Proof succeeded** — the shared variant is behavior-identical at that call site.

### B5 shared module `shared-utils.ts` (commit f7a68999)

- ≥3-member rule satisfied (assert + defaultRoot + proven normalizeRepoPath) → module created at `.claude/workflow/scripts/shared-utils.ts`.
- `assert` pair and `defaultRoot` pair were byte-identical across files; the module lives in the same directory as all consumers, so `__dirname`-based `defaultRoot` resolves to the same repo root.
- Reference-index row added for the new file in the same commit (`docs:audit-drift` green).
- Naming: `shared-utils.ts` is a new name because the host `scripts/` directory had no shared-helper module; it mirrors the hooks-side `*-utils` convention (`frontmatter-utils.ts`).

### B6 `git-executor.ts` (commit 34bfa259)

- Sole change: `(signal as any).action` → `(signal as { action: string }).action` with a why-comment. The default branch's three observable behaviors — the `[git-executor] Unknown action:` log line, `success = true`, and removal of the corrupt signal from the queue — are byte-stable; only the compile-time cast type changed.
- No stdout/stderr line added or removed anywhere; `BLOCKLIST_PATTERNS` untouched; `.value!` assertions (deferred 4), empty catch (deferred 1), and in-place `getGitState()`/`setGitState()` mutation (deferred 5) untouched. Throw-vs-log stays deferred (finding 6).
- Lane: `hooks:test-git` output byte-identical to baseline (10/10).

### B7 `test-satellite-network-blueprint.ts` (commit 166ddddf)

- `validateFixtureBehavior` factored into per-result `validateXxx(): Result` functions (`setUpFixtureRun`, `validateStubsExecuted`, `validatePhaseWalk`, `validatePerSiteRejection`, `validateMultiSiteHalt`, `validateIdempotencyWithInputChange`, `validateIdempotencyChangeReruns`, `validateStatusRegeneration`, `validateForceResetEnvelope`, `validateForceResetLiveRefusal`, `validateGateStaleness`, `validateFoundationInitCanonical`, `validateApprovalModeIndependence`, `validatePartialDeployRecovery`, `validateLifecycleIsolation`, `validateDiscoverability`) with the orchestrator assembling the same 15 results in the same order; all side effects (readJson/writeJson counts and targets, gate sequence, final `rmSync`) preserved in order. The wrapper is constructed slightly earlier; its constructor only stores the callback (inert).
- `normalizePhase` field-order constraint comment added in the same change.
- Local `normalizeRepoPath` replaced by the shared variant per the B4 proof; `REGISTRY_HEADER_LINE`, `expectedPhases`, and the `JSON.stringify` comparison byte-untouched.
- Lane: script output byte-identical to baseline (25 PASS lines); fixture cleanup under `.spec/workspaces/seo/deliverables/...` verified absent after the run.

### B8 `contracts-verify.ts` (commit 19a4b98f)

- Local `ExistingProducerEntry`/`ExistingDeps` redeclarations (narrower structural duplicates with identical index signatures) deleted in favor of `import { …, type ExistingDeps } from './generate-skill-deps'` — type-only, no runtime code.
- `defaultRoot` rewired to shared-utils (same-directory `__dirname`, identical resolution).
- `path.sep` composition and every exported symbol untouched.
- Lane: `contracts:verify` output byte-identical to baseline (incl. the 24 pre-existing warn lines); `test-contracts-verify.ts` 30/30 green.
