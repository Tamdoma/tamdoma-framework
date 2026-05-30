# Seeded Framework Issue

> Portable pre-planning seed. Import into the framework repo via `consult-issue` (point it at this file). Diagnosis + recommended direction only — stops before dual-consult planning.

## User Intent Snapshot

- **Requested change:** Stop encoding issue-workflow lifecycle state in the git-tracked issue folder/file *name*. Replace the renamed-path state machine with a stable slug-only identity plus a per-issue state field, so a lifecycle transition is a one-line edit rather than a tracked rename.
- **Outcome sought:** Advancing one issue's state never mutates the path of that issue's folder, never collides with other issues, and never appears in another issue's merge as a foreign staged rename. Concurrent agents working different issues do not corrupt each other's state, and the `merge-issue` NORMALIZE stash/restore choreography becomes unnecessary.
- **Why this matters now:** During a live `tamdoma-merge-issue` run on `content-quality-conventions`, the primary checkout was polluted with in-flight lifecycle renames of two unrelated issues (`skill-path-resolution`, `04s-pr-prompt-intake`). Two consecutive read-only `git status` reads returned different index states for those issues — proof that a concurrent worker was renaming their folders in real time. The merge could not safely proceed, an attempted parking `git stash` errored against a stale prefix path, and the operator concluded the underlying representation is the defect.
- **Coverage requirement (operator-stated):** The redesign must encompass *every* "issue" skill in BOTH the global user Claude skills tree (`~/.claude/skills`) AND the Codex skills tree (`~/.codex/skills`) wherever prefix-parsing/routing or folder-rename transitions occur, plus the skill-local and framework-repo scripts that derive state from those names. Scattered prefix parsing collapses into one shared helper.

## Observed Symptom

The issue lifecycle state is one of `P-draft`, `P-synth`, `I-draft`, `I-synth`, `I-ready`, `C-ready`, `C-fix`, `D-merge`, and it is stored as the leading token of the issue root directory name (`<PREFIX>-<slug>/`) and of the portable seed file (`P-draft-<slug>.md`). Because that path is tracked by git, each transition is a `git mv` of a tracked directory. In practice this produces:

1. **Cross-issue merge pollution.** A merge of issue A inspects the whole `issues/` tree. In-flight renames of issues B and C show up as staged renames the A-merge cannot attribute, so it must stop and park them.
2. **Three-way prefix drift.** For one slug, the committed `HEAD` tree, the working-tree directory on disk, and the staged index can each show a *different* prefix (observed: `HEAD = P-draft`, index-staged = `I-ready`, on-disk untracked = `C-fix`). The same logical issue exists at multiple prefixes at once.
3. **Concurrent-agent races.** Two agents advancing two different issues both rename folders in the shared `issues/` namespace. One agent's `git add`/`git mv` mutates the tree while another agent's merge is mid-inspection. Observed live: a foreign issue advanced `I-ready → C-fix` (untracked folder → staged rename) between two adjacent read-only status reads.
4. **Parking commands break on stale prefixes.** A targeted `git stash push -- issues/<PREFIX>-<slug>/` errors with `pathspec did not match any files` the moment the prefix has already moved, because the pathspec names a state that no longer exists on disk or in the index.
5. **Reference fragility.** Any path or link to an issue folder is invalidated the instant the issue's state advances, because the directory name changed.
6. **Self-conflict on the issue's own prefix rename at integration.** When `main` advances an issue's prefix (e.g. `P-draft-<slug>/ → D-merge-<slug>/`) while that issue's feature branch independently carries the same `D-merge-<slug>/` tree, the integrating `git merge` resolves the lifecycle rename as a tree conflict: every bookkeeping file reports `CONFLICT (add/add)` on the new prefixed path plus `CONFLICT (rename/delete)` on the old one. The actual code deliverables auto-merge cleanly; the only conflicts are in the state-encoding folder itself — and they must be hand-resolved over files the merge is about to delete.

## Expected Behavior

- A lifecycle transition changes only a small, issue-local artifact; it never renames a tracked path and never restructures the `issues/` tree.
- Two issues advancing concurrently touch disjoint files, so their changes can never collide or be misattributed to one another.
- A merge of one issue is blind to the lifecycle state of every other issue — other issues' state simply isn't in the tree the merge reconciles.
- The `main` branch only ever observes an issue's new lifecycle state as the *result* of that issue's own merge, never as in-flight bookkeeping for some other issue.
- An issue's stable identity (its slug) is durable: links and paths to it remain valid across its entire lifecycle.

## Violated Framework Intent

The framework's intent is that issues are developed in isolation — each in its own branch/worktree — and integrated independently through the dual-consult → implement → check → merge lifecycle. That isolation promise assumes each issue's bookkeeping is *independently mutable* and that integrating one issue does not require reconciling another's in-flight state.

Encoding mutable lifecycle state in a git-tracked path breaks that promise at the representation layer. The volatile field (state) is bolted onto the durable identity (the tracked path), so a per-issue state change becomes a global tree edit. The framework then has to *defend* against its own representation — the entire `merge-issue` NORMALIZE stash/restore/normalize block, plus the documented `D3` (three-way-prefix-drift) and `D7` (patch-capture-across-reset) edge cases, exist solely to cope with path-as-state. Those guards are symptoms of the violated intent, not the cure.

## Why This Is Framework-Owned

The defect is entirely inside framework-owned surfaces — the issue-workflow skills (`seed-issue`, `consult-issue`, `implement-issue`, `check-issue`, `merge-issue`, `explain-issue`), their `tamdoma-*` variants, their skill-local scripts, and the framework-repo workflow scripts that classify issues by prefix. No consumer-application internals are required to reproduce or fix it. A consumer project merely *triggers* the collision by running the workflow; the contract that fails is the framework's own state-representation choice. The framework can fix it end-to-end without any app-local change.

## Broken Systemic Contract

**Contract:** Issue lifecycle state must be independently mutable per issue and must never collide across concurrent issue work; integrating one issue must not require reconciling another issue's state.

**How it breaks:** State is represented as a renamed, git-tracked path. Renaming a tracked directory is a tree-wide, branch-spanning, staging-coupled operation — the opposite of an independent, local mutation. Therefore every state change is a potential cross-issue and cross-worktree collision, and the integration of one issue is forced to inspect and reconcile the path-state of all others.

## Scope Of The Framework Problem

The redesign must reach every surface that (a) reads lifecycle state by parsing a name prefix, or (b) advances lifecycle state by renaming a path. Confirmed surfaces:

**Issue skills — must change in BOTH `~/.claude/skills` and `~/.codex/skills` (mirror installs, kept in lockstep):**

- `seed-issue` / `tamdoma-seed-issue` — emits `P-draft-<slug>.md`; the seed-file name itself encodes state.
- `consult-issue` / `tamdoma-consult-issue` — canonical enumerator of the prefix set; routes the "next durable step" by prefix; performs prefix renames across the lifecycle.
- `implement-issue` / `tamdoma-implement-issue` — routes on `I-ready-*`, renames to `C-ready-*` on completion.
- `check-issue` / `tamdoma-check-issue` — expects `C-ready-*`/`C-fix-*`, renames to `C-fix-*` or `D-merge-*`.
- `merge-issue` / `tamdoma-merge-issue` — the NORMALIZE prefix-classification + stash/restore logic, the `D-merge-*` target resolution, the slug↔`worktree-<slug>` derivation, and the `D3`/`D7` edge cases.
- `explain-issue` / `tamdoma-explain-issue` — routes on the wildcard forms (`P-*`/`I-*`/`C-*`/`D-*`) to name the current stage.
- `tamdoma-app-seed` — references issue prefixes when slicing MVP work into repo-root `issues/`.

**Skill-local scripts (both trees):** `merge-issue/scripts/resolve-worktree.ts`, `merge-issue/scripts/merge-branch.ts`, `merge-issue/scripts/auto-commit-if-dirty.ts` — derive worktree/branch names and probe ancestry against `worktree-<slug>` and prefix-stripped slugs.

**Framework-repo scripts (`.claude/workflow/scripts/`):** `classify-merged-issue-roots.ts`, `audit-reference-index-drift.ts`, `check-merge-recipe-coverage.ts`, `contracts-verify.ts` — classify/audit issue roots by `D-merge`/lifecycle prefix.

**Out of representation but in flight:** the existing on-disk `<PREFIX>-<slug>/` folders must be migrated once to the new shape.

## Recommended Direction

Decouple identity from state. Concretely:

1. **Stable slug-only identity.** The issue root becomes `issues/<slug>/` and is never renamed after creation. The slug — already the durable token embedded inside today's prefixed names and inside `worktree-<slug>` — becomes the sole identifier.
2. **Per-issue state field.** Store lifecycle state in a small per-issue artifact, e.g. `issues/<slug>/state.yaml` with a `phase:` field (or YAML frontmatter on the canonical brief, consistent with the project's "YAML frontmatter + markdown" state-file convention). A transition is a one-line edit. **Per-issue file, not one central registry** — a single shared registry would merely relocate the collision to one hot file; disjoint per-issue files are what make concurrent edits non-colliding.
3. **State advances only on the issue's own branch/worktree.** `main` receives a phase change solely as the product of that issue's merge. This makes `main` structurally free of any other issue's in-flight state, so a merge can never pick up a foreign transition.
4. **One shared state helper.** Replace every scattered prefix parse and rename with a single source of truth — `getIssueState(slug)` / `setIssueState(slug, phase)` plus a validated phase enum and allowed-transition table — consumed identically by all issue skills and scripts in both trees.
5. **Regenerate the glanceable board.** The only thing the path prefix bought (status visible from a directory listing) is restored as a *derived* view rendered from the state fields (extend `admin-project-status` or a small read-only script). Derived, never committed, never collides.
6. **One-time migration.** Move each existing `<PREFIX>-<slug>/` → `<slug>/`, seed its `state.yaml` from the old prefix, and update the four workflow scripts + the worktree/branch derivation. This is the single intentional bulk rename — the explicit, one-time exception to "no renames."
7. **Retire the defenses.** Once state is no longer path-encoded, the NORMALIZE prefix-classification, the stash/restore parking dance, and the `D3`/`D7` edge cases lose their reason to exist and should be removed rather than carried forward.

**On structure / whether to split:** this is broad (24 skill folders + scripts + a shared helper + a generated view + a migration), but the pieces are *not* independently acceptable — a half-migrated state where some skills read the field while others still rename folders is broken. The sensible implementation sequence therefore has hard sequential acceptance barriers, not parallel leaves:

- **A. Foundation** — phase enum, `state.yaml` schema, `getIssueState`/`setIssueState` helper, stable-slug contract.
- **B. Read-side cutover** — every prefix parse → helper read (all issue skills + scripts, both trees, in lockstep).
- **C. Write-side cutover** — every transition rename → field edit; branch-scoped advancement.
- **D. Migration + derived board + defense removal.**

Because B cannot ship while C still renames (and vice-versa), this is intentionally **not** offered as a parallel `consult-issue` series; planning should treat it as one coordinated issue (or a strictly sequential series with explicit barriers), not parallelizable leaves.

## Acceptance Criteria

- No issue skill or script in either tree derives lifecycle state by parsing a directory/file name prefix; all read state through the shared helper.
- No lifecycle transition renames a git-tracked path; transitions are field edits to the issue's own `state.yaml`/frontmatter.
- Two issues advancing concurrently produce changes to disjoint files; neither appears in the other's `git status`.
- A `merge-issue` run on one issue completes without inspecting, stashing, restoring, or reconciling any other issue's lifecycle state, and the NORMALIZE prefix-classification / stash-restore branches are removed.
- An issue's folder path is invariant across its full lifecycle (creation → merge).
- The Claude (`~/.claude/skills`) and Codex (`~/.codex/skills`) copies are byte-equivalent in behavior; no tree reads the field while the other renames folders.
- A derived status view reproduces the at-a-glance board previously read from the directory listing.
- A clean one-time migration converts all existing prefixed issue roots, and the worktree/branch derivation + the four framework-repo classifier scripts operate on the new shape.

## Constraints And Exclusions

- **Representation only.** Operator-visible semantics — the set of states, their order, and routing behavior — stay identical. Only how state is stored changes.
- **No central registry file.** State must remain per-issue to preserve disjoint concurrent edits.
- **The migration rename is the sole sanctioned rename**, performed once; it is not a re-introduction of rename-as-transition.
- **Claude/Codex parity is mandatory** and must land atomically per surface; a mixed-representation install is a regression.
- **Excluded:** cleaning up the specific in-flight merge incident that exposed this (the parked stash and the two half-migrated foreign issues) — that is operational recovery, not part of the systemic fix.
- **Excluded:** any change to deliverable code, dual-consult planning semantics, or worktree isolation beyond what the state-representation change requires.

## Sanitized Evidence Summary

- A `merge-issue` integration of one issue had to stop because the primary checkout carried in-flight lifecycle renames of two unrelated issues that the run could not attribute; the framework's own NORMALIZE guard classified them as foreign staged renames.
- The same logical issue was simultaneously present at three different lifecycle prefixes across the committed tree, the working directory, and the staging index.
- Two consecutive read-only status inspections returned different lifecycle states for an unrelated issue, evidencing a concurrent worker renaming issue folders in the shared tree during another issue's merge.
- A targeted parking `git stash` errored because the pathspec named a lifecycle prefix the issue had already moved past.
- The lifecycle prefix scheme is parsed/routed in all six base issue skills, all six `tamdoma-*` variants, in both the Claude and Codex skills trees, plus skill-local merge scripts and four framework-repo workflow scripts.
- A later `merge-issue` integration of one issue into `main` produced six `CONFLICT (add/add)` plus `CONFLICT (rename/delete)` markers confined entirely to that issue's own `planning/` and `implementation/` bookkeeping, caused by `main` and the feature branch each holding the issue at its `D-merge-<slug>/` prefix after the upstream `P-draft → D-merge` rename; the deliverable code files auto-merged without conflict. The lifecycle rename, not the code, was the sole source of merge friction — and the conflicted files were deleted moments later as merged-issue cleanup.

### Skills
- `seed-issue`, `consult-issue`, `implement-issue`, `check-issue`, `merge-issue`, `explain-issue` (base) and their `tamdoma-*` variants, in both `~/.claude/skills` and `~/.codex/skills` (prefix routing / lifecycle renames).
- `tamdoma-app-seed` (references issue prefixes when handing MVP work into `issues/`).
- `merge-issue/scripts/{resolve-worktree,merge-branch,auto-commit-if-dirty}.ts` (slug↔`worktree-<slug>` derivation).

### Documentation
- `.claude/docs/reference-index.md` (merge-time lookup map; lists issue-skill rows).
- `.claude/docs/llm-context.md` (vocabulary surface).
- `.claude/docs/phase-lifecycle.md` (consulted — defines *blueprint* phases, not issue lifecycle prefixes).
- `.claude/docs/naming-convention.md` (consulted — defines *skill-category* prefixes, not issue-state prefixes).

### Workflow
- `.claude/workflow/orchestrator.md` (activation marker).
- `.claude/workflow/scripts/{classify-merged-issue-roots,audit-reference-index-drift,check-merge-recipe-coverage,contracts-verify}.ts` (classify issue roots by prefix).

### Principles
- None directly; this is a structural-representation change, not a category-standard change.

### Root Artifacts
- The repo-root `issues/` tree and the live `.claude/worktrees/` worktrees inspected during the triggering merge.

## Doc/Code Tensions

- **Undocumented load-bearing contract.** The issue-lifecycle prefix set (`P-draft` … `D-merge`) is a routing/state contract enforced across ~24 skill folders and 4+ scripts, yet it is not defined anywhere under `.claude/docs/`. Its only canonical statement is skill prose (`consult-issue` enumerates the set; `explain-issue` routes on `P-*`/`C-*`). The redesign should document the resolved state model in a docs surface and register it in the reference index.
- **Term overload — "prefix".** `naming-convention.md` uses "prefix" for the skill *category* (`[prefix]-<verb>-<object>`, e.g. `arch`/`dev`/`test`), while the issue skills use "prefix" for *lifecycle state*. These are unrelated concepts sharing a word.
- **Term overload — "phase".** `phase-lifecycle.md` uses "phase" for *blueprint workflow phases*; the issue skills use "lifecycle prefix" and "phase folder" (`planning/`, `implementation/`) for different things. The redesign should pick a precise term (recommended: **issue lifecycle phase**, stored in `state.yaml`) distinct from both the skill-category prefix and the blueprint phase.
- **Defenses-as-documentation.** `merge-issue`'s `D3` (three-way-prefix-drift) and the NORMALIZE stash/restore rules document a failure class that exists *only because* state is path-encoded. The redesign deletes the failure class, so these guards should be retired, not preserved.
