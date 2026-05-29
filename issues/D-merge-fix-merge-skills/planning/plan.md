# Planning Brief — fix-merge-skills

## User Intent Snapshot

**Requested change:** Turn the painful, judgment-heavy merge run experienced on the `pr-artifact-contracts` (02p) merge into a deterministic, self-healing routine, and encode that routine into the `merge-issue` / `tamdoma-merge-issue` global user-skills plus their framework-native helper scripts.

**Outcome sought:** A merge run that does not stop to ask a human for the recurring messy-but-resolvable cases (dirty primary checkout, behind worktree, registry conflicts, leftover merged issue roots, stale series index), and that never silently loses data or leaves merged residue behind across runs.

**Why this matters now:** The 02p merge required four operator interventions for problems the skill should have resolved deterministically, and it left merged issue roots (`D-merge-01p`, `D-merge-02p`) and an orphaned seed sitting in `main` because the cleanup contract the skill points at (`merge-audit-remediation`, edge case D5) does not exist on disk. The next series merges (03p and the rest of `pr-blueprint-phasing`) will hit the same potholes.

**Constraints and exclusions:**
- Do not change how issues are *built* (worktree creation, seed/consult/implement/check flows). Only the merge + cleanup behavior changes.
- The four `SKILL.md` files (`merge-issue` and `tamdoma-merge-issue`, each in `~/.claude/skills/` and `~/.codex/skills/`) must stay byte-identical modulo line endings; any edit is mirrored across all four and re-verified for parity.
- Default to KEEP on uncertainty for any destructive cleanup; never delete a pending issue root or an active series parent.
- Honor global rules: no broad fallback handlers, no silent error-swallowing, fix root causes, minimal diffs.

**Decision trigger:** Both planning consultant positions plus both rebuttal addendums are written, the open forks below are resolved (or escalated), and the synthesized `plan.md` decision is approved.

## Scope

In-scope surfaces, split by ownership because they live in two different places:

**Workstream A — framework-native, in this repo (`.claude/workflow/`):**
- `audit-reference-index-drift.ts` — hardening so its base ref and read tree cannot be misconfigured.
- A new merged-vs-pending issue-root classifier script (framework-native).
- `check-merge-recipe-coverage.ts` — extend recognized recipe tokens and lift its `D1`–`D8` edge-case cap if new edge cases are added.
- `.claude/workflow/fixtures/tamdoma-merge-issue/*.transcript.md` — new/updated coverage fixtures.
- `.claude/hooks/tests/test-merge-docs-scripts.ts` — regression coverage for the above.
- `.claude/docs/reference-index.md` — a row for any new framework script.

**Workstream B — global user-skills, outside this repo (`~/.claude/skills/`, `~/.codex/skills/`):**
- `merge-issue/SKILL.md` (generic phases): preflight normalization, file-class conflict policy, deterministic finalize with an inline cleanup-commit contract, merged-residue sweep.
- `tamdoma-merge-issue/SKILL.md` (overlay): pinned audit invocation, shared-registry membership for `reference-index.md` and `SERIES.md`, bounded `SERIES.md` reconcile.

## Non-Goals

- No change to seed/consult/implement/check skills or to worktree provisioning.
- No rewrite of `SERIES.md` prose or authorship model; at most a bounded, key-matched state-cell + dangling-path edit on the merged leaf's row.
- No new abstraction where an existing framework primitive already fits (scripts go under `.claude/workflow/scripts/`, tests under `.claude/hooks/tests/`, fixtures under the existing fixtures dir).
- No auto-commit of unrelated foreign work that is not coherent enough to attribute (that path stops and reports).
- Trimming the duplicated per-skill lifecycle anchor map that every tamdoma skill carries is a real per-run token win, but it is cross-skill (it also touches seed/consult/implement/check/explain) and is out of scope here; it belongs to its own issue.

## Deliverables

1. Hardened `audit-reference-index-drift.ts` with a worktree-name invocation mode that derives `base = merge-base(main, worktree-<slug>)`, `head = worktree-<slug>`, and `--repo = <resolved worktree path>` itself, so the 02p misinvocation (base = main tip, repo = main checkout) is structurally impossible. Legacy 3-arg mode retained for `--self-test`.
2. A framework-native classifier that, for every `issues/**` `D-merge-*` issue root and root seed, emits `{path, slug, verdict: merged | pending | unknown, signals}` using the merged/pending predicate below.
3. The merged-residue sweep + deterministic cleanup-commit contract encoded in all four `SKILL.md` files, replacing the dangling D5 reference.
4. File-class conflict policy (OWNED → theirs, SHARED-REGISTRY → union, SHARED-LOGIC → stop) encoded in the base skill, with `-X theirs` explicitly banned.
5. Preflight normalization rule for a dirty primary checkout carrying foreign (other-issue) changes.
6. Updated recipe-coverage tokens, fixtures, and regression tests; a reference-index row for the new script; verified four-file parity.

## Inputs Reviewed

- `~/.claude/skills/tamdoma-merge-issue/SKILL.md` and `~/.claude/skills/merge-issue/SKILL.md` (and Codex mirrors) — current merge workflow, Automatic Actions, Edge Cases D1–D8, and the dangling D5 `merge-audit-remediation` reference.
- `~/.claude/skills/tamdoma-merge-issue/scripts/{resolve-worktree,auto-commit-if-dirty,merge-branch}.ts` — current CLI contracts; `merge-branch.ts` runs plain `git merge` with no strategy option.
- `.claude/workflow/scripts/audit-reference-index-drift.ts` — trusts the passed base ref (no merge-base), reads `reference-index.md` from the live `--repo` tree; verdict categories `inline-repair-eligible | route-back-required | ambiguous`.
- `.claude/workflow/scripts/classify-merge-for-docs-review.ts` — path/commit-message docs-review trigger.
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts` — resolves `~/` and reads the **global** `SKILL.md`; `namedRecipeCovered` only recognizes `D1`–`D8` (regex `/^D[1-8]$/`, line 117); `KNOWN_COVERAGE` map holds the recognized recipe tokens; `happy:cleanup` matches only generic `worktree remove|branch -d|cleanup`.
- `.claude/workflow/fixtures/tamdoma-merge-issue/{clean-ff,conflict-stop,drift-ambiguity,spawn-lane-mandate}.transcript.md` — the coverage fixtures with `## Operator Actions` tables.
- `.claude/docs/reference-index.md` rows for the merge scripts, fixtures, `test-merge-docs-scripts.ts`, and `issue-series-structure.md`.
- Live evidence from the 02p merge run this session (the source incident).

## Findings

### The source incident produced five distinct failure classes

| ID | Symptom on the 02p run | Root cause | Current skill coverage |
|----|------------------------|-----------|------------------------|
| F1 | Primary `main` checkout was dirty with **foreign** (03p) staged changes while the target worktree was behind + dirty. | Edge cases D1/D2/D4 model worktree dirtiness and worktree-behind, but there is **no rule for a foreign-dirty primary checkout**. | Gap → "stop and ask" |
| F2 | Pre-merge drift audit returned spurious `route-back-required`. | `audit-reference-index-drift.ts` **trusts the passed base ref** (no merge-base computation) and reads `reference-index.md` from the live `--repo` tree. The skill text never pins base = merge-base or repo = worktree. | Ambiguous invocation |
| F3 | A naive "prefer the worktree" resolution (`git merge -X theirs`) would have **silently dropped** `main`'s add/add `reference-index.md` row. | No **file-class conflict policy**. "Prefer worktree" is correct for files the issue owns, destructive for shared registries. | Prose only ("smallest coherent merge") |
| F4 | Merged issue roots (`D-merge-01p`, `D-merge-02p`) and an orphaned seed were left in `main` across runs; operator had to prompt their removal twice. | Edge case D5 defers cleanup-commit semantics to `merge-audit-remediation`, **which does not exist on disk** (it was itself a merged-then-deleted issue). No merged-vs-pending detector exists. | Dangling reference |
| F5 | `SERIES.md` State column and Issue Root paths went stale / dangling after leaf merges. | **No tooling** updates `SERIES.md` on leaf merge; `consult-issue` writes it once and it is hand-edited forever. | Explicitly out of scope everywhere |

### The in-repo test surface already reaches the global skill

`check-merge-recipe-coverage.ts` reads the global `SKILL.md` via a `~/`-resolving `--skill` arg and asserts the skill text covers the operator actions named in the fixtures. This means: (a) Workstream B skill edits have a real in-repo regression seam, and (b) any new edge-case recipe expressed as `D9`+ will silently fail coverage because `namedRecipeCovered` is capped at `/^D[1-8]$/`. New behavior must therefore be wired into `KNOWN_COVERAGE` tokens and fixtures, and the edge-case cap lifted if D-numbered recipes are added.

### The deterministic merged/pending predicate (the F4 fix)

The 02p mistake was **under-deletion from fear of over-deletion** with no predicate to tell merged from pending. The conservative, deterministic predicate:

```
For each issues/**/<state>-<NNx>-<slug>/ issue root:
  slug   ← strip <state>-<NNx>- prefix            (== worktree name)
  branch ← worktree-<slug>
  MERGED  if (branch absent OR is-ancestor(branch, HEAD))
            AND no live worktree-<slug> ahead of main
            AND deliverables named in the issue plan all exist in HEAD     → delete
  PENDING if  live worktree-<slug> exists AND rev-list HEAD..branch > 0
            OR deliverables absent from HEAD                                → keep
  UNKNOWN otherwise                                                          → keep + report

For each root issues/<seed>.md:
  if issues/<slug>/SERIES.md exists  → SERIES PARENT: keep while ANY leaf state is non-terminal
  else (standalone seed)             → MERGED-orphan if work in HEAD AND no folder AND no worktree → delete
```

"Branch gone + deliverables present" is treated as an unambiguous delete signal so finished roots cannot hide; everything else defaults to keep.

### The proposed merge routine (five deterministic stages)

Framework-term note: these are **merge-workflow stages**, not framework lifecycle phases.

1. **NORMALIZE** — merge operates on committed state only. Attribute every dirty hunk to its owning issue: target-worktree dirt → finalize commit (D2); foreign dirt in `main` → **STOP with the exact non-interactive remedy command** (the resolved F1 rule; the optional gated stash script is the open Fork 6 toggle in `## Decision`); target-issue dirt misplaced in `main` → stop and report. Rebase a behind/diverged worktree (D1). Re-read `git rev-parse main`; abort if changed (D4).
2. **AUDIT** — pinned: `base = merge-base(main, worktree-<slug>)`, `head = worktree-<slug>`, `--repo = worktree path`; ideally the script derives these itself (F2 fix).
3. **CLASSIFIED MERGE** — plain `git merge` (no `-X`), then resolve each conflict by file class: OWNED → `checkout --theirs`; SHARED-REGISTRY (`reference-index.md`, `SERIES.md`, row-structured indexes) → union by row key, never overwrite; SHARED-LOGIC → stop (F3 fix). `-X theirs` banned.
4. **DETERMINISTIC FINALIZE** — install (merge commit), optional `docs:` commit, then a separate `chore(<slug>): remove merged issue folder` commit removing this issue root in both checkouts; bounded `SERIES.md` row reconcile. Authored inline, replacing D5's ghost (F4/F5 for the current issue).
5. **RESIDUE SWEEP** — run the classifier; delete only `MERGED` residue (one attributed commit each); log every `PENDING`/`UNKNOWN` kept and why. Makes the merge self-healing across runs (F4 across prior runs).

## Judge Synthesis

Both consultants converged on the core repair — move the recurring merge deviations into deterministic, testable framework-native scripts plus a self-contained cleanup contract, net-subtractive across the four `SKILL.md` files — and on five of the six forks. Fork 6 converged mechanically through two rebuttal rounds, leaving one scope toggle for the operator.

- **Fork 1 — Classifier script (resolved: build it).** Both consultants reject a prose-only predicate as a repeat of the D5 failure mode (judgment re-derived from text every run). The merged/pending predicate is non-trivial git logic and belongs in a framework-native script with the same shape as the existing merge scripts: a **pure decision core** (inputs: branch-present, is-ancestor, worktree-ahead count, deliverables-present) split from a thin **git/fs gathering shell**, exercised by **synthetic fixtures under `.claude/`**, never sourcing canonical test data from mutable `issues/` (`.claude/docs/framework-overview.md`). The runtime shell may read live `issues/**`; the tests may not.
- **Fork 2 — Auto-sweep, `MERGED`-only (resolved).** Self-healing comes from a strict predicate, not a confirmation prompt: sweep only `MERGED` (branch gone AND deliverables in `HEAD` AND no ahead worktree); keep and log every `PENDING`/`UNKNOWN`. Conservatism lives in the predicate.
- **Fork 3 — Bounded `SERIES.md` reconcile (resolved).** The materializer's "out of scope" boundary is not a permanent ban on later state maintenance. The merge skill reconciles only the merged leaf's row by row key (state cell + dangling issue-root path); a non-unique key match no-ops and reports rather than guessing. The missing indexed `issue-series-structure.md` stays a recorded tension, not an implementation dependency.
- **Fork 4 — Inline contract, base/overlay split (resolved).** The cleanup-commit ordering invariant (merge commit → optional `docs:` → `chore(<slug>): remove merged issue folder`) is inlined as self-contained prose in all four files, because the base `merge-issue` must stay reachable when framework markers are absent. Only the `tamdoma-merge-issue` overlay delegates mechanics (classifier, derived audit mode) to `.claude/workflow/scripts/`. A separate framework doc is rejected as a re-run of the D5 "referenced but gone" failure.
- **Fork 5 — Harden the audit script (resolved).** Today `audit-reference-index-drift.ts` passes `baseRef`/`headRef`/`--repo` straight to `git diff` with no merge-base computation, so the 02p misinvocation is structurally possible. A derived worktree-name mode (`base = merge-base(main, worktree-<slug>)`, `head = worktree-<slug>`, `repo = resolved worktree path`) closes it; the 3-arg legacy mode is retained for `--self-test`.
- **Fork 6 — Foreign-dirty `main` (mechanically resolved; one scope toggle open).** Codex's independent "auto-checkpoint when attribution is deterministic" and Claude's independent "never auto-commit; stop with exact remedy" converged through the rebuttal rounds. The auto-commit is rejected: a checkpoint commit rides the finalize-push onto shared `main`, so a misattribution becomes pushed history. The attributed-stash-as-default is also rejected: a bare stash is silent local state (F4's cousin), and the only ownership signal the live git layer exposes for uncommitted `main` dirt is path-based `deliverable_paths` — `git-executor.ts` scopes staging to `signal.deliverable_paths` and refuses to commit on `main`/`master` at all — so a "non-heuristic owner proof" precondition has no satisfier and the policy collapses to "stop in every realizable case." This matches the framework's layered, declared-gate validation posture, which never infers from working-tree shape (`.claude/docs/validation.md`). **Resolved default:** foreign-dirty `main` is a hard NORMALIZE precondition that stops the run with the exact non-interactive remedy command. **Open toggle (operator's call):** whether to also build, in this issue, a named/tested script that durably records `{stash ref, exact path list, owner evidence, recovery command}` so a coherent foreign-dirty `main` clears without halting — see `## Decision`.

## Decision

Locked for implementation (no operator decision required):

1. Build the framework-native merged/pending classifier under `.claude/workflow/scripts/` with a pure decision core + thin git/fs shell, synthetic `.claude/` fixtures, `--self-test` and `test-merge-docs-scripts.ts` coverage, and a `reference-index.md` row added in the same change (Fork 1).
2. Auto-sweep `MERGED` residue only; keep and log `PENDING`/`UNKNOWN` (Fork 2).
3. Add a bounded, row-keyed `SERIES.md` reconcile in the `tamdoma-merge-issue` overlay for the merged leaf row only; no-op + report on non-unique match (Fork 3).
4. Inline the cleanup-commit ordering invariant in all four `SKILL.md` files; delegate mechanics to scripts only in the two `tamdoma-merge-issue` overlay files (Fork 4).
5. Add the derived worktree-name mode to `audit-reference-index-drift.ts`; retain the 3-arg legacy mode for `--self-test`; the overlay calls the new mode (Fork 5).
6. File-class conflict policy (OWNED → `--theirs`, SHARED-REGISTRY → row-union, SHARED-LOGIC → stop) in the base skill; `git merge -X theirs` explicitly banned (F3).
7. Foreign-dirty `main` is a hard NORMALIZE precondition that stops the run with the exact non-interactive remedy command (Fork 6 default).
8. Net-subtractive gate: every script call retires more prose than it costs; all four `SKILL.md` files end shorter, and recipe coverage + fixtures + `test-merge-docs-scripts.ts` stay green.

Operator-resolved (2026-05-29):

- **Fork 6 reading — deterministic stop, no stash script in this issue.** The operator approved the synthesis as written, taking the "no human *decision*" reading: decision 7 (foreign-dirty `main` stops with the exact non-interactive remedy command) satisfies the brief, and the gated stash script is **not** in scope for this issue. The stash path stays a recorded future-enhancement shape only, never a prose-side action.
- **Script placement — framework-native.** The merged/pending classifier stays under `.claude/workflow/scripts/` rather than moving into the global skill `scripts/` bundles, because the framework holds the only regression seam (`test-merge-docs-scripts.ts`, fixtures, `bun run hooks:verify`) and the classifier is the highest data-loss-risk piece in the plan; the skill bundles ship operational glue only. The `tamdoma-merge-issue` overlay calls it; the base skill falls back to stop-and-report when the framework is absent.

This `## Decision` is final and approved; the planning phase is complete and the issue advances to implementation drafting.

## Simplification Constraint

This issue must reduce net complexity and per-run token spend without regressing any preserved outcome (merge result, push, docs/index maintenance, broadcast, cleanup). The governing rule is **net-subtractive**: every deterministic script call added must let the skills delete more prose than the call costs, so the four `SKILL.md` files end up *shorter* than before.

Token spend in a merge is dominated by the model re-deriving decisions from prose and re-reading large grounding files — not by the merge/broadcast actions themselves. The savings come from:

- The five-stage routine **replaces** `## Merge Workflow` steps 1–2 and **absorbs** edge cases D1 (behind), D2 (dirty), and D4 (main-moved) into NORMALIZE. The absorbed prose is deleted, not layered on top.
- Merge-time grounding is the audit, not a wholesale read: the pre-merge audit already reads `reference-index.md` deterministically and the model adjudicates only `ambiguous` rows, so any manual full-index read at merge time is dropped as redundant (`.claude/docs/reference-index.md`).
- File-class resolution is data, not judgment: the OWNED set is the issue plan's declared deliverable scope and SHARED-REGISTRY is a fixed two-entry list (`reference-index.md`, `SERIES.md`), so the model matches paths against lists instead of classifying each conflict.

Guard: folding D1/D2/D4 into NORMALIZE requires remapping the fixtures' `## Operator Actions` rows and `KNOWN_COVERAGE` tokens in the *same* change, or `check-merge-recipe-coverage.ts` regresses. Treat "shrink the skill" and "keep coverage green" as one atomic change per recipe.

## Detailed Checklist

### Workstream A — framework-native (this repo)

- [ ] A1. Add a worktree-name invocation mode to `audit-reference-index-drift.ts` that derives base/head/repo from `worktree-<slug>` and `git merge-base`; keep the 3-arg mode for `--self-test`; cover both modes in `test-merge-docs-scripts.ts`.
- [ ] A2. Add the merged/pending classifier script under `.claude/workflow/scripts/` (naming/layout per existing scripts); emit the verdict JSON above; `--self-test` with fixtures for merged, pending, unknown, and series-parent cases; add a `reference-index.md` row for it.
- [ ] A3. Extend `check-merge-recipe-coverage.ts`: add `KNOWN_COVERAGE` tokens for the new recipes (normalize-foreign-dirty, file-class-conflict, finalize-cleanup-commit, residue-sweep, series-reconcile); if new edge cases are numbered `D9`+, lift the `/^D[1-8]$/` cap accordingly.
- [ ] A4. Add/update fixtures under `.claude/workflow/fixtures/tamdoma-merge-issue/` with `## Operator Actions` rows for the new recipes (e.g. a residue-sweep transcript, a foreign-dirty-normalize transcript).
- [ ] A5. Extend `test-merge-docs-scripts.ts` to cover the new classifier and the new recipe tokens.
- [ ] A6. Run `bun run hooks:typecheck` and `bun run hooks:verify`.
- [ ] A7. When folding D1/D2/D4 into a NORMALIZE recipe, add/rename the recipe token in `KNOWN_COVERAGE` and remap the fixtures' `## Operator Actions` rows in the same change so coverage stays green.

### Workstream B — global user-skills (outside repo, ×4 files)

- [ ] B1. Base `merge-issue`: add the NORMALIZE foreign-dirty precondition — stop with the exact non-interactive remedy command (Fork 6, resolved). No stash script in this issue.
- [ ] B2. Base `merge-issue`: add the file-class conflict table + explicit `-X theirs` ban.
- [ ] B3. Base `merge-issue`: replace D5's `merge-audit-remediation` reference with the inline cleanup-commit ordering contract (merge commit → optional `docs:` → `chore(<slug>): remove merged issue folder`, each its own commit, in order).
- [ ] B4. Base `merge-issue`: add the RESIDUE SWEEP step driven by the classifier, auto-sweeping only `MERGED` residue and logging every `PENDING`/`UNKNOWN` kept (Fork 2).
- [ ] B5. `tamdoma-merge-issue` overlay: pin the audit invocation (base = merge-base, repo = worktree) or call the new arg mode; add `reference-index.md` + `SERIES.md` to SHARED-REGISTRY; add the bounded `SERIES.md` reconcile per Fork 3.
- [ ] B6. Apply every B-edit identically to all four files (`merge-issue` + `tamdoma-merge-issue`, `~/.claude` + `~/.codex`).
- [ ] B7. Net-subtractive pass: delete the `## Merge Workflow` step 1–2 prose and the D1/D2/D4 edge-case prose absorbed by NORMALIZE, and drop any wholesale `reference-index.md` read at merge time, so each `SKILL.md` is shorter than before.

### Workstream C — verification & parity

- [ ] C1. `check-merge-recipe-coverage.ts --fixture-dir <fixtures> --skill ~/.claude/skills/tamdoma-merge-issue/SKILL.md` passes for all fixtures.
- [ ] C2. Four-file byte-parity (modulo line endings) re-verified, as the prior `merge-audit-remediation` parity evidence pack did.
- [ ] C3. Dry-run the new routine mentally against the 02p incident and the pending 03p merge; confirm each F1–F5 path is now deterministic.
- [ ] C4. Measure each `SKILL.md` byte length before and after; confirm all four shrank and that recipe coverage + `test-merge-docs-scripts.ts` stay green (the net-subtractive gate).

### Preservation constraints

- [ ] Must not regress: D1–D8 behavior, the failure rule (keep issue in `D-merge-...`, keep unmerged branch), the Automatic Actions (push, docs/index, broadcast), and the happy-path 6-line report.
- [ ] Must not delete any `PENDING`/`UNKNOWN` issue root or the active series parent seed.

## Acceptance Criteria

- The five failure classes F1–F5 each have a deterministic, encoded resolution; none requires an operator decision on the recurring case.
- The merged/pending predicate is implemented and tested, and the sweep deletes only `MERGED` residue while logging what it kept.
- `audit-reference-index-drift.ts` cannot be invoked with the wrong base/repo for a worktree merge.
- `-X theirs` is banned; shared registries are union-merged.
- The cleanup-commit contract is self-contained in the skills (no dangling `merge-audit-remediation` reference).
- Recipe-coverage, fixtures, and `test-merge-docs-scripts.ts` pass; the new script has a reference-index row; four-file parity holds.
- Net-subtractive gate: each of the four `SKILL.md` files is shorter after the change than before, and no fixture, recipe-coverage check, or `test-merge-docs-scripts.ts` case regresses.

## Done Means

A re-run of the 02p-style merge (and the pending 03p merge) completes end-to-end without an operator decision on F1–F5, leaves zero merged residue in `main`, never blind-overwrites a shared registry, the framework repo's merge tests + recipe coverage + reference-index drift audit are all green, and the four `SKILL.md` files are shorter than before the change.

## Framework Anchors

### Skills

- None framework-native. The merge skills under audit are **global user-skills** (`~/.claude/skills/{merge-issue,tamdoma-merge-issue}`, `~/.codex/skills/...`), outside this repo and absent from the reference index.

### Documentation

- `.claude/docs/reference-index.md` — rows for `audit-reference-index-drift.ts`, `classify-merge-for-docs-review.ts`, `fixtures/tamdoma-merge-issue/`, `test-merge-docs-scripts.ts`, and `issue-series-structure.md`.
- `.claude/docs/validation.md` — the layered, declared-gate validation model (skill/checklist/script gates and deterministic verification against declared outputs, never inference from working-tree shape) that grounds the Fork 6 resolution.

### Workflow

- `.claude/workflow/scripts/audit-reference-index-drift.ts`, `.claude/workflow/scripts/classify-merge-for-docs-review.ts`, `.claude/workflow/scripts/check-merge-recipe-coverage.ts`, `.claude/workflow/scripts/git-executor.ts` (live code; cited as evidence, not as docs). `git-executor.ts` scopes staging to declared `deliverable_paths` and refuses commits on `main`/`master` — the evidence that no non-heuristic ownership signal exists for uncommitted `main` dirt (Fork 6).
- `.claude/workflow/fixtures/tamdoma-merge-issue/` (coverage fixtures).

### Principles

- None read this turn.

### Root Artifacts

- `issue-series-structure.md` — the series materialization contract relevant to the `SERIES.md` reconcile decision (Fork 3).

## Doc/Code Tensions

- **"skill" is ambiguous.** Resolved: the merge surfaces under change are **global user-skills**, while their helpers (`audit-reference-index-drift.ts`, the proposed classifier) are **framework-native workflow scripts**. The two live in different roots and only the latter is version-controlled here.
- **"phase" collision.** This brief's five merge **stages** (NORMALIZE/AUDIT/MERGE/FINALIZE/SWEEP) are deliberately *not* called phases, to avoid collision with framework lifecycle prefixes and blueprint phase folders.
- **D5 dangling contract.** `tamdoma-merge-issue` edge case D5 references `merge-audit-remediation` for cleanup-commit ordering, but no such doc/skill/principle exists on disk (the referenced issue was merged then deleted). This brief treats the contract as undefined and proposes authoring it.
- **`issue-series-structure.md` describes an older flat-seed leaf model** (`flat P-draft-<leaf-slug>.md leaf seeds`), whereas the live `pr-blueprint-phasing` series uses nested issue roots. Noted for the Fork 3 reconcile discussion; not in scope to fix here.
- **`issue-series-structure.md` is indexed but absent in this checkout.** `.claude/docs/reference-index.md` lists the root artifact, but `Test-Path issue-series-structure.md` returned false in the active worktree. Treat the live nested series issue roots and `SERIES.md` as the concrete evidence for Fork 3 unless that artifact is restored in a separate issue.
- **The global merge skills already ship a `scripts/` folder.** Both `merge-issue` and `tamdoma-merge-issue` (×4 across `~/.claude` and `~/.codex`) ship `resolve-worktree.ts`, `auto-commit-if-dirty.ts`, and `merge-branch.ts`, but no test harness — both consultants treated framework-native placement as the only option without noting this. Resolved (operator, 2026-05-29): operational glue may ship with the skill, but the new merged/pending classifier — tested, data-loss-risky decision logic whose correctness is defined by framework issue conventions — stays framework-native under `.claude/workflow/scripts/`; the overlay calls it.

## Addendum Log

- 2026-05-29: Issue created via `tamdoma-consult-issue` create flow. Seeded `planning/plan.md` and Claude's independent planning position from the `pr-artifact-contracts` (02p) merge incident and live framework grounding. Six open forks recorded; awaiting Codex independent position.
- 2026-05-29: Codex grounding pass recorded that `issue-series-structure.md` is referenced by the framework index but absent from this checkout; Codex independent planning position written separately in `planning/codex.md`.
- 2026-05-29: Operator-approved fold of the no-regression simplification analysis into the brief — added `## Simplification Constraint` (net-subtractive rule), the net-subtractive acceptance gate, checklist items A7/B7/C4, and a cross-skill anchor-map non-goal.
- 2026-05-29: Planning synthesis pass. Evaluated both independent positions and both rebuttal rounds (including the operator-requested rebuttal-of-rebuttal); rewrote `## Decision Framing` into `## Judge Synthesis` + `## Decision`. Forks 1–5 and the file-class/`-X theirs` policy locked; Fork 6 mechanically resolved to "deterministic stop with exact remedy" as the default. One scope toggle escalated to the operator: whether the gated stash script (named/tested/durable-record) ships in this issue, which turns on the reading of the brief's "does not stop"/"without an operator decision" wording. Updated NORMALIZE stage-1 foreign-dirt wording, checklist B1/B4, and `## Framework Anchors` (added `validation.md`; added `git-executor.ts` as Fork 6 evidence). Issue stays `P-synth` pending the Fork 6 toggle and approval.
- 2026-05-29: Operator approved the synthesis. Fork 6 resolved to the "no human decision" reading — deterministic stop with exact remedy, no stash script in scope. A script-placement fork (raised by the operator, missed by both consultants) resolved framework-native: the classifier stays under `.claude/workflow/scripts/`; the skill bundles ship operational glue only. `## Decision` finalized. Issue advanced `P-synth -> I-draft` in both the active worktree and the primary `main` checkout per the issue state sync rule; next durable step is implementation drafting.
