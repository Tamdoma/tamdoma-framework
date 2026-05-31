# Planning Brief - read-cutover

> Phase: planning. Canonical decision brief for series leaf `02-read-cutover` of `issue-state-refactor`.
> Leaf seed: `issues/issue-state-refactor/02-read-cutover/P-draft-02s-read-cutover.md`
> Parent seed: `issues/P-draft-refactor-issues.md`
> Inherited barrier: `01-foundation` must be merged to main before this leaf begins (it is at `D-merge`).
> Status: `I-draft`. Planning synthesis approved by the user; the leaf advanced `P-synth → I-draft`. The decision below is settled (all five gates resolved). Implementation consult is next: both implementation consultant positions, one rebuttal round each, then implementation synthesis.

## User Intent Snapshot

- **Requested change:** Cut over every lifecycle-state **READ** across all issue skills (both `~/.claude/skills` and `~/.codex/skills` trees) and all eight scripts (five framework-repo scripts + three `merge-issue` skill-local scripts) from name-prefix parsing to reading `state.yaml` through the shared `issues/.scripts/lifecycle.ts` module — while every **WRITE** continues to dual-maintain the legacy folder/seed name alongside the new `state.yaml` field.
- **Outcome sought:** No read site derives lifecycle state from a tracked path/name; both trees and all scripts resolve state identically through the module against `state.yaml`; and because every transition now writes both the rename and the `state.yaml` edit, the dual-maintained name and field never disagree after a transition.
- **Why this matters now:** This is the second hard barrier of the strictly sequential series. Reads cannot move until `state.yaml` already holds data (delivered by leaf 01) and the shared module exists to read it (delivered by leaf 01). Writes cannot stop renaming (leaf 03) until reads no longer depend on the name. Read-cutover is the load-bearing middle step that lets the representation flip without a flag day: the name and the field are kept in lockstep so a reader can switch sources with zero behavior change.
- **Constraints and exclusions:** Writes still rename in this leaf (the dual-write bridge); the base↔`tamdoma-*` variant merge is leaf 03; defense removal (NORMALIZE / D3 / D7 / duplicate-state guard / state-sync / name-sync) and the one-time prefix-strip migration are leaf 04; the worktree relocation is leaf 05; the `init-issues` skill and its fail-fast precondition are leaf 06; the status board is excluded entirely. Pre-import portable root `.md` seeds stay state-free.
- **Decision trigger:** Leaf 01 explicitly deferred one load-bearing decision to this leaf — whether `framework:verify`-wired scripts may import up from `issues/.scripts/lifecycle.ts` or must read the lifecycle law through a framework-owned path. This brief is decided when that boundary is resolved and the bridge dual-write mechanism is specified.

## Observed Symptom

Lifecycle state is read by parsing tracked names (folder prefixes, seed-file prefixes, and `SERIES.md` State-column cells), so every read is tied to a volatile path that changes on each transition.

## Expected Behavior

All reads resolve state through the shared `issues/.scripts/lifecycle.ts` module against `state.yaml`; writes keep name and field in sync so reads always have data to resolve, and the two never disagree after a transition.

## Scope Of The Leaf

- **Read sites — both global skill trees (lockstep).** Every prefix-parse / name-classification *read* instruction in `seed-issue`, `consult-issue`, `implement-issue`, `check-issue`, `explain-issue`, `merge-issue` (and their `tamdoma-*` variants) is rewritten to resolve the current phase from `state.yaml` through the module instead of from a name prefix. (Variant *merge* is leaf 03; this leaf only changes the read source inside whatever variants exist today.)
- **Read sites — five framework-repo scripts** under `.claude/workflow/scripts/`: `classify-merged-issue-roots.ts`, `classify-merge-for-docs-review.ts`, `audit-reference-index-drift.ts`, `check-merge-recipe-coverage.ts`, `contracts-verify.ts` — rewired so the lifecycle-state *value* comes from the module/`state.yaml`, not from a re-implemented prefix table.
- **Read sites — three `merge-issue` skill-local scripts** in both trees: `resolve-worktree.ts`, `merge-branch.ts`, `auto-commit-if-dirty.ts` — rewired to import the lifecycle module for any state/branch derivation.
- **Bridge writes.** Every transition write that today renames a path is updated to *also* edit `state.yaml` (and the series-master `state.yaml` / `SERIES.md` for series leaves). This requires the module to gain a minimal transition **writer** (it currently exposes parsers only).
- **Bridge invariant.** A consistency check guarantees the dual-maintained name and field agree per artifact after every transition.

## Non-Goals

- No write stops renaming; transitions still perform the legacy rename (leaf 03 freezes names).
- No base↔`tamdoma-*` variant merge; no collapse from 24→12 folders (leaf 03).
- No removal of any defense: NORMALIZE stash/restore, D3, D7, duplicate-state guard, issue-state-sync rule, active-worktree name-sync rule all stay (leaf 04).
- No one-time prefix-strip bulk rename (leaf 04).
- No worktree home relocation or lifecycle automation (leaf 05).
- No `init-issues` skill and no "run init-issues first" fail-fast precondition (leaf 06).
- No status board.
- No redesign of how issue roots are *discovered* beyond what the name-freeze later forces; this leaf moves the state-*value* read, not the discovery mechanism (see Decision Gate 2).

## Deliverables

1. A minimal transition **writer** added to `issues/.scripts/lifecycle.ts` (per-issue `state.yaml` write + series-master leaf-phase write), plus colocated self-test coverage.
2. Rewired state-*value* reads in the five framework-repo scripts, sourcing phase from the module/`state.yaml`.
3. Rewired state/branch reads in the three `merge-issue` skill-local scripts (both trees), importing the module.
4. Rewritten read instructions in the six issue skills + their `tamdoma-*` variants (both trees), resolving phase from `state.yaml` via the module.
5. Updated transition-write instructions in the skills: perform the existing rename **and** the `state.yaml` edit at each transition (the dual-write bridge).
6. A bridge consistency assertion (name-prefix == `state.yaml` phase == `SERIES.md` State cell) wired into verification.
7. The resolved `framework:verify` import-vs-adapter decision (Decision Gate 1) applied uniformly.

## Inputs Reviewed

- Leaf seed `issues/issue-state-refactor/02-read-cutover/P-draft-02s-read-cutover.md`
- Parent seed `issues/P-draft-refactor-issues.md` (resolved model items 4-9; sequencing constraint; acceptance criteria)
- Sibling leaf 01 (merged): `issues/issue-state-refactor/01-foundation/planning/plan.md` and `implementation/plan.md` — the inherited decisions and the explicit leaf-02 deferral.
- `issues/.scripts/lifecycle.ts` — the shipped module: `ISSUE_PHASES`, `IssuePhase`, `allowedTransitions`/`isAllowedTransition`, `parseIssueRootName` (legacy bridge), `branchForSlug`, `createdFor`/`createdForCurrentRepresentative`, `parseIssueState`/`parseSeriesState`/`parseIssuesConfig`, `assertSeriesMatchesPhysical`, `assertLegacyParserParity`, embedded `--self-test`. **Exposes readers only — no writer yet.**
- `issues/config.yaml` (`issues_root`, `scripts_dir`, `worktree_root`, `branch_prefix`)
- `.claude/workflow/scripts/classify-merged-issue-roots.ts` — duplicates `ISSUE_STATE_PREFIXES` + `parseIssueRootName` + `worktree-${slug}` (line 187); walks `issues/` to discover roots AND reads their phase from the prefix.
- `package.json` `framework:verify` chain — wires `contracts:verify`, `docs:audit-drift`, `docs:classify-merge`, `docs:check-merge-recipe-coverage` (each via `--self-test`/fixtures). `classify-merged-issue-roots.ts` is **not** in the verify chain; it runs at merge runtime.
- `.claude/docs/framework-overview.md` "Verification" section: scripts wired into `framework:verify` "must not source canonical data from `issues/`"; fixtures live under `.claude/` or tracked `.spec/`; `issues/` is "the working surface ... licensed to mutate or delete its own folders."
- Global trees confirmed present: `~/.claude/skills` and `~/.codex/skills` each carry `seed/consult/implement/check/explain/merge-issue` + `tamdoma-*` variants; `merge-issue/scripts/{auto-commit-if-dirty,merge-branch,resolve-worktree}.ts` present in both.

## Inherited Decision Context (from leaf 01, approved + merged)

- **The `framework:verify` import boundary is THIS leaf's call.** Leaf 01 created the module inert precisely so it would not have to decide whether framework-verify-wired scripts may import up from `issues/.scripts/`. That decision is Decision Gate 1 below.
- **`branch` is derived, never stored.** `state.yaml` stores `phase` + `created` only; the branch is `branchForSlug(slug)` on read. Read-cutover honors this — any read needing the branch calls the function, it does not read a stored field.
- **`created` semantics are fixed (Option A):** "first tracked introduction of the current representative path." Read-cutover does not re-derive or re-interpret `created`.
- **Series state is one master `state.yaml` keyed by clean leaf slug.** Acceptance is "exactly one matching state record per materialized leaf," not a per-leaf file. The bridge invariant joins on the clean slug from the `SERIES.md` Leaf column.
- **Recorded follow-up (leaf 01):** the missing `issue-series-structure.md` (`reference-index.md:328`) — restore or correct the index. In scope for awareness only if a read site depends on it.
- **`js-yaml` is a top-level dependency** used directly; the module never chains back into `.claude/` for YAML. Read-cutover preserves that.

## Findings (host-codebase grounding)

- **The module ships read-only.** `lifecycle.ts` has `parseIssueState`/`parseSeriesState` (readers) but no writer. The bridge dual-write therefore requires a new writer on the module, not just a skill-prose change. The writer is the natural home for "advance phase = edit the field" and keeps the YAML round-trip in one place. (Decision Gate 3.)
- **`classify-merged-issue-roots.ts` reads the prefix for two distinct purposes.** (a) *Discovery* — it walks `issues/` and uses `parseIssueRootName` to decide which directories/files are issue roots and to find `D-merge` roots; (b) *state value* — it treats the parsed prefix as the phase. The acceptance criterion "no read site derives state from a name" targets (b). Whether (a) also moves off the prefix in this leaf is Decision Gate 2; note the prefix-based discovery breaks anyway at leaf 04 when names freeze to slug-only.
- **The verify boundary cuts the framework scripts in two.** `classify-merged-issue-roots.ts` runs at merge *runtime* and already walks live `issues/` — importing the module is no new boundary crossing for it. The four verify-wired scripts run against fixtures during `framework:verify`; making them `import` from `issues/.scripts/` would make a green verify depend on a path the lifecycle is "licensed to delete." That asymmetry is the heart of Decision Gate 1.
- **Skill-local scripts live in the global trees, but the module is project-local.** `~/.claude/skills/merge-issue/scripts/*.ts` must locate the *running project's* `issues/.scripts/lifecycle.ts` (via repo root / `issues/config.yaml` `scripts_dir`), not a fixed relative path. In a project without the subsystem the resolve must fail loudly (no silent fallback) — forward-compatible with leaf 06's "run init-issues first" guard, which does not exist yet. (Decision Gate 4.)
- **Parity is atomic per surface.** Both trees must flip together; a Claude-tree-only or Codex-tree-only cutover is a mixed-representation regression. This is a hard constraint on the execution order, not an open question.
- **Typecheck coverage gap (inherited).** `hooks:typecheck` (`tsconfig.hooks.json`) does not see `issues/.scripts/`; if a `.claude/` script imports the module, type coverage and the import path must be handled. Minor, but tied to Decision Gate 1.

## Judge Synthesis

The planning consult ran both independent positions, one rebuttal round each, and one explicitly-requested deeper-debate round (rebuttal-of-rebuttal) on each side. Judged authorship-blind against host-codebase reality (`issues/.scripts/lifecycle.ts`, the `framework:verify` chain in `package.json`, `.claude/docs/framework-overview.md`, `.claude/docs/reference-index.md`, and `.claude/workflow/scripts/classify-merged-issue-roots.ts`), all five decision gates resolve on evidence. No fork remains for a user call.

Convergence path: the two positions started apart on Gate 1 (a framework-owned re-export shim vs a documented durable-artifact carve-out) and Gate 2 (a coarse "discovery stays prefix-based" vs a precise state-value-vs-identity split). The first rebuttal round moved Claude onto Codex's path for Gates 1–4 once `reference-index.md:329-330` showed `issues/.scripts/lifecycle.ts` and `issues/config.yaml` are registered durable Root Artifacts (not deletable working surface), collapsing the shim's "deletable path" premise. The deeper-debate round corrected one remaining over-promise (Gate 3 byte-for-byte → logical preservation, forced by the module's `js-yaml` round-trip) and narrowed the last fork (Gate 5) to a single host-fit nuance the existing module CLI resolves.

## Decision

All five gates are resolved as follows.

- **Decision Gate 1 — durable-artifact carve-out, not a re-export shim (winner: Codex).** Amend `.claude/docs/framework-overview.md` so the two registered Root Artifacts — `issues/.scripts/lifecycle.ts` and `issues/config.yaml` — are explicitly durable lifecycle infrastructure that `framework:verify`-wired scripts MAY import as pure law/code, while live issue data (live `issues/<slug>/state.yaml`, live issue folders, `SERIES.md` rows, root seeds) stays forbidden as canonical verification-fixture source. The amendment names only those two paths as import-permitted under `issues/`. Drop the proposed `.claude/workflow/scripts/lifecycle-law.ts` shim: it would either re-import the same `issues/` path (indirect, same fragility) or duplicate the lifecycle law during the very leaf meant to remove duplicate state law. Keep an explicit "no verify-wired script reads live issue data" scan to police the amended boundary (law-import allowed, data-read forbidden). Claude conceded this in round one and adopted Codex's precise amendment wording in the deeper round.
- **Decision Gate 2 — move state-value reads AND phase-dependent candidate discovery; keep bridge prefix parsing (winner: Codex).** Move every lifecycle-state *value* read to `state.yaml` via the module now, and also move the discovery predicates that ask a lifecycle-state question — concretely the `named.state === 'D-merge'` candidate scan in `classify-merged-issue-roots.ts:244-247` — to `state.yaml`-backed discovery now. Keep prefix parsing ONLY as a bridge parser for physical-name/identity matching (the `named === null` container recursion and `<STATE>-<slug>` shape recognition), the duplicate-state/name-sync checks, and the name==field assertions, until leaf 04 freezes names. This avoids leaving `=== 'D-merge'` deriving operational state from a name (which the acceptance criterion forbids) and prevents leaf 03's name-freeze from stranding merge/check discovery. Record for leaf 04: identity/shape discovery moves off the prefix when names freeze. Not a general discovery redesign.
- **Decision Gate 3 — transition writers in the module; logical preservation, not byte-for-byte (winner: Merged).** Add transition writers to `issues/.scripts/lifecycle.ts`: a per-issue `state.yaml` phase writer, and a series transition helper that updates the master `state.yaml` leaf record AND the `SERIES.md` State cell atomically (the module owns the table update — no second hand-rolled table parser in skill prose). Both enforce `isAllowedTransition(from, to)` and throw on an illegal transition, naming artifact path, from-phase, to-phase, and state-file path (no success-shaped fallback). Preserve `created`, keep `branch` derived-not-stored, and retain all unrelated records/leaves. The serialization guarantee is **logical preservation** (every untouched field/record/`created` value retained with identical values) plus the repo convention of LF endings and a trailing newline — NOT byte-for-byte formatting fidelity. The module round-trips through `js-yaml` (`lifecycle.ts:6,95`); `yaml.dump` re-emits canonical YAML and cannot preserve original key order, comments, or incidental whitespace, and adopting a formatting-preserving YAML editor is out of scope for this leaf. Self-test: write→read round-trip, illegal-transition rejection, series-table update, bridge invariant on both live series. (Claude's placement + transition enforcement, Codex's `SERIES.md`-cell ownership and byte-for-byte correction — both conceded by Claude.)
- **Decision Gate 4 — git-root/config dynamic import, fail-loud, no fallback (winner: Codex).** The three global `merge-issue/scripts/*.ts` (both trees) resolve the project-local module from the running repository: `git rev-parse --show-toplevel` → read `issues/config.yaml` → dynamically import `repoRoot + config.scripts_dir + lifecycle.ts`. This matches the scripts' existing git-shelling idiom. On missing/malformed config or module, fail LOUD with repo root, expected config path, expected module path, and invoking script name. NO fallback — no convention-path fallback and no legacy prefix-parser fallback; either would mask a broken-init state or a mixed-representation read. Forward-compatible with leaf 06's `init-issues` precondition, which later replaces the bare error with a guided one. Claude adopted the git-based root and dropped its convention fallback in round one; both affirm fail-loud-only.
- **Decision Gate 5 — one reusable invariant + a live `--audit-bridge` lane on the existing module CLI (winner: Merged).** The bridge invariant is the single reusable module function `assertSeriesMatchesPhysical` (already shipped by leaf 01). Run it (a) post-transition — after the rename, the `state.yaml` edit, and the `SERIES.md` edit have all landed, never between steps (asserting mid-write reports false drift); and (b) against fixtures inside `framework:verify` (deterministic, no live issue data). Expose it for `implement-issue`/`check-issue` as ONE live lane on the EXISTING module CLI — `bun issues/.scripts/lifecycle.ts --audit-bridge` — reusing the same function through the module's existing `runCli()` entrypoint. NO new `.claude/workflow/scripts/` audit file and NO new check/merge workflow layer. This honors Claude's "reuse the one function; add no new command surface this leaf doesn't own" (the lane is one flag on a CLI that already exists, zero new files) and Codex's "check/merge need a concrete, runnable, reportable proof the current checkout agrees" (the flag is that deterministic command).

**Outcome:** all five gates decided; no user choice required. On approval this leaf advances `P-synth → I-draft` and the implementation consult opens against `implementation/plan.md`.

## Framework Anchors

- `.claude/docs/reference-index.md` — lookup map for framework-owned surfaces; leaf 01 registered `issues/.scripts/lifecycle.ts` and `issues/config.yaml`. Any new module export or new importer must keep this index accurate.
- `.claude/docs/framework-overview.md` — the `framework:verify`/`issues/` source boundary that Decision Gate 1 must resolve against.
- `.claude/docs/validation.md` — deterministic-verification posture: the bridge invariant, the no-name-read assertion, and the writer self-test are concrete checks, not prose assurances.
- `.claude/docs/naming-convention.md` — `IssuePhase`/`ISSUE_PHASES` keep lifecycle phase distinct from blueprint phase; preserved by this leaf.
- `.claude/workflow/skill-shape-contract.md` — skill workflow vocabulary; this leaf changes read source and adds a dual-write, not skill/subroutine dispatch.
- `.claude/skills/_principles/principles-meta.md` — conservative framework-component posture: reuse the established script idioms, keep the new surface small.
- `.claude/skills/_principles/principles-test.md` — review posture: findings specific, severity-ranked, reproduced.

## Doc/Code Tensions

- **The central tension is Decision Gate 1.** `issues/.scripts/lifecycle.ts` is deliberately project-local/tool-neutral; `framework-overview.md` forbids verify-wired scripts from sourcing canonical data from `issues/`. Read-cutover must give the framework scripts the law without making a green `framework:verify` hostage to a deletable working-surface path.
- **Bridge era = two sources of truth by design.** During leaf 02 the name prefix and the `state.yaml` field both exist and must agree. That redundancy is intentional and temporary (leaf 03 freezes the name; leaf 04 strips it). The risk is silent drift; the bridge invariant is the mitigation.
- **`issue-series-structure.md` (inherited drift).** Still listed at `reference-index.md:328`, absent on disk. Relevant only if a rewired read site references it; otherwise carried as leaf-01 follow-up.

## Detailed Checklist

> Execution-grade checklist. Items are organized by workstream; verification and preservation items are first-class. Most concrete signatures resolve once Decision Gates 1-5 are decided in synthesis; until then, items name the surface and the contract.

### Workstream A — module writer (`issues/.scripts/lifecycle.ts`)
- [ ] Add a per-issue `state.yaml` phase writer that round-trips through the existing parser shape (LF endings, trailing newline; no `.claude/` YAML helper).
- [ ] Add a series transition helper keyed by clean leaf slug that updates the master `state.yaml` leaf record AND the `SERIES.md` State cell atomically, with logical preservation of all other records and `created` values (not byte-for-byte — the module round-trips `js-yaml`).
- [ ] Enforce `isAllowedTransition(from, to)`; throw on an illegal transition naming artifact path, from-phase, to-phase, and state-file path (no success-shaped fallback).
- [ ] Never derive/rewrite `created` or store `branch` (leaf-01 invariants).
- [ ] Extend the embedded `--self-test`: write→read round-trip, illegal-transition rejection, series-table update, and the bridge invariant on both live series shapes.
- [ ] Add a `--audit-bridge` lane to the existing `runCli()` that runs `assertSeriesMatchesPhysical` against the live checkout for `implement-issue`/`check-issue` (no new script file).

### Workstream B — framework-repo scripts (`.claude/workflow/scripts/`)
- [ ] Amend `.claude/docs/framework-overview.md` with the Gate-1 durable-artifact carve-out: verify-wired scripts may import `issues/.scripts/lifecycle.ts` and `issues/config.yaml` as pure law, but may not source live `issues/<slug>/state.yaml`, live issue folders, `SERIES.md` rows, or root seeds as canonical fixtures.
- [ ] Import the canonical module directly in all five scripts (`classify-merged-issue-roots.ts`, `classify-merge-for-docs-review.ts`, `audit-reference-index-drift.ts`, `check-merge-recipe-coverage.ts`, `contracts-verify.ts`); no `.claude/` re-export shim.
- [ ] Replace the re-implemented `ISSUE_STATE_PREFIXES`/`parseIssueRootName`/`worktree-${slug}` in `classify-merged-issue-roots.ts` with the module's exports (subsuming the duplicate that leaf 01 already proved parity against).
- [ ] Move the state-*value* reads AND the phase-dependent candidate discovery (the `=== 'D-merge'` scan) to `state.yaml`/module; keep prefix parsing only as a bridge parser for identity/shape matching and name==field assertions (Gate 2). Record the identity/shape-discovery hand-off for leaf 04.
- [ ] Add a scan proving no verify-wired script reads live issue *data* (the amended Gate-1 invariant).

### Workstream C — skill-local scripts (both trees)
- [ ] Rewire `merge-issue/scripts/{resolve-worktree,merge-branch,auto-commit-if-dirty}.ts` to import the module for state/branch derivation; remove local `worktree-${slug}` derivations where `branchForSlug` applies.
- [ ] Resolve the module via Gate 4: `git rev-parse --show-toplevel` → `issues/config.yaml` `scripts_dir` → dynamic import. Fail loud (repo root, expected config path, expected module path, invoking script) when absent/malformed; no fallback of any kind.
- [ ] Land the Claude-tree and Codex-tree copies as behavior-equivalent in the same change.

### Workstream D — skill prose (both trees, six verbs + `tamdoma-*`)
- [ ] Rewrite every *read* instruction that derives phase from a name prefix to "resolve phase from `state.yaml` via the module."
- [ ] Update every *transition write* to perform the existing rename **and** the `state.yaml` edit (the dual-write bridge); do not remove any rename.
- [ ] Leave the variant merge, defenses, migration, worktrees, and init-precondition untouched (later leaves).
- [ ] Verify Claude-tree and Codex-tree prose are behavior-equivalent per verb.

### Workstream E — bridge invariant + verification
- [ ] Reuse `assertSeriesMatchesPhysical` as the single invariant: run it post-transition (after rename + `state.yaml` + `SERIES.md` all land), in fixture coverage inside `framework:verify`, and via the new `bun issues/.scripts/lifecycle.ts --audit-bridge` live lane (Gate 5).
- [ ] Add a "no read site derives state from a name" check (a value-read scan) that distinguishes forbidden state-value derivation from temporary bridge prefix parsing, proving the acceptance criterion.
- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test`, `bun run framework:verify`, the `--audit-bridge` live lane, and the skill-local script self-tests; record results.

### Preservation constraints (must not regress)
- [ ] No write stops renaming; every legacy rename still happens (leaf 03 owns the freeze).
- [ ] No defense removed; no variant merged; no prefix stripped; no worktree moved.
- [ ] `created` semantics, `branch`-derived-not-stored, and the clean-slug master keying from leaf 01 are preserved.
- [ ] Both trees stay behavior-equivalent (no mixed-representation install).

## Acceptance Criteria

- No read site in either tree or in any of the eight scripts derives lifecycle state from a directory/file name; the state *value* comes from `state.yaml` through `issues/.scripts/lifecycle.ts`.
- Both trees and all scripts resolve state identically through the module (one law, one read path).
- Every transition write edits `state.yaml` (and the series master / `SERIES.md` for series leaves) in addition to the existing rename; the dual-maintained name and field never disagree after a transition, proven by the bridge invariant.
- No verify-wired script depends on a deletable `issues/` path (Decision Gate 1 satisfied); `bun run framework:verify` stays green and deterministic.
- Writes still rename; no variant merged; no defense removed; no prefix stripped; no worktree moved (later-leaf scope intact).
- The module's `--self-test` (including the new writer + bridge-invariant coverage) passes; the Claude and Codex copies are behavior-equivalent.

## Dependencies

- **Upstream barrier:** `01-foundation` merged to main (it is at `D-merge`); `state.yaml` data and the shared module exist.
- **Downstream:** leaf 03 (write-cutover-unify) removes the rename and merges the variants on top of the now-name-independent reads; leaf 04 (migrate-and-retire) strips prefixes and deletes the dual-write bridge + the defenses; leaf 05 reuses `branchForSlug`; leaf 06 ships `issues/.scripts/` via `init-issues` and adds the fail-fast precondition that Gate 4's fail-loud path anticipates.
- **Barrier out:** `02-read-cutover` must merge to main before leaf 03 begins (per `SERIES.md`).

## Done Means

Leaf 02 is mergeable in isolation: every lifecycle-state read in both trees and all eight scripts resolves through the module against `state.yaml`; every transition dual-writes name and field so they cannot disagree; the `framework:verify` boundary is resolved without making verify depend on a deletable path; and nothing yet stops renaming, merges a variant, removes a defense, strips a prefix, or moves a worktree.

## Addendum Log

- 2026-05-31: Imported from leaf seed `P-draft-02s-read-cutover.md`; planning scaffold materialized in `02-read-cutover/planning/` and `implementation/` in the main checkout (no active worktree for this series). Seeded the canonical planning brief from the leaf seed, the parent seed's resolved model + sequencing constraint, and leaf 01's approved/merged decisions (the explicitly deferred `framework:verify` boundary, `branch`-derived-not-stored, Option-A `created`, clean-slug master keying). Claude independent planning position written. Five decision gates framed for the consult; none resolved. Leaf stays `P-draft` pending Codex's independent position, one rebuttal round, and synthesis.
- 2026-05-31: Planning synthesis. Judged both independent positions, both rebuttal addendums, and both explicitly-requested deeper-debate rounds authorship-blind against host-codebase reality. Resolved all five decision gates: Gate 1 = documented durable-artifact carve-out in `framework-overview.md` (drop the re-export shim; Codex); Gate 2 = move state-value reads + the `=== 'D-merge'` phase-dependent candidate discovery, keep bridge prefix parsing for identity/shape (Codex); Gate 3 = module transition writers with allowed-transition enforcement, module-owned `SERIES.md`-cell update, logical preservation under `js-yaml` not byte-for-byte (Merged); Gate 4 = git-root/config dynamic import, fail-loud, no fallback (Codex); Gate 5 = reuse `assertSeriesMatchesPhysical` post-transition + in fixtures + via one new `--audit-bridge` lane on the existing module CLI, no new script/workflow layer (Merged). No user fork remained. Rewrote `plan.md` into this decision brief and advanced the leaf `P-draft → P-synth` across the seed file name, `SERIES.md:34`, and master `state.yaml` (read-cutover). Main checkout (no active worktree for this series). Awaiting user approval to advance `P-synth → I-draft`.
- 2026-05-31: User approved the planning synthesis. Advanced the leaf `P-synth → I-draft` across the seed file name (`I-draft-02s-read-cutover.md`), `SERIES.md:34`, and master `state.yaml` (read-cutover record). Main checkout (no active worktree for this series). Implementation consult is next.
