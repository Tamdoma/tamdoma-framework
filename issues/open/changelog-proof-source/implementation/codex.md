# Position

Codex's independent implementation position is that the execution plan should implement the planning contract as a proof-layer change, but it should correct two implementation-level details before coding begins.

First, the public behavior of `runDryRun` and `atomicWrite` should stay unchanged, but the internals should be allowed to share one validated pipeline result that carries both the rendered changelog and the `ProofResult`. Today `runDryRun` calls `reconcileProof`, uses the proof for source and link validation, then returns only `RenderedChangelog`; a log writer that must record proof files and evidence tier would otherwise need to run proof reconciliation a second time, which can drift from the markdown run in a live working tree. `.claude/skills/cast-draft-changelog/scripts/run-dry-run.ts`; `.claude/skills/cast-draft-changelog/scripts/reconcile.ts`; `.claude/skills/cast-draft-changelog/scripts/lib/types.ts`.

Second, the default for `outputs.log_path` should be normalized at the handoff boundary, but not literally inside `parseInputs`, because `log_path` is an output field in the schema and current parsed type. The lowest-complexity implementation is a sibling `parseOutputs` path inside `parseHandoff`, producing a parsed `outputs.log_path` default while keeping `ChangelogInputs` focused on runtime inputs. `.claude/skills/cast-draft-changelog/data/handoff.schema.json`; `.claude/skills/cast-draft-changelog/scripts/lib/types.ts`.

With those corrections, the rest of the planning decision is sound: extend the schema and types, dispatch the new proof modes inside `reconcile.ts`, add additive halt codes, add a thin top-level runner plus log writer, and update the existing fixture runner to pin both new behavior and legacy byte-identical behavior. `.claude/skills/cast-draft-changelog/scripts/reconcile.ts`; `.claude/skills/cast-draft-changelog/scripts/lib/halt-codes.ts`; `.claude/skills/cast-draft-changelog/test/run-fixtures.ts`; `package.json`.

# Recommended Direction

Implement in five narrow layers.

1. Contract boundary:
   - Add the three schema branches for `committed-range`, `attested-file-list`, and `trusted-claim-set`.
   - Extend `ProofSource`, add `EvidenceTier`, and add `evidenceTier` to `ProofResult`.
   - Keep existing `git-workspace` and `provided-file-list` parsed shapes exact.
   - Normalize `post_ref` to `HEAD`, `lookback_commits` to `50`, file arrays through `normalizeRepoPath`, and `outputs.log_path` through a parsed outputs boundary.

2. Proof reconciliation:
   - Split `reconcileProof` into one discriminated dispatch with small mode helpers.
   - Preserve current `git-workspace` and `provided-file-list` branches before adding new branches, because the fixture suite already pins `CLAIMED_FILE_UNCHANGED` for clean provided files. `.claude/skills/cast-draft-changelog/test/run-fixtures.ts`.
   - Add a git-required helper for `committed-range` and `attested-file-list` that halts `NOT_GIT_WORKSPACE`; do not reuse the current `isGitWorkspace` empty-array fallback for those modes. `.claude/skills/cast-draft-changelog/scripts/reconcile.ts`.
   - Implement `committed-range` with endpoint commit validation plus `git diff <pre_ref> <post_ref> --name-only`, matching the framework's existing delta-scan command shape. `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts`.
   - Implement attested lookback from committed history only with `git log -n <lookback_commits> --name-only --format=`, existence checks first, and no working-tree union.
   - Implement trusted claim set as normalized, deduped, existing files only.

3. Pipeline and log:
   - Add an internal shared pipeline function, likely in `run-dry-run.ts` or a small adjacent `pipeline.ts`, returning `{ changelog, proof }`.
   - Keep `runDryRun(handoff): RenderedChangelog` as the public API by delegating to that shared function.
   - Keep `atomicWrite(handoff): WriteResult` as the public API and preserve its stdout/return shape, but let it use the same validated rendered result rather than forcing a second validation path.
   - Add a thin script-layer runner that chooses dry-run versus write, writes the typed JSON execution log to parsed `outputs.log_path`, and records `proof_source.type`, `evidence_tier`, proof files, mode, and write result or rendered status.
   - The log writer should create the parent directory and write deterministic JSON; it should not alter the markdown deliverable.

4. Documentation:
   - Update `gather-change-proof.md` to describe all five proof modes, the evidence-tier ranking, git-required halts for the two git-backed modes, and the commit-count lookback caveat. `.claude/skills/cast-draft-changelog/subroutines/prep/gather-change-proof.md`.
   - Update `SKILL.md` and `kit/quickref.md` so the handoff examples, validation checklist, and process steps match the now-real log writer. `.claude/skills/cast-draft-changelog/SKILL.md`; `.claude/skills/cast-draft-changelog/kit/quickref.md`.

5. Fixtures:
   - Extend the current fixture runner rather than adding a separate test harness, because `package.json` already exposes `bun run test:cast-draft-changelog` for this skill. `package.json`.
   - Add pass and halt cases for each new mode.
   - Add per-mode log assertions.
   - Keep the existing unsourced-claim, link, humanizer, dry-run no-write, atomic no-op, and provided-file-list unchanged-path fixtures intact. `.claude/skills/cast-draft-changelog/test/run-fixtures.ts`.

# Risks

The biggest correctness risk is re-observing proof only for the execution log. That would satisfy the shape of the planning contract, but not its spirit: the log should describe the proof set that actually guarded the markdown. The implementation should preserve public APIs, not force byte-identical internals when that blocks a single source of truth for evidence. `.claude/skills/cast-draft-changelog/scripts/run-dry-run.ts`; `.claude/skills/cast-draft-changelog/scripts/atomic-write.ts`.

The second risk is accidentally treating `outputs.log_path` as an input just because the planning synthesis said "default in parseInputs." The code and schema place it under `outputs`; implementation synthesis should name this as a vocabulary correction and keep the boundary parser honest. `.claude/skills/cast-draft-changelog/data/handoff.schema.json`; `.claude/skills/cast-draft-changelog/scripts/lib/types.ts`.

The third risk is over-refactoring `reconcile.ts`. The existing file is small and direct; the new helpers should be single-purpose and local unless a type or helper is genuinely shared by tests or the runner. `.claude/skills/cast-draft-changelog/scripts/reconcile.ts`.

The fourth risk is attested-list ambiguity across branch histories. The planned commit-count window is acceptable, but implementation should pick the default git traversal deliberately and document that the check is "seen in recent committed history," not "definitive provenance." `.claude/skills/cast-draft-changelog/subroutines/prep/gather-change-proof.md`.

# Simpler Alternative

The simpler alternative is to leave `runDryRun` and `atomicWrite` internals completely untouched, add a separate runner that calls `reconcileProof` once for log metadata and then calls the old dry-run/write path. I do not recommend that as the final implementation because it duplicates the evidence observation and can produce a log that does not exactly describe the validation that guarded the output.

If implementation synthesis decides the byte-identical-internals constraint is immovable, this alternative is the fallback shape to document as an accepted drift risk. Otherwise, the cleaner route is shared internal pipeline, unchanged public APIs.

# Checklist

- [ ] Rewrite the implementation plan before execution so it is not the scaffold and so it explicitly resolves the shared-pipeline/log-path boundary corrections.
- [ ] Confirm `implementation/claude.md` gets an independent position before rebuttal.
- [ ] Extend `handoff.schema.json` with only additive `proof_source` branches.
- [ ] Extend `types.ts` with the new proof union, `EvidenceTier`, `ProofResult.evidenceTier`, parsed output defaults, and file normalization for new file arrays.
- [ ] Add halt-code constants for `GIT_REF_INVALID`, `COMMITTED_RANGE_EMPTY`, `ATTESTED_FILE_NOT_IN_LOOKBACK`, and `NOT_GIT_WORKSPACE`.
- [ ] Refactor `reconcileProof` into mode helpers while preserving existing two modes.
- [ ] Implement committed-range endpoint validation and range diff.
- [ ] Implement attested-list existence plus committed-history lookback.
- [ ] Implement trusted-claim-set existence plus normalized dedupe.
- [ ] Add the shared validated pipeline result and keep `runDryRun`/`atomicWrite` public signatures stable.
- [ ] Add the thin runner and typed JSON execution-log writer.
- [ ] Update `gather-change-proof.md`, `SKILL.md`, and `kit/quickref.md`.
- [ ] Add fixtures for every new pass/halt path, log evidence tiers, non-git git-backed modes, deleted/renamed committed-range files, mixed-state ignored behavior, and legacy regression preservation.
- [ ] Run `bun run test:cast-draft-changelog`.

## Rebuttal Addendum

Claude is right on two implementation-level corrections and the synthesis should adopt both plainly.

First, `outputs.log_path` should be normalized in `parseHandoff`, not in `parseInputs`, because the schema places `log_path` under `outputs` and `parseHandoff` currently passes `record.outputs` through after `parseInputs(record.inputs)`. `.claude/skills/cast-draft-changelog/data/handoff.schema.json`; `.claude/skills/cast-draft-changelog/scripts/lib/types.ts`.

Second, the committed-range diff pattern is no longer a residual risk: the existing delta scanner really does use `git diff <pre> <post> --name-only`, so the implementation can mirror that shape with `git -C <workspaceRoot>` and normal repo-path normalization. `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts`; `.claude/skills/cast-draft-changelog/scripts/reconcile.ts`.

I disagree with Claude's proposed runner shape where the new runner calls `reconcileProof(handoff)` once for log metadata and then calls `runDryRun` or `atomicWrite`, because both of those paths already call `reconcileProof` internally; `runDryRun` reconciles proof before validation, and `atomicWrite` calls `runDryRun`. `.claude/skills/cast-draft-changelog/scripts/run-dry-run.ts`; `.claude/skills/cast-draft-changelog/scripts/atomic-write.ts`; `.claude/skills/cast-draft-changelog/scripts/reconcile.ts`.

That double-observation is not just aesthetic duplication. In `git-workspace` and `provided-file-list` mode, `reconcileProof` observes live working-tree state through `git status --porcelain --untracked-files=all` plus `git diff --name-only`; a runner-level proof call can therefore log one file set while the later dry-run or write path validates a different file set if the workspace changes between calls. `.claude/skills/cast-draft-changelog/scripts/reconcile.ts`.

The better compromise is to preserve public behavior and signatures, not freeze implementation internals. Add a shared internal pipeline function that performs preflight, proof reconciliation, render, source assertion, link checks, and humanizer once, returning `{ changelog, proof }`; keep `runDryRun(handoff): RenderedChangelog` delegating to it, and let `atomicWrite` or the new runner use that same single result without changing their public return shapes. `.claude/skills/cast-draft-changelog/scripts/run-dry-run.ts`; `.claude/skills/cast-draft-changelog/scripts/atomic-write.ts`; `.claude/skills/cast-draft-changelog/scripts/lib/types.ts`.

If synthesis insists that `run-dry-run.ts` and `atomic-write.ts` must remain byte-identical, Claude's runner-only design is the smallest possible implementation, but the implementation plan should name the accepted risk: the execution log can drift from the proof set that actually guarded the markdown. I do not think that risk fits the issue's intent, because the planning contract exists to keep the anti-fabrication proof trail knowable and recorded. `.claude/skills/cast-draft-changelog/SKILL.md`; `.claude/skills/cast-draft-changelog/kit/quickref.md`; `.claude/skills/cast-draft-changelog/subroutines/prep/gather-change-proof.md`.

On log-on-halt, Claude's caution is useful but should not expand this issue. The current pipeline halts by throwing `ChangelogHalt`, and no existing script writes success-shaped artifacts after a halt; the new log should stamp completed dry-run/write executions unless synthesis explicitly broadens the contract. `.claude/skills/cast-draft-changelog/scripts/lib/halt-codes.ts`; `.claude/skills/cast-draft-changelog/scripts/run-dry-run.ts`; `.claude/skills/cast-draft-changelog/scripts/atomic-write.ts`.

## Addendum Log

- 2026-07-06: Scaffold created at issue import.
- 2026-07-06: Codex independent implementation position written from the synthesized planning decision and live code grounding.
- 2026-07-06: Codex rebuttal addendum written against Claude's independent implementation position.
