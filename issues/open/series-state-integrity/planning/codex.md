# Position

Codex recommends making the lifecycle script the owner of series canonicality, with the consult instructions reduced to ordering and vocabulary that match the executable contract. The current failure exists because `createSeriesState` accepts caller leaf keys and one caller `created` value, while `assertSeriesMatchesPhysical` later derives bare leaf slugs from marker artifacts and recomputes per-leaf `created` through git history (`issues/.scripts/lifecycle.ts`). That is two sources of truth for the same state.

The right planning decision is:

- Fork A: derive series leaf identity from physical artifacts, using the same marker parsing path as the validator, after `SERIES.md` and leaf artifacts exist (`issues/.scripts/lifecycle.ts`, `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`).
- Fork B: choose B3 and remove stored per-leaf `created` from the canonical series leaf schema; keep parsing legacy `created` values only for compatibility, but stop emitting or validating them (`issues/.scripts/lifecycle.ts`, `issues/.scripts/classify-merged-issue-roots.ts`).
- Fork C: validate the prospective in-memory series state before every durable series write, especially `transitionSeriesLeaf`, so a failed guard cannot leave `state.yaml` mutated (`issues/.scripts/lifecycle.ts`).
- Fork D: make the script canonical by construction, and update `consult-issue` only so materialization creates `SERIES.md` and leaf artifacts before calling the series-state writer (`issues/.scripts/lifecycle.ts`, `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`).

This is the lowest-complexity systemic fix because it removes a redundant field, removes caller-controlled duplicate state, and keeps lifecycle law in the executable module that the framework docs already name as the parser/writer authority (`.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`).

# Recommended Direction

Use the lifecycle module as the only source of truth for series state shape. `createSeriesState` should no longer accept a `leaves: string[]` parameter; it should derive the leaf map from the materialized physical series artifacts, initialize every derived leaf to `P-draft`, and run `assertSeriesMatchesPhysical` against the in-memory state before writing `state.yaml` (`issues/.scripts/lifecycle.ts`).

Drop `SeriesLeafState.created` from the current schema and writer output. `parseSeriesLeaf` should accept old state files that still contain `created`, but return only the phase-bearing shape used by runtime consumers. The only scanned consumer outside lifecycle filtering reads `leafState.phase` and never reads `leafState.created`, so keeping the field preserves no live behavior and only preserves drift risk (`issues/.scripts/classify-merged-issue-roots.ts`).

Update `assertSeriesMatchesPhysical` to keep the structural checks that matter: state leaves equal physical artifact leaves, every state leaf appears in `SERIES.md`, every row points to the expected marker artifact, and marker-derived bare slug matches the row leaf. Remove only the stored-created comparison. Git history can remain available through `createdFor` for issue-root timestamps and self-test fixtures where needed, but it should not be duplicated into every series leaf (`issues/.scripts/lifecycle.ts`).

Reorder `transitionSeriesLeaf` so it builds `nextState`, validates that prospective state with `assertSeriesMatchesPhysical`, and only then writes. This directly satisfies the atomicity acceptance criterion: if validation fails, the command exits non-zero and the durable state file remains byte-unchanged (`issues/.scripts/lifecycle.ts`).

Add the same pre-write full-series validation to `advanceSeriesLeafForApprovalRoot`. Its current artifact lookup catches one target leaf, but a full structural guard makes both series write paths obey the same invariant before mutation without adding a parallel contract (`issues/.scripts/lifecycle.ts`).

Change the complex series materialization sub-flow so it writes the series root, `SERIES.md`, and all leaf issue roots first, then calls `createSeriesState(execRoot, series, <resolved-report-path>)`. The current instructions call `createSeriesState` before the leaf folders and files exist, which cannot work once the writer derives from physical artifacts (`C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`, `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`).

Apply every lifecycle change to the two `init-issues` payload mirrors and keep them byte-identical. The current project copy and both payload mirrors have the same hash in this pass, so the defect and fix surface are global rather than project-local (`issues/.scripts/lifecycle.ts`, `C:/Users/ijura/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`, `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`).

# Risks

- Legacy `state.yaml` files may still contain per-leaf `created`; the parser must tolerate that field while the writer stops emitting it, or existing live series will fail to parse unnecessarily (`issues/.scripts/lifecycle.ts`).
- Deriving leaves from physical artifacts means `createSeriesState` must run after the materialization artifacts exist. The instructions must make that ordering explicit in both consult-skill mirrors, or the script will correctly reject premature calls (`C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`, `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`).
- `createdFor` currently depends on committed git history for directories and files. Removing per-leaf `created` from series validation avoids making fresh materialization depend on a commit boundary, but tests must still prove multi-commit materialization does not create hidden assumptions (`issues/.scripts/lifecycle.ts`).
- A full pre-write `assertSeriesMatchesPhysical` in the approval path may expose already-corrupt series earlier than today. That is acceptable because the issue intent says not to weaken the validator and not to half-mutate durable state (`issues/open/series-state-integrity/planning/plan.md`).
- The `.claude` and `.codex` skill mirrors can drift easily when edited by hand. Verification should compare the lifecycle payload mirrors byte-for-byte and compare the relevant consult-skill materialization section semantically after the role-specific wording is preserved (`C:/Users/ijura/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`, `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`).

# Simpler Alternative

The tempting smaller patch is to keep per-leaf `created`, reorder materialization around a commit, derive every leaf timestamp with `createdFor`, and validate before writing. Codex does not recommend that path. It makes series materialization depend on git commit sequencing, keeps a field no live consumer uses, and preserves a second representation of information git already owns (`issues/.scripts/lifecycle.ts`, `issues/.scripts/classify-merged-issue-roots.ts`).

A second smaller patch is to keep caller-provided leaf keys but reject mismatches before writing. Codex also does not recommend that. Rejecting bad caller keys is better than accepting them, but deriving the keys removes the invalid input path entirely and better matches the framework's preference for executable lifecycle law over prompt-side discipline (`.claude/docs/reference-index.md`, `issues/.scripts/lifecycle.ts`).

# Checklist

- [ ] Change `SeriesLeafState` to phase-only current state, with `parseSeriesLeaf` accepting but ignoring legacy `created` values.
- [ ] Change `seriesStateToYamlMap` so newly written series leaves contain only `phase`.
- [ ] Change `createSeriesState` to derive bare leaf keys from physical artifacts after `SERIES.md` and leaf roots exist.
- [ ] Run `assertSeriesMatchesPhysical` on the prospective state before `createSeriesState` writes `state.yaml`.
- [ ] Remove the per-leaf `createdFor` comparison from `assertSeriesMatchesPhysical`, while preserving row, marker, artifact path, and leaf-key checks.
- [ ] Change `transitionSeriesLeaf` to validate `nextState` before writing and prove a failed guard leaves `state.yaml` byte-unchanged.
- [ ] Add the same full pre-write structural validation to `advanceSeriesLeafForApprovalRoot`.
- [ ] Update `runSelfTest` for the new phase-only series leaf shape.
- [ ] Add self-test coverage for fresh materialization, multi-commit leaf additions, successful transition, failed transition atomicity, and legacy `created` parsing.
- [ ] Update both `init-issues` payload mirrors and confirm their hashes match.
- [ ] Update both `consult-issue` mirrors so materialization writes `SERIES.md` and leaf issue roots before calling `createSeriesState`.
- [ ] Verify `bun <payload>/issues/.scripts/lifecycle.ts --self-test` for both payload mirrors.
- [ ] Verify the relevant project typecheck or framework verification command required by the implementation plan.

## Rebuttal Addendum

Claude's independent position converges with Codex on the important planning decisions: derive series leaf identity from physical artifacts, choose B3 by removing stored per-leaf `created`, validate `transitionSeriesLeaf` before durable write, and make the lifecycle script own canonicality while the consult skill owns only materialization ordering (`issues/.scripts/lifecycle.ts`, `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`, `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`).

I agree with Claude's strongest correction to the seed: deriving per-leaf `created` from `createdFor` at materialization time is the wrong shape because `createdFor` depends on git first-add history, while the current materialization instructions call `createSeriesState` before leaf artifacts exist, and the only scanned non-lifecycle series consumer reads `leafState.phase` rather than per-leaf `created` (`issues/.scripts/lifecycle.ts`, `issues/.scripts/classify-merged-issue-roots.ts`, `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`). This reinforces B3 rather than weakening it.

The one place I would tighten Claude's framing is `advanceSeriesLeafForApprovalRoot`. Claude calls a full pre-write `assertSeriesMatchesPhysical` guard there lower-priority hardening because the function already resolves the target artifact before writing. I think the synthesized plan should keep it in the main contract, not as optional polish. The issue's acceptance criterion is about guarded series-leaf transitions leaving `state.yaml` byte-unchanged on guard failure, and `advanceSeriesLeafForApprovalRoot` is still a durable series phase write even though it follows a different approval path (`issues/.scripts/lifecycle.ts`, `issues/open/series-state-integrity/planning/plan.md`). Its current target-artifact check proves one leaf exists; it does not prove the whole series state is structurally canonical before mutation. A single shared pre-write structural invariant for both series writers is simpler to explain, simpler to test, and harder to regress (`issues/.scripts/lifecycle.ts`).

So the rebuttal does not materially change Codex's recommendation. It narrows the synthesis: both consultants agree on derived leaf identity, phase-only leaf state, reordered materialization, legacy-parse tolerance, mirror parity, and payload self-tests. The synthesis should treat full pre-write validation on every durable series write as the only remaining nuance to settle, and Codex recommends including it.

### Rebuttal Of Rebuttal

Claude's rebuttal correctly catches an over-pruned signature in my prior wording. B3 removes only the per-leaf `created`; it does not remove the series-level `created` field that `SeriesState` carries and `seriesStateToYamlMap` emits (`issues/.scripts/lifecycle.ts`). The corrected writer shape should therefore drop the caller-provided `leaves` input but keep caller-provided series metadata: `createSeriesState(execRoot, series, created, seedPath?)`. Deriving the series-level timestamp through `createdFor` would reintroduce the same commit-ordering dependency B3 is meant to avoid, while silently removing it would broaden scope beyond the issue's per-leaf drift surface (`issues/.scripts/lifecycle.ts`).

I also agree with Claude's sharper reason for promoting the approval-path guard into the core fix. `advanceSeriesLeafForApprovalRoot` currently preserves `current.created` in the next leaf state and post-checks `written.leaves[leaf].created === current.created`; B3 deletes that per-leaf field, so this code must be touched anyway (`issues/.scripts/lifecycle.ts`). Replacing the bespoke post-write `created` drift check with the same full pre-write `assertSeriesMatchesPhysical` used by the normal transition path is not extra architecture. It is the smallest way to keep both durable series write paths under one structural invariant (`issues/.scripts/lifecycle.ts`).

I would keep Claude's caveat about test priority precise: the reproduction and must-pass atomicity acceptance should remain centered on `transitionSeriesLeaf`, because that is the path proven to half-mutate state today. The approval-path change still belongs in the implementation checklist and regression coverage because it is B3 fallout and a durable series phase write, but synthesis does not need to pretend it is the original bug trigger (`issues/open/series-state-integrity/planning/plan.md`, `issues/.scripts/lifecycle.ts`).

Finally, Claude is right to call out `SERIES.md` explicitly. Once `createSeriesState` self-validates with `assertSeriesMatchesPhysical`, both `SERIES.md` and every marker leaf artifact must exist before the state writer runs, because the validator reads `SERIES.md` and scans physical artifacts (`issues/.scripts/lifecycle.ts`, `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`, `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`). The synthesis should say that plainly: materialization writes the series root, `SERIES.md`, and all leaf roots/files first; then it calls `createSeriesState(execRoot, series, created, seedPath?)`.

Net after the deeper round: there is no remaining decision fork. The synthesis should adopt the shared four-part fix, with Claude's signature correction, Codex's lifecycle-authority framing, and a single explicit ordering rule that puts `SERIES.md` plus leaf artifacts before series state creation.

## Addendum Log

- Placeholder file created during issue import from `issues/open/series-state-integrity.md`.
- Codex initial planning position written against `planning/plan.md` and grounded lifecycle surfaces; recommends derived leaf identity, phase-only series leaves, and pre-write validation.
- Codex rebuttal addendum written against Claude's independent planning position; records convergence and keeps approval-path full pre-write validation in the main contract.
- Codex rebuttal-of-rebuttal addendum written against Claude's rebuttal; accepts the series-level `created` signature correction and makes the `SERIES.md` precondition explicit.
