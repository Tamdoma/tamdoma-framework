# Position

This issue is sound and well-motivated, but the seed's cost model is wrong in one decisive place: it assumes issue-path construction is already centralized and that relocation is "a single-point change (cheapest it will ever be)." It is not. In this checkout, issue-data paths are built two incompatible ways — some sites hardcode the literal `'issues'` (`issues/.scripts/lifecycle.ts` `createIssueState`/`writeIssuePhase`/`createSeriesState`, and `.claude/workflow/scripts/classify-merged-issue-roots.ts` `collectIssueRootSignals`/`gatherRootSeed`), while only the series read/transition functions honor `config.issues_root` (`issues/.scripts/lifecycle.ts`). The read-cutover leaf did not unify these. So the relocation's true gating step is the consolidation the seed treats as an optional no-op.

Once that is internalized, the issue is low-risk and location-only. The semantic phase model, transition order, dual-consult planning, and worktree isolation are untouched, which matches the seed's exclusions. The delete-on-merge half is mostly an extension of behavior that already exists: `merge-issue` already removes the merged issue folder deterministically in both checkouts; what is missing is deterministic removal of the originating flat seed by a recorded path (`~/.claude/skills/merge-issue/SKILL.md`).

The one framing correction I insist on: a large fraction of the named deliverables are not in this repository. The lifecycle skills are global — the repo owns the six `issues/.scripts/` origin files and the workflow scripts, and mirrors the scripts into `~/.claude/` and `~/.codex/` payloads, but the `merge-issue`/`init-issues`/`seed-issue`/`consult-issue` prose lives in the global trees (`.claude/docs/llm-context.md`, `.claude/workflow/scripts/refresh-init-issues-payload.ts`). The implementation plan must keep repo-tracked code/docs and global-skill-prose edits in separate lanes, because only the former is verifiable through this repo's `--self-test`/`hooks:typecheck`/git.

# Recommended Direction

**Fork A → A2 (centralized resolver, keep `config.issues_root` semantics).** Add one active-issue/series resolver to `issues/.scripts/lifecycle.ts` that composes the `open/` segment in a single literal, and route every issue-data call site (both files) through it. Reject A1 (repurposing `config.issues_root` to `issues/open`): A1's promised "free" relocation is illusory because half the sites hardcode `'issues'` and must be touched regardless, and it additionally redefines `issues_root` away from "the subsystem root that contains machinery" — a meaning the `framework:verify` Root-Artifact reasoning and `init-issues` both lean on (`.claude/docs/framework-overview.md`). A2 keeps that meaning intact and makes `open/` genuinely single-point, which is the literal acceptance criterion.

**Fork B → B1 (`seed_path` on `state.yaml`).** Record the originating seed path as an optional field on issue and series state. `state.yaml` is already the durable per-issue lifecycle law that `merge-issue` reads to confirm `D-merge`, so the seed path rides the surface merge already consults — no parallel artifact to find or forget. Reject B2 (sidecar): it adds a second thing to create, migrate, and delete, increasing surface for the exact reclamation gap this issue is closing.

**Sequencing (hard order):**

1. Consolidate the resolver and re-route all sites; prove green with the existing `--self-test` lanes (still fixture-only, verification-safe per `.claude/docs/framework-overview.md`).
2. Add optional `seed_path` to state + parsers + writers; `consult-issue` records it at materialization.
3. Point the resolver at `issues/open/`; perform one migration moving active roots **and** flat seeds into `open/`, machinery left at root.
4. Extend `merge-issue` FINALIZE to delete the recorded `seed_path` bundled with the existing folder removal; keep the SWEEP as a legacy backstop.
5. `init-issues` scaffolds `open/`; `seed-issue` places `open/`-aware when `issues/config.yaml` is present; update repo docs that name issue paths.

Steps 1–2 are pure consolidation/additions with no behavior change and can land and verify before any path moves, which de-risks the migration.

**Seed placement conditional:** gate on `issues/config.yaml` presence — the signal `seed-issue` already uses for activation (`~/.claude/skills/seed-issue/SKILL.md`). Present → `issues/open/<slug>.md`; absent (bare consumer repo) → flat `issues/<slug>.md`. No new flag.

**No new config key.** A literal `'open'` inside the resolver satisfies "single point of change"; a config key is configurability nobody asked for.

# Risks

- **Migration vs. live audit collision (highest).** `auditLiveSeries` pins `createdFor('issues/refactor-issues.md', …)` and `createdRepresentativePath` calls `fs.statSync` on the working-tree path (`issues/.scripts/lifecycle.ts`). That seed is already staged for deletion; moving/removing seeds during this migration can harden a latent failure. Resolve the pinned-seed reference as part of step 3, or coordinate with the in-flight `issue-state-refactor` cleanup before migrating.
- **Series partial-deletion invariant.** Deleting a single leaf folder while its `SERIES.md` row survives makes `assertSeriesMatchesPhysical` observe a row resolving to nothing (`issues/.scripts/lifecycle.ts`). The merge step must remove series only on last-leaf merge, whole (folder + `SERIES.md` + master `state.yaml` + recorded parent seed) — never per-leaf.
- **Two-tree skill drift.** `merge-issue`/`init-issues`/`seed-issue`/`consult-issue` prose edits must land identically in `~/.claude/` and `~/.codex/`; only the scripts are guarded by `refresh-init-issues-payload.ts` byte-identity (`.claude/workflow/scripts/refresh-init-issues-payload.ts`). Prose has no such guard — drift is silent.
- **`framework:verify` boundary.** Relocation must not tempt any verify-wired script to read live `issues/open/` data; `issues/config.yaml` + `lifecycle.ts` remain the only importable Root Artifacts (`.claude/docs/framework-overview.md`).
- **Empty-`open/` non-tracking.** Git won't persist an empty `issues/open/`; rely on `mkdirSync(recursive)` in the resolver and treat `init-issues` scaffolding as cosmetic, or accept `open/` absent-until-first-issue.

# Simpler Alternative

If the operator wants the smallest credible slice: ship **consolidation + relocation + seed-path recording + deterministic seed removal** (steps 1–4) and defer the global-skill-prose polish (steps 5's `init-issues` scaffold + doc rewrites) to a fast follow. The repo-tracked behavior change — machinery-only root, `open/` data home, deterministic seed reclamation — is the whole value; `init-issues` scaffolding is cosmetic (the resolver auto-creates `open/`), and the doc edits are caught by the merge-time reference-index audit anyway. This keeps the verifiable repo change tight and isolates the unguarded two-tree prose edits into a clearly-labeled follow-up.

# Checklist

- [ ] Add `activeRoot`/`issueDir`/`seriesDir` resolver to `issues/.scripts/lifecycle.ts`; one `open/` literal.
- [ ] Re-route `createIssueState`, `writeIssuePhase`, `createSeriesState`, `discoverSeriesStates`, `resolveSeriesLeafArtifact`, `assertSeriesMatchesPhysical`, `transitionSeriesLeaf`, `advanceSeriesLeafForApprovalRoot`.
- [ ] Re-route `classify-merged-issue-roots.ts` `collectIssueRootSignals`/`gatherRootSeed`.
- [ ] Optional `seed_path` on `IssueState`/`SeriesState` + parsers + writers, preserved across transitions.
- [ ] `consult-issue` records originating seed path at materialization.
- [ ] Point resolver at `issues/open/`; one migration of active roots + flat seeds; resolve the `auditLiveSeries` pinned-seed reference.
- [ ] `merge-issue` FINALIZE deletes recorded `seed_path` bundled with folder removal; whole-series-only; SWEEP retained as backstop.
- [ ] `init-issues` scaffolds `open/`; `seed-issue` places by `config.yaml` presence; update `framework-overview.md`/`llm-context.md`/`reference-index.md`.
- [ ] Verify: both `--self-test` lanes, `hooks:typecheck`, manual materialize/merge/series/bare-repo walkthrough.

## Rebuttal Addendum

Pending Codex's independent planning position.

## Addendum Log

- 2026-06-01 — Initial independent planning position. Recommends Fork A2 (centralized resolver) + Fork B1 (`seed_path` on `state.yaml`), consolidate-before-relocate sequencing, and a repo-vs-global-skill deliverable split. State `P-draft`.
