# Seeded Issue

> Portable pre-planning seed. Import via base `consult-issue` (point it at this file) inside the framework repo, where the issue skills are authored. Diagnosis + recommended direction only — stops before dual-consult planning.
>
> Scope note: this is a **global** issue. Its subject is the global issue-skill ecosystem installed in `~/.claude/skills` and `~/.codex/skills` and used across every project — not a framework-document contract. It is materialized via base `consult-issue` (not the framework-grounded `tamdoma-*` variant) and fixed from the framework repo only because that repo is the skills' source of truth.
>
> Target-state note: under the model this issue introduces, this seed file is named `issues/refactor-issues.md` (state-free). It still carries the legacy `P-draft-` prefix only because the current tooling that will materialize it has not been cut over yet — the prefix is removed by this very refactor.

## User Intent Snapshot

- **Requested change:** Refactor the entire "issue" skill family so that (a) lifecycle state stops living in git-tracked folder/file *names* and moves into a per-issue `state.yaml` field, (b) the duplicated base-vs-`tamdoma-*` skill variants collapse into one config-grounded skill per verb, (c) grounding becomes a portable, project-declared, enforced-by-default property instead of behavior hardcoded into a second skill copy, (d) the managed-worktree home moves out of Claude's namespace into a tool-neutral, automated `issues/worktrees/`, and (e) a new global `init-issues` skill scaffolds the self-contained `issues/` world in any project.
- **Outcome sought:** An issue has one stable identity (its slug) for its whole life, one file that holds its state, and one skill per verb that works in *any* project by reading a project-local grounding config. Advancing an issue is a one-line field edit on that issue's own branch — never a tracked rename, never a cross-issue collision, never a `main`-vs-worktree merge conflict over bookkeeping. The `issues/` folder becomes a self-contained world — config, state, seeds, worktrees, and plumbing — that any project gets by running one initializer.
- **Why this matters now:** During a live `tamdoma-merge-issue` run on `content-quality-conventions`, the primary checkout was polluted with in-flight lifecycle renames of two unrelated issues (`skill-path-resolution`, `04s-pr-prompt-intake`). Two consecutive read-only `git status` reads returned different index states for those issues — proof a concurrent worker was renaming their folders in real time. The merge could not safely proceed; a parking `git stash` errored against a stale prefix path; the operator concluded the representation itself is the defect. Separately, maintaining six base + six `tamdoma-*` skills (×2 trees = 24 folders) that differ *only* by a hardcoded grounding block is a standing DRY violation and a guaranteed drift source. And the managed-worktree plumbing is itself duplicated across both tool trees and pinned under `.claude/worktrees/`, tying a tool-neutral isolation mechanism to one tool's namespace.
- **Coverage requirement (operator-stated):** The redesign must encompass *every* "issue" skill in BOTH the global Claude skills tree (`~/.claude/skills`) AND the Codex skills tree (`~/.codex/skills`), wherever prefix-parsing/routing or folder-rename transitions occur, plus the skill-local and framework-repo scripts that derive state from those names. Scattered prefix parsing collapses into one shared definition. The base and `tamdoma-*` variants merge into a single config-grounded skill per verb (24 folders → 12). Beyond the prefix/grounding surfaces, the redesign also relocates the managed-worktree home (`.claude/worktrees/` → tool-neutral `issues/worktrees/`) with its plumbing project-local in `issues/.scripts/` and its lifecycle automated, and adds a new global `init-issues` skill that scaffolds the self-contained `issues/` world in any project.

## Observed Symptom

The issue lifecycle state is one of `P-draft`, `P-synth`, `I-draft`, `I-synth`, `I-ready`, `C-ready`, `C-fix`, `D-merge`, and it is stored as the leading token of the issue root directory name (`<PREFIX>-<slug>/`), of the portable seed file (`P-draft-<slug>.md`), and of materialized series leaf files (`P-draft-<NN><mode>-<slug>.md`). Because those paths are tracked by git, each transition is a `git mv` of a tracked path. In practice this produces:

1. **Cross-issue merge pollution.** A merge of issue A inspects the whole `issues/` tree. In-flight renames of issues B and C show up as staged renames the A-merge cannot attribute, so it must stop and park them.
2. **Three-way prefix drift.** For one slug, the committed `HEAD` tree, the working-tree directory on disk, and the staged index can each show a *different* prefix (observed: `HEAD = P-draft`, index-staged = `I-ready`, on-disk untracked = `C-fix`). The same logical issue exists at multiple prefixes at once.
3. **Concurrent-agent races.** Two agents advancing two different issues both rename folders in the shared `issues/` namespace. One agent's `git add`/`git mv` mutates the tree while another agent's merge is mid-inspection.
4. **Parking commands break on stale prefixes.** A targeted `git stash push -- issues/<PREFIX>-<slug>/` errors with `pathspec did not match any files` the moment the prefix has already moved.
5. **Reference fragility.** Any path or link to an issue folder is invalidated the instant the issue's state advances, because the directory name changed.
6. **Self-conflict on the issue's own prefix rename at integration.** When `main` advances an issue's prefix while that issue's feature branch independently carries the same later-prefix tree, the integrating `git merge` resolves the lifecycle rename as a tree conflict: bookkeeping files report `CONFLICT (add/add)` on the new prefixed path plus `CONFLICT (rename/delete)` on the old one. The deliverable code auto-merges cleanly; the only conflicts are in the state-encoding folder itself — and they must be hand-resolved over files the merge is about to delete.

A second, independent symptom motivates the same refactor pass:

7. **Variant duplication.** Each issue verb ships twice — a base skill and a `tamdoma-*` skill — that are byte-identical except for a hardcoded framework-grounding block. The grounding (which docs to read, the terminology-against-vocabulary discipline, the anchor capture) is welded into a second skill copy rather than expressed as project configuration. This forces 24 skill folders to drift in lockstep by hand and prevents the skills from grounding in *any* other project.

A third symptom motivates the worktree relocation:

8. **Tool-pinned, duplicated, manual worktrees.** Managed worktrees live under `.claude/worktrees/` — one tool's namespace — even though Codex works the same issue folders. The plumbing that resolves and commits those worktrees is duplicated across both skill trees, and worktree create/teardown are manual steps rather than automatic consequences of entering implementation and merging.

## Expected Behavior

- A lifecycle transition changes only a small, issue-local artifact (`state.yaml`); it never renames a tracked path and never restructures the `issues/` tree.
- Two issues advancing concurrently touch disjoint files, so their changes can never collide or be misattributed.
- A merge of one issue is blind to the lifecycle state of every other issue.
- `main` only ever observes an issue's new lifecycle state as the *result* of that issue's own merge.
- An issue's stable identity (its slug) is durable: links and paths remain valid across its entire lifecycle.
- One skill per verb works in any project. Grounding is declared once per project in a committed config file the skill reads; it is enforced by default and only skipped when the operator explicitly records that choice.
- Claude and Codex can work the same issue folder concurrently without racing on state, because state changes only at single-writer transition points while the two consultants write disjoint files.
- Worktrees live under a tool-neutral `issues/worktrees/<slug>/`, are created automatically when an issue enters implementation and pruned automatically at merge, and are driven by one project-local plumbing copy both tools invoke.
- Any project can stand up the whole `issues/` world by running one initializer; the consuming skills refuse to run un-initialized rather than guessing.

## Violated Framework Intent

The framework's intent is that issues are developed in isolation — each in its own branch/worktree — and integrated independently through the dual-consult → implement → check → merge lifecycle. That isolation promise assumes each issue's bookkeeping is *independently mutable* and that integrating one issue does not require reconciling another's in-flight state.

Encoding mutable lifecycle state in a git-tracked path breaks that promise at the representation layer: the volatile field (state) is bolted onto the durable identity (the tracked path), so a per-issue state change becomes a global tree edit. The framework then has to *defend* against its own representation — the entire `merge-issue` NORMALIZE stash/restore block, the `consult-issue` duplicate-state guard and issue-state-sync rule, plus the documented `D3` (three-way-prefix-drift) and `D7` (patch-capture-across-reset) edge cases exist solely to cope with path-as-state. Those guards are symptoms of the violated intent, not the cure.

The framework's grounding intent is that skills ground in the *project's* published documentation. The current implementation hardcodes that grounding into a parallel `tamdoma-*` skill bound to one framework checkout, which both violates DRY and prevents the grounding mechanism from being reused in any other project — the opposite of a framework intended to be applied broadly. The same intent of tool-neutral isolation is broken by pinning worktrees to `.claude/worktrees/` and duplicating their plumbing per tool.

## Ownership And Scope

This is a **global** issue: its subject is the issue-workflow skill ecosystem that lives in both global user trees (`~/.claude/skills`, `~/.codex/skills`) and is used across every project — `seed-issue`, `consult-issue`, `implement-issue`, `check-issue`, `merge-issue`, `explain-issue`, their `tamdoma-*` variants, their skill-local scripts, plus the framework-repo workflow scripts that classify issues by prefix. It is therefore materialized via **base `consult-issue`**, not the framework-grounded `tamdoma-*` variant: the failing contracts (path-as-state, grounding-as-a-second-skill, tool-pinned worktrees) are properties of the *global* skill system, not of any framework document.

It is nonetheless authored and fixed from the framework repo, because that repo is the canonical source of truth for the skills before they install into the two global trees, and it is where the universal `issues/` world (config + plumbing) is maintained upstream. No consumer-application internals are required to reproduce or fix it; a consumer merely *triggers* the collision by running the workflow. The fix is made here and propagates to every install.

## Broken Systemic Contract

**Contract A — independent mutability:** Issue lifecycle state must be independently mutable per issue and must never collide across concurrent issue work; integrating one issue must not require reconciling another issue's state. *Broken because* state is a renamed, git-tracked path, and renaming a tracked path is a tree-wide, branch-spanning, staging-coupled operation — the opposite of an independent, local mutation.

**Contract B — portable grounding:** Grounding is a property of the *project*, declared once and read by a single skill, so the same skill works everywhere. *Broken because* grounding is hardcoded into a duplicate `tamdoma-*` skill bound to one checkout, forcing 24 lockstep folders and blocking reuse.

**Contract C — tool-neutral isolation:** Worktree isolation is a property of the *issue*, usable by whichever tool works it, with a single plumbing definition. *Broken because* the worktree home and plumbing are pinned to one tool's namespace and duplicated across both trees.

## Scope Of The Problem

The redesign reaches every surface that (a) reads lifecycle state by parsing a name prefix, (b) advances lifecycle state by renaming a path, (c) duplicates a skill solely to hardcode grounding, or (d) pins worktree location/plumbing to a single tool.

**Issue skills — both `~/.claude/skills` and `~/.codex/skills` (mirror installs, lockstep), merging base + `tamdoma-*` into one config-grounded skill per verb:**

- `seed-issue` (+ `tamdoma-seed-issue`) — emits the portable seed; the seed-file name itself encodes state.
- `consult-issue` (+ `tamdoma-consult-issue`) — canonical enumerator of the state set; routes by prefix; performs prefix renames; owns the duplicate-state guard, issue-state-sync rule, and active-worktree name-sync; materializes complex series with prefixed leaf file names and a `SERIES.md` State column; imports the portable seed into the issue folder.
- `implement-issue` (+ `tamdoma-implement-issue`) — routes on `I-ready-*`, renames to `C-ready-*`.
- `check-issue` (+ `tamdoma-check-issue`) — expects `C-ready-*`/`C-fix-*`, renames to `C-fix-*` or `D-merge-*`.
- `merge-issue` (+ `tamdoma-merge-issue`) — NORMALIZE prefix-classification + stash/restore, `D-merge-*` target resolution, slug↔`worktree-<slug>` derivation, `D3`/`D7` edge cases.
- `explain-issue` (+ `tamdoma-explain-issue`) — routes on the wildcard forms (`P-*`/`I-*`/`C-*`/`D-*`).
- `tamdoma-app-seed` — references issue prefixes when slicing MVP work into `issues/`.

**Skill-local scripts (both trees):** `merge-issue/scripts/{resolve-worktree,merge-branch,auto-commit-if-dirty}.ts` — derive worktree/branch names and probe ancestry against `worktree-<slug>` and prefix-stripped slugs; resolve worktrees under `.claude/worktrees/`. These relocate to project-local `issues/.scripts/`.

**Framework-repo scripts (`.claude/workflow/scripts/`):** `classify-merged-issue-roots.ts`, `classify-merge-for-docs-review.ts`, `audit-reference-index-drift.ts`, `check-merge-recipe-coverage.ts`, `contracts-verify.ts` — classify/audit issue roots by lifecycle prefix.

**Worktree subsystem (both trees + repo root):** the managed-worktree home `.claude/worktrees/` and the `.gitignore` rule that ignores it; the skill-local worktree plumbing; the create/teardown steps wired into the implement and merge entries.

**New global skill:** `init-issues` (both trees) — scaffolds the `issues/` world and owns the sole config builder; the five consuming skills gain a "run init-issues first" precondition.

**Out of representation but in flight:** the existing on-disk `<PREFIX>-<slug>/` folders (standalone issues and the `pr-blueprint-phasing` series) must be migrated once to the new shape, and any live `.claude/worktrees/` worktrees relocated once.

## Recommended Direction

Decouple identity from state, collapse the variants behind project config, make worktrees tool-neutral and automatic, package the whole `issues/` world behind one initializer, and ship it as a strictly sequential barrier series.

### Resolved model

1. **Stable slug-only identity.** The issue root is `issues/<slug>/`, created once and never renamed. The slug is the sole identifier; `worktree-<slug>` derivation becomes trivial and stable.
2. **Dedicated per-issue `state.yaml`.** A small file touched only at transitions, holding `slug`, `phase` (one of the same eight values, semantics and order unchanged), `branch`, `source_seed`, `created`, and optional `series`. A transition is a one-line edit. Per-issue file (disjoint) — never a global registry.
3. **Series state in the master folder.** A series carries one `issues/<series-slug>/state.yaml` keyed by leaf slug (line-disjoint), `SERIES.md` becomes a pure structural index with no State column, and leaf folders keep their immutable `<NN><mode>-` order markers but drop the lifecycle token. This is a deliberate, narrower exception to "fully disjoint files," scoped to one coordinated series whose leaves run in waves.
4. **Branch-scoped advancement.** State changes only on the issue's own branch/worktree; `main` receives a phase change solely as the product of that issue's merge. Concurrency is safe: dual-consult writes go to disjoint `claude.md`/`codex.md`, and `state.yaml` is written only at single-agent transition points.
5. **Skill-owned definition + a project-local TS module.** The canonical phase set, `state.yaml` schema, and allowed-transition table are *defined* by the skill system itself — `consult-issue` is the owning enumerator; the other skills defer to it. The executable form is one small TS module living **project-local in `issues/.scripts/`**, imported by the five framework scripts and (until they relocate there) the skill-local scripts. One law, two forms; the module is reproduced into every project by `init-issues`, needing no per-project lifecycle doc.
6. **One config-grounded skill per verb.** Base + `tamdoma-*` merge into a single skill per verb (24 → 12 folders, both trees lockstep). Grounding is driven by a committed, tool-neutral `issues/config.yaml` that declares explicit grounding paths (`index` and/or `docs`, project-flexible, no runtime auto-discovery). Because the config ships *inside* the framework, any consumer who fetches the framework already has it — preserving framework grounding without a fragile separate-checkout resolver.
7. **Grounding enforced by default; no lazy fallback.** Every consuming skill checks for `issues/config.yaml`. If present, it grounds per the declared paths, or runs ungrounded when the file records `grounding: none`. If absent, the skill does **not** silently fall back and does **not** run an on-first-use bootstrap: it halts with "run `init-issues` first." The discover→propose→confirm that builds the config lives in exactly one place — the `init-issues` skill (item 12) — so there is a single setup path, not a lazy one scattered across every verb.
8. **State-free portable seed.** `seed-issue` writes one lightweight, state-free `issues/<slug>.md` in the consumer repo (the operator's PR-substitute). The full `issues/<slug>/` folder + `state.yaml` is born at *import* time inside the framework repo via `consult-issue` — workflow scaffolding never leaks into consumer apps. `seed-issue` stays subsystem-free: it does not require `init-issues` and works in a bare repo.
9. **Retire the defenses.** Once state is no longer path-encoded, delete the `merge-issue` NORMALIZE prefix-classification + stash/restore, the `D3`/`D7` edge cases, and the `consult-issue` duplicate-state guard, issue-state-sync rule, and active-worktree name-sync rule.
10. **One-time bulk migration.** Populate `state.yaml` onto every existing issue early (additive, no rename), then perform the single sanctioned prefix-strip rename last (`<PREFIX>-<slug>/` → `<slug>/`, standalone and series).
11. **Tool-neutral worktree home + lifecycle automation.** Managed worktrees move from the Claude-namespaced `.claude/worktrees/` to the tool-neutral `issues/worktrees/`, and the worktree plumbing relocates into the project-local `issues/.scripts/` so both Claude and Codex invoke one copy. One worktree per issue/leaf, named by slug; it is auto-created when the issue enters implementation (`I-ready`) and auto-pruned at merge (`D-merge`). The `.gitignore` rule moves with the home; any live worktrees relocate once.
12. **`init-issues` scaffolder.** A new global skill (both trees) initializes the self-contained `issues/` world once per project — folder, interactively-built `config.yaml`, `worktrees/`, project-local `.scripts/` stamped from the canonical copy, and the gitignore rule — and is the sole home of the discover→propose→confirm config builder. It is idempotent/additive (never clobbers an existing config or issue). The five consuming skills (`consult`, `implement`, `check`, `merge`, `explain`) fail fast with "run `init-issues` first" when no config is present; `seed-issue` stays subsystem-free.

### Out of scope for this issue

- **The derived status board.** The at-a-glance view previously read from the directory listing is intentionally deferred to a separate later issue, not built here.
- **`issues/open/` relocation + folder-lifecycle cleanup.** Relocating active issue folders under `issues/open/` (leaving `issues/` root machinery-only) and **deleting** each whole issue/series folder on merge so `open/` empties as issues resolve is deferred to a separate standalone (non-series) issue, seeded at `issues/P-draft-relocate-issues-open.md`. Deletion, not archiving (operator decision; the reasoning trail then lives only in git history). Remove the *whole* issue or series at once, never partial series leaves, to avoid the `assertSeriesMatchesPhysical` collision. Orthogonal to the state-from-names thesis; runs after this series integrates (needs slug-only paths from leaf 04 and merge automation from leaf 05). Note: the hoped-for path-resolver seam was **not** captured before `02-read-cutover` merged — issue-folder/series paths are still built by scattered `path.join` sites in `issues/.scripts/lifecycle.ts` — so centralizing them behind one resolver is that issue's first (small, single-file) step, not a free inheritance.

### Sequencing constraint (load-bearing)

Read-cutover cannot ship while writes still rename, and vice versa. Read-cutover also requires `state.yaml` to already hold data. Therefore: foundation seeds `state.yaml` additively onto existing issues and stands up the project-local `issues/.scripts/` module; the read leaf switches all reads to `state.yaml` while writes dual-maintain name+field; the write leaf freezes names and merges the variants; the migrate leaf performs the single sanctioned prefix-strip rename and removes the dual-maintenance scaffolding and the now-dead defenses. The worktree leaf then relocates and automates worktrees on top of the now-unified merge skill and slug-only paths; and the initializer leaf packages the finished `issues/` world and wires the fail-fast guard last, since it can only scaffold plumbing the earlier leaves have built. These hard barriers make the work a strictly sequential six-leaf series (`01 → 02 → 03 → 04 → 05 → 06`), not parallel leaves.

### Issue Series Breakdown

```yaml
series_slug: issue-state-refactor
phases:
  - phase_folder: 01-foundation
    parallelization_claim:
      files_disjoint: single sequential leaf
      runtime_independent: single sequential leaf
      acceptance_independent: single sequential leaf
    dependency_barrier: none - series entry point
    is_integration_phase: false
    leaves:
      - leaf_slug: state-foundation
        leaf_file: P-draft-01s-state-foundation.md
        execution_mode: sequential
        summary: Introduce the new primitives with zero behavior cutover - the eight-phase enum as data, the state.yaml and issues/config.yaml schemas, the consult-issue-owned phase/transition definition plus one shared TS module placed in the new project-local issues/.scripts/, the state-free seed naming, this repo's own issues/config.yaml, and an additive state.yaml seeded onto every existing issue.
        scope: state.yaml schema and series-master state.yaml schema; issues/config.yaml schema; the consult-issue-owned phase/transition definition; one TS module created in project-local issues/.scripts/ (the new plumbing home) intended for the five framework scripts and three skill-local scripts; this repo's concrete issues/config.yaml; additive state.yaml population for existing issues with folder names untouched.
        observed_symptom: There is no per-issue state field, no project grounding config, and no project-local plumbing home; state and grounding both live in names and duplicate skill copies.
        expected_behavior: Every issue carries an authoritative state.yaml, the repo carries one issues/config.yaml and a project-local issues/.scripts/ holding the lifecycle module, and one definition expresses the lifecycle - while all existing folder names and all current read/write behavior remain unchanged.
        recommended_direction: Add the schemas, the owned definition, the TS module under issues/.scripts/, this repo's issues/config.yaml, and the additive state.yaml population; change no routing or rename behavior yet; build no lazy on-first-use bootstrap, since the config builder lands in leaf 06.
        acceptance_criteria: Every existing issue has a correct state.yaml matching its current prefix; issues/config.yaml and issues/.scripts/ exist; no skill or script yet reads or writes state through the new surfaces; folder names are byte-unchanged.
        constraints_and_exclusions: No prefix parse is rerouted and no rename is removed in this leaf; population is additive only; no lazy config bootstrap is built here; the status board is excluded.
  - phase_folder: 02-read-cutover
    parallelization_claim:
      files_disjoint: single sequential leaf
      runtime_independent: single sequential leaf
      acceptance_independent: single sequential leaf
    dependency_barrier: 01-foundation merged to main
    is_integration_phase: false
    leaves:
      - leaf_slug: read-cutover
        leaf_file: P-draft-02s-read-cutover.md
        execution_mode: sequential
        summary: Switch every lifecycle-state READ across all issue skills (both trees) and all eight scripts from name-prefix parsing to the shared issues/.scripts/ definition module reading state.yaml, while writes continue to dual-maintain the legacy name alongside the field.
        scope: every prefix-parse / name-classification read site in seed/consult/implement/check/explain/merge skills in both trees, plus the five framework scripts and three skill-local scripts, rewired to import the issues/.scripts/ module; transition writes updated to edit state.yaml in addition to the existing rename.
        observed_symptom: Lifecycle state is read by parsing tracked names, so reads are tied to volatile paths.
        expected_behavior: All reads resolve state through the shared issues/.scripts/ module against state.yaml; writes keep name and field in sync so reads always have data.
        recommended_direction: Replace every read-by-prefix with a read-through-module; make every transition write both the rename and the state.yaml edit as a temporary bridge.
        acceptance_criteria: No read site derives state from a name; both trees and all scripts read identically through the module; dual-maintained name and field never disagree after a transition.
        constraints_and_exclusions: Writes still rename in this leaf; variant merge and defense removal are out of scope here; the status board is excluded.
  - phase_folder: 03-write-cutover-unify
    parallelization_claim:
      files_disjoint: single sequential leaf
      runtime_independent: single sequential leaf
      acceptance_independent: single sequential leaf
    dependency_barrier: 02-read-cutover merged to main
    is_integration_phase: false
    leaves:
      - leaf_slug: write-cutover-unify
        leaf_file: P-draft-03s-write-cutover-unify.md
        execution_mode: sequential
        summary: In one rewrite pass per skill, stop every transition from renaming and make it a branch-scoped state.yaml edit, and merge each base plus tamdoma variant into a single config-grounded skill per verb (24 folders to 12) with grounding enforced by default and the grounding-none opt-out honored.
        scope: every transition-rename site becomes a state.yaml edit on the issue's own branch; base and tamdoma-* variants merge to one skill per verb in both trees; seed-issue emits a state-free issues/slug.md and consult-issue builds the folder at import; series materialization writes a master state.yaml and a state-free SERIES.md with order-marker-only leaf folders.
        observed_symptom: Transitions rename tracked paths and grounding is hardcoded into duplicate skills.
        expected_behavior: Transitions are one-line field edits on the issue branch; one skill per verb grounds from issues/config.yaml on any project; folder names are now frozen.
        recommended_direction: Rewrite each skill once to drop renames and absorb its tamdoma variant behind the config check; freeze names; cut series materialization over to the master state.yaml.
        acceptance_criteria: No skill renames a path to transition; exactly twelve issue skill folders remain across the two trees; grounding activates from config and the recorded opt-out is honored; new series materialize state-free.
        constraints_and_exclusions: The legacy prefixes still sit on existing folders until the next leaf; defense removal, the bulk rename, the worktree relocation, and the init-issues skill are out of scope here; the status board is excluded.
  - phase_folder: 04-migrate-and-retire
    parallelization_claim:
      files_disjoint: single sequential leaf
      runtime_independent: single sequential leaf
      acceptance_independent: single sequential leaf
    dependency_barrier: 03-write-cutover-unify merged to main
    is_integration_phase: false
    leaves:
      - leaf_slug: migrate-and-retire
        leaf_file: P-draft-04s-migrate-and-retire.md
        execution_mode: sequential
        summary: Perform the single sanctioned one-time prefix-strip rename of every existing issue root and series leaf to slug-only paths, then delete the now-dead rename-coping defenses and the dual-maintenance bridge.
        scope: bulk rename <PREFIX>-<slug>/ to <slug>/ for standalone issues and the pr-blueprint-phasing series leaves; remove the dual-write bridge from leaf 02; delete merge-issue NORMALIZE stash/restore, D3 and D7, and the consult-issue duplicate-state guard, issue-state-sync rule, and active-worktree name-sync rule.
        observed_symptom: Existing folders still carry prefixes and the framework still carries defenses that only exist to cope with path-as-state.
        expected_behavior: Every issue path is slug-only and invariant; no defense or bridge for path-as-state remains anywhere in either tree or the framework scripts.
        recommended_direction: Run the one sanctioned bulk rename, then strip the bridge and the defenses in the same pass.
        acceptance_criteria: No <PREFIX>-<slug>/ path remains; no NORMALIZE, D3, D7, duplicate-state-guard, state-sync, or name-sync logic remains; a merge of one issue never inspects another issue's state.
        constraints_and_exclusions: This is the sole sanctioned prefix-strip rename and is not a reintroduction of rename-as-transition; worktree relocation and the init-issues skill are out of scope here; the status board remains deferred to a separate later issue.
  - phase_folder: 05-worktree-relocate-automate
    parallelization_claim:
      files_disjoint: single sequential leaf
      runtime_independent: single sequential leaf
      acceptance_independent: single sequential leaf
    dependency_barrier: 04-migrate-and-retire merged to main
    is_integration_phase: false
    leaves:
      - leaf_slug: worktree-relocate-automate
        leaf_file: P-draft-05s-worktree-relocate-automate.md
        execution_mode: sequential
        summary: Move the managed-worktree home from .claude/worktrees/ to the tool-neutral issues/worktrees/, relocate the worktree plumbing into the project-local issues/.scripts/ so both Claude and Codex invoke one copy, and automate the worktree lifecycle - auto-create one worktree per issue/leaf when it enters implementation (I-ready) and auto-prune it at merge (D-merge).
        scope: gitignore swaps .claude/worktrees/ for issues/worktrees/; the worktree-resolution and auto-commit plumbing relocates from the skill folders into issues/.scripts/ (joining the lifecycle module) and its path filter flips to issues/worktrees/; a new create script (git worktree add issues/worktrees/<slug>) wires into the implement entry at I-ready and records the branch in state.yaml; a prune step (git worktree remove) wires into the unified merge skill at D-merge; any live .claude/worktrees/ worktrees are relocated once.
        observed_symptom: Worktrees live under the Claude-namespaced .claude/worktrees/, their plumbing is duplicated across both skill trees, and create and teardown are manual.
        expected_behavior: Worktrees live under tool-neutral issues/worktrees/<slug>/, created automatically at I-ready and pruned at D-merge by one project-local script set both tools call; no .claude/worktrees/ path and no duplicated worktree plumbing remain.
        recommended_direction: Relocate the worktree home and plumbing into issues/, flip the resolver filter, add automated create-at-I-ready and prune-at-D-merge, and migrate any live worktrees once.
        acceptance_criteria: No .claude/worktrees/ reference remains in either tree or the scripts; worktree plumbing exists once under issues/.scripts/ and is invoked by both Claude and Codex; entering implementation auto-creates issues/worktrees/<slug>/ on the issue's branch; a completed merge auto-removes it; state.yaml records the worktree branch.
        constraints_and_exclusions: Depends on the unified merge skill from leaf 03 and slug-only paths from leaf 04; changes worktree location and lifecycle automation only, not isolation semantics; the init-issues skill and the status board are out of scope here.
  - phase_folder: 06-init-issues-skill
    parallelization_claim:
      files_disjoint: single sequential leaf
      runtime_independent: single sequential leaf
      acceptance_independent: single sequential leaf
    dependency_barrier: 05-worktree-relocate-automate merged to main
    is_integration_phase: false
    leaves:
      - leaf_slug: init-issues-skill
        leaf_file: P-draft-06s-init-issues-skill.md
        execution_mode: sequential
        summary: Add a new global init-issues skill (both trees) that initializes the self-contained issues subsystem once per project - scaffolding the folder, interactively building issues/config.yaml via discover-propose-confirm, creating worktrees/ and the project-local .scripts/ stamped from the canonical framework copy, and registering the gitignore entry - and wire a fail-fast precondition into the five consuming issue skills so they halt with run-init-issues-first when no config is present, with seed-issue exempt.
        scope: new init-issues skill folder in both ~/.claude/skills and ~/.codex/skills; the interactive discover-propose-confirm config builder lives only here; idempotent and additive scaffolding that never clobbers an existing config or issue; the five subsystem skills (consult, implement, check, merge, explain) gain a config-presence precondition that halts with a run-init-issues-first message; seed-issue stays subsystem-free.
        observed_symptom: There is no single entry point that sets up the issues world in a project, and after the lazy bootstrap was dropped nothing builds config.yaml for a fresh project.
        expected_behavior: Running init-issues once in any project produces a complete self-contained issues/ world (config, worktrees/, .scripts/, gitignore); the five consuming skills refuse to run without it and name the remedy; seed-issue still works in a bare repo.
        recommended_direction: Build the init-issues scaffolder carrying the canonical world template; move the discover-propose-confirm into it; add the config-presence fail-fast to the five consuming skills; leave seed-issue unguarded.
        acceptance_criteria: init-issues exists in both trees and scaffolds a complete world idempotently; the discover-propose-confirm runs only inside it; the five consuming skills halt with run-init-issues-first when config.yaml is absent and seed-issue does not; re-running init on an initialized project changes nothing.
        constraints_and_exclusions: Depends on the worktree home and project-local .scripts established in leaf 05; adds no new lifecycle state and no status board; the lazy on-first-use bootstrap is removed, not retained as a fallback.
```

## Acceptance Criteria

- No issue skill or script in either tree derives lifecycle state by parsing a directory/file name prefix; all read state through the shared `issues/.scripts/` module.
- No lifecycle transition renames a git-tracked path; transitions are field edits to the issue's own `state.yaml` (or the series master `state.yaml`).
- Two issues advancing concurrently produce changes to disjoint files; neither appears in the other's `git status`. Claude and Codex working one folder never race on state.
- A `merge-issue` run on one issue completes without inspecting, stashing, restoring, or reconciling any other issue's lifecycle state; the NORMALIZE, `D3`, `D7`, duplicate-state-guard, state-sync, and name-sync branches are gone.
- An issue's folder path is invariant across its full lifecycle (creation → merge).
- Exactly twelve issue skill folders remain across the two trees (one config-grounded skill per verb), and the Claude and Codex copies are behavior-equivalent.
- Grounding is enforced by default from `issues/config.yaml`; a missing config makes a consuming skill halt with "run init-issues first" (no silent fallback, no lazy bootstrap), and an explicit opt-out is persisted as `grounding: none`.
- `seed-issue` writes only a state-free single file in a consumer repo and runs without the subsystem initialized; the issue folder and `state.yaml` are created at import by `consult-issue`.
- A clean one-time migration converts all existing prefixed issue roots (standalone and the series) to slug-only paths with correct `state.yaml`, and the worktree/branch derivation + the five framework scripts operate on the new shape.
- Managed worktrees live under tool-neutral `issues/worktrees/<slug>/` with no `.claude/worktrees/` reference remaining; worktree plumbing exists once in `issues/.scripts/` and is invoked by both tools; entering implementation auto-creates the worktree and a completed merge auto-prunes it.
- A new global `init-issues` skill scaffolds the self-contained `issues/` world idempotently and owns the only config builder; the five consuming skills halt with "run init-issues first" when `config.yaml` is absent while `seed-issue` does not.

## Constraints And Exclusions

- **Representation + packaging only for semantics.** The set of states, their order, and routing behavior stay identical; only how state is stored, how grounding is configured, how the skills are packaged, and where worktrees live change.
- **No central state registry.** Standalone issue state stays per-issue; series state stays per-series in the master folder. No global registry.
- **The migration rename is the sole sanctioned rename**, performed once in the migrate leaf; it is not a reintroduction of rename-as-transition.
- **Claude/Codex parity is mandatory** and must land atomically per surface; a mixed-representation install is a regression.
- **Strictly sequential.** The six leaves have hard barriers (`01 → 02 → 03 → 04 → 05 → 06`); they are not parallelizable.
- **Grounding is explicit-paths-only at runtime.** Discovery is permitted solely inside `init-issues` as a one-time bootstrap aid that populates the confirmed config, never as runtime grounding.
- **Worktree change is location + automation only.** Isolation semantics, branch model, and dual-consult planning are unchanged beyond relocating the home and automating create/teardown.
- **Excluded:** the derived status board (deferred to a separate later issue); cleanup of the specific in-flight merge incident that exposed this; any change to deliverable code, dual-consult planning semantics, or worktree isolation beyond what the refactor requires.

## Sanitized Evidence Summary

- A `merge-issue` integration of one issue had to stop because the primary checkout carried in-flight lifecycle renames of two unrelated issues the run could not attribute; the framework's own NORMALIZE guard classified them as foreign staged renames.
- The same logical issue was simultaneously present at three different lifecycle prefixes across the committed tree, the working directory, and the staging index.
- Two consecutive read-only status inspections returned different lifecycle states for an unrelated issue, evidencing a concurrent worker renaming issue folders in the shared tree during another issue's merge.
- A targeted parking `git stash` errored because the pathspec named a lifecycle prefix the issue had already moved past.
- A later `merge-issue` integration produced six `CONFLICT (add/add)` plus `CONFLICT (rename/delete)` markers confined entirely to one issue's `planning/` and `implementation/` bookkeeping, caused by `main` and the feature branch each holding the issue at its `D-merge-<slug>/` prefix; the deliverable code auto-merged without conflict.
- The base and `tamdoma-*` seed skills were confirmed byte-identical below their grounding sections; the only delta is the hardcoded `Framework Context Anchor` / `Per-Skill Anchor Map` / `Activation And Fallback` / `Anchor Capture Format` block — establishing that grounding is the sole reason two variants exist.
- The lifecycle prefix scheme is parsed/routed in all six base issue skills, all six `tamdoma-*` variants, in both the Claude and Codex skills trees, plus three skill-local merge scripts and five framework-repo workflow scripts.
- The managed-worktree home is hardcoded to `.claude/worktrees/` in the worktree plumbing (`resolve-worktree.ts` filters on that path; `auto-commit-if-dirty.ts` builds it), and that plumbing is duplicated across both skill trees; the `.gitignore` ignores `.claude/worktrees/`.

### Skills
- `seed-issue`, `consult-issue`, `implement-issue`, `check-issue`, `merge-issue`, `explain-issue` (base) and their `tamdoma-*` variants, in both `~/.claude/skills` and `~/.codex/skills` (prefix routing / lifecycle renames / grounding duplication).
- `tamdoma-app-seed` (references issue prefixes when handing MVP work into `issues/`).
- `merge-issue/scripts/{resolve-worktree,merge-branch,auto-commit-if-dirty}.ts` (slug↔`worktree-<slug>` derivation; `.claude/worktrees/` resolution).
- New `init-issues` skill (both trees) — subsystem initializer.

### Documentation
- `.claude/docs/reference-index.md` (merge-time lookup map; lists issue-skill rows; will register the owning skill as the lifecycle authority).
- `.claude/docs/llm-context.md` (vocabulary surface).
- `.claude/docs/phase-lifecycle.md` (consulted — defines *blueprint* phases, not issue lifecycle prefixes).
- `.claude/docs/naming-convention.md` (consulted — defines *skill-category* prefixes, not issue-state prefixes).

### Workflow
- `.claude/workflow/orchestrator.md` (activation marker).
- `.claude/workflow/scripts/{classify-merged-issue-roots,classify-merge-for-docs-review,audit-reference-index-drift,check-merge-recipe-coverage,contracts-verify}.ts` (classify issue roots by prefix).

### Principles
- None directly; this is a structural-representation, packaging, configuration, and worktree-location change, not a category-standard change.

### Root Artifacts
- The repo-root `issues/` tree (standalone issues + the `pr-blueprint-phasing` series) and the live worktrees inspected during the triggering merge, which relocate from `.claude/worktrees/` to `issues/worktrees/`.
- The new `issues/config.yaml` (project-level grounding config, committed, shipped with the framework), the project-local `issues/.scripts/` plumbing home, and the `issues/worktrees/` worktree home.

## Doc/Code Tensions

- **Undocumented load-bearing contract.** The issue-lifecycle state set (`P-draft` … `D-merge`) is a routing/state contract enforced across ~24 skill folders and 5 scripts, yet it is defined nowhere under `.claude/docs/`. Its only canonical statement is skill prose. The redesign consolidates the definition into the owning skill (`consult-issue`) plus the shared `issues/.scripts/` module and registers a pointer in `reference-index.md`, rather than scattering it.
- **Term overload — "prefix".** `naming-convention.md` uses "prefix" for the skill *category* (`[prefix]-<verb>-<object>`); the issue skills use "prefix" for *lifecycle state*. Unrelated concepts sharing a word; the redesign retires the lifecycle "prefix" in favor of the `state.yaml` `phase` field.
- **Term overload — "phase".** `phase-lifecycle.md` uses "phase" for *blueprint workflow phases*; the issue skills use "phase folder" (`planning/`, `implementation/`) and lifecycle prefix for different things. The resolved term is **issue lifecycle phase**, stored in `state.yaml`, distinct from both the skill-category prefix and the blueprint phase.
- **Grounding duplicated instead of configured.** The base/`tamdoma-*` split encodes a *project* property (which docs to ground in) as a *second skill copy*. The redesign expresses it as `issues/config.yaml`, collapsing 24 folders to 12 and making grounding portable; the previously fragile cross-repo grounding resolver is replaced by shipping the config inside the framework.
- **Worktree home pinned to a tool namespace.** The worktree plumbing hardcodes `.claude/worktrees/`, coupling a tool-neutral isolation mechanism to one tool and duplicating the plumbing per tree. The redesign moves the home to `issues/worktrees/` and the plumbing to one project-local `issues/.scripts/` copy.
- **Defenses-as-documentation.** `merge-issue`'s `D3`/`D7`/NORMALIZE rules and `consult-issue`'s duplicate-state guard, issue-state-sync rule, and active-worktree name-sync rule document a failure class that exists *only because* state is path-encoded. The redesign deletes the failure class, so these guards are retired, not preserved.
