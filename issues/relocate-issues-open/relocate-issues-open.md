# Seeded Framework Issue

> Portable pre-planning seed. Import via base `consult-issue` (point it at this file) in the framework repo. Diagnosis + recommended direction only — stops before dual-consult planning.
>
> Standalone (non-series) issue. Runs **after** the `issue-state-refactor` series integrates; it builds on that series' slug-only paths, its centralized issue-path resolver (read-cutover leaf), and its merge automation (worktree-relocate-automate leaf).

## User Intent Snapshot

- **Requested change:** Introduce an `issues/open/` folder as the home for active issue/series folders (relocating them out of the `issues/` root), and **delete** each whole issue or series folder — together with its originating flat seed file (`<slug>.md`) — on merge so `issues/open/` empties as issues are resolved.
- **Outcome sought:** The `issues/` root holds only subsystem machinery (`.scripts/`, `config.yaml`, `worktrees/`). The active working set is exactly the contents of `issues/open/`, directly observable at a glance, and a resolved issue leaves no working-set footprint — its record survives in git history, not at `HEAD`.
- **Why this matters now:** The `issue-state-refactor` series centralizes all issue-path construction into `issues/.scripts/lifecycle.ts` and adds automatic merge-time cleanup. That centralization makes relocating active issues under `issues/open/` a single-point change (cheapest it will ever be), and the merge automation provides the natural hook the delete-on-merge step rides. Doing this work after that series — but while its design is fresh — captures the leverage.
- **Constraints and exclusions:** Deletion, **not** archiving (operator decision; the merged-issue reasoning trail then lives only in git history). Remove the **whole** issue or series at once — **never** partial series leaves. Not part of the `issue-state-refactor` series (orthogonal to its state-from-names thesis); a separate standalone issue.

## Observed Symptom

The `issues/` root mixes a small, fixed set of subsystem machinery (`.scripts/`, `config.yaml`, the gitignored `worktrees/`) with an **unbounded, never-reclaimed** set of issue/series folders and seed files. Merged issues are never removed, so:

1. The active working set is indistinguishable from the full history — a reader cannot tell at a glance which issues are in flight.
2. The root grows monotonically over a project's lifetime; nothing ever leaves it.
3. Discovery globs (`issues/*/state.yaml`) must filter machinery out of the data scan, because data and machinery share one level.

## Expected Behavior

- `issues/` root contains **only** machinery.
- Active issues live under `issues/open/<slug>/`; active series under `issues/open/<series>/`. New issues materialize there.
- On merge, the **whole** issue or series folder is removed **along with its originating flat seed file** (`<slug>.md`), so `issues/open/` reflects exactly the in-flight set and empties as work resolves. A resolved issue's full record (planning/implementation positions, rebuttals, synthesis, gates, addendum logs) remains recoverable from git history.

## Violated Framework Intent

The framework intends a **self-contained, navigable issues world**. Two intents are strained today: (a) fixed subsystem machinery and unbounded issue data are conflated at one directory level, so the world is not navigable at a glance; and (b) there is **no lifecycle endpoint that reclaims a resolved issue's footprint**, so the tree grows without bound. This is an *enhancement to the intent the `issue-state-refactor` series establishes*, not a pre-existing runtime failure — the series makes issue identity durable and slug-only; this issue gives that durable footprint a clean home and a clean exit.

## Why This Is Framework-Owned

Every affected surface is a framework surface: the `issues/` directory layout, the path-construction logic in `issues/.scripts/lifecycle.ts`, the unified merge skill's cleanup step, the `init-issues` scaffolder, and the seed/import placement in `seed-issue`/`consult-issue`. No consumer-app internals are required to reproduce or fix it.

## Broken Systemic Contract

**Contract — bounded, observable working set.** A resolved issue must not retain a working-set footprint, and the set of in-flight issues must be directly observable. *Broken because* resolved issue folders persist indefinitely at the same directory level as machinery and active work, with no removal at merge — so the working set is neither bounded nor cleanly observable.

## Scope Of The Framework Problem

- **`issues/` layout:** add `issues/open/` as the active-issue home; relocate existing active issue/series roots into it; leave only machinery at root.
- **Path construction (`issues/.scripts/lifecycle.ts`):** the single resolver seam (`issueDir`/`seriesDir`) so the active-issue location is one point of change. (The read-cutover leaf may already have centralized this — verify before changing.)
- **Merge skill (both trees):** a D-merge cleanup step, sibling of the worktree auto-prune, that deterministically removes the whole issue/series folder and its recorded originating seed file.
- **`init-issues` skill (both trees):** scaffold `issues/open/` as part of the world.
- **Seed/import placement (`seed-issue`/`consult-issue`):** resolve where the flat seed file and the materialized folder live under the machinery-only-root intent, and record the originating seed path on the issue/series at materialization so merge can remove it deterministically (see Recommended Direction).
- **`.gitignore` / docs:** any references that name issue-folder paths.

## Recommended Direction

Run as a standalone issue after `issue-state-refactor` integrates. Depends on its slug-only paths, its centralized resolver (read-cutover), and its merge automation (worktree-relocate-automate).

1. **Centralize first (verify, then ensure).** Confirm all issue-folder/series path construction routes through one resolver in `lifecycle.ts`. If the read-cutover leaf already did this, this step is a no-op confirmation; otherwise consolidate the scattered `join(issuesRoot, …)` call sites into one helper first, so the relocation is a single-point change rather than a cross-surface sweep.
2. **Relocate.** Point the resolver at `issues/open/`. Perform one migration moving existing active issue/series roots from `issues/<slug>/` to `issues/open/<slug>/`. `consult-issue` materializes new issue folders under `issues/open/`. **Seed-file placement (operator direction):** flat seed files live under `issues/open/` too, not at root — in an initialized project the machinery-only-root rule forbids a `<slug>.md` seed at `issues/` root, so the seed sits at `issues/open/<slug>.md`, beside the folder it seeds. `seed-issue` must still work subsystem-free in a **bare consumer repo** — where there is no `open/` and no clutter problem — so there it falls back to flat `issues/<slug>.md`. The remaining planning task is reconciling that one conditional (`open/`-aware when the project is initialized, flat when bare), **not** whether seeds belong in `open/`.
3. **Delete on merge (deterministic).** Add a cleanup step to the unified merge skill at `D-merge`, immediately alongside the worktree auto-prune, that removes the whole issue/series folder **together with the originating flat seed file** (`<slug>.md` for a standalone issue, or the parent series seed at the `open/` level for a series — per-leaf seeds inside the folder are removed with the folder; per step 2). Remove the seed **deterministically by its exact recorded path**, as a fixed action bundled with folder removal — not via the conservative `classify-merged-issue-roots` SWEEP, which only deletes residue it can prove MERGED and so cannot guarantee the seed is reclaimed. The seed slug need not equal the issue/series slug (the live `refactor-issues.md` seed originated the `issue-state-refactor` series), so the issue/series must record its originating seed path at materialization and the merge step removes that exact file rather than inferring it from the slug. For a series, remove only when the **last** leaf merges — the entire series leaves `open/` at once (`SERIES.md` + master `state.yaml` + all leaf folders together). **Never** delete a single series leaf folder while its `SERIES.md` row survives: that makes `assertSeriesMatchesPhysical` observe a File-column path resolving to nothing. Deletion, not archive — git history is the record.
4. **Scaffold.** `init-issues` creates `issues/open/` when it stands up the world.

## Acceptance Criteria

- `issues/` root contains only machinery (`.scripts/`, `config.yaml`, `worktrees/`); no issue/series folder remains at root.
- Active issues and series live under `issues/open/`; newly materialized issues are created there.
- On merge, the whole issue/series folder **and its originating flat seed file** are removed deterministically by the seed's recorded path (not by the conservative MERGED-classification sweep); `issues/open/` contains exactly the in-flight set and empties as issues resolve; a merged issue's record is recoverable from git history.
- Each issue/series records its originating seed path at materialization, so merge removes the exact seed file even when the seed slug differs from the issue/series slug.
- Series folders are removed whole, never partial leaves; `assertSeriesMatchesPhysical` never observes a `SERIES.md` row pointing at a deleted leaf.
- Issue-folder/series path construction is centralized so the `open/` location is a single point of change.
- `init-issues` scaffolds `issues/open/`.

## Constraints And Exclusions

- **Deletion, not archiving** (explicit operator decision). Accepted tradeoff: a merged issue's reasoning trail is recoverable only from git history, not browsable at `HEAD`.
- **Whole-issue/series removal only**, never partial series leaves (the `assertSeriesMatchesPhysical` collision).
- **Sequencing:** runs after `issue-state-refactor` integrates; depends on its slug-only paths, centralized resolver (read-cutover), and merge automation (worktree-relocate-automate). Not a leaf of that series.
- **No semantic change** to the lifecycle phase set, transition order, dual-consult planning, or worktree isolation — this is location + folder-lifecycle only.

## Sanitized Evidence Summary

- During an extended design review of the `issue-state-refactor` series, the operator identified that `issues/` root conflates fixed subsystem machinery with an unbounded, never-reclaimed set of issue folders, and that nothing reclaims a resolved issue's footprint.
- The same review established that the series' consolidation of issue-path logic into one module makes relocating active issues under `issues/open/` a single-point change, and that its merge automation (`D-merge` worktree auto-prune) is the natural sibling hook for deleting a resolved issue's folder.
- The `assertSeriesMatchesPhysical` invariant (it requires every `SERIES.md` File-column path to resolve to a physical artifact) was identified as the constraint that forces whole-series removal rather than per-leaf deletion.
