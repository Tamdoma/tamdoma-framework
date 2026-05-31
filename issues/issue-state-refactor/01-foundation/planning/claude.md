# Claude - Planning Position (state-foundation)

Independent position. Written from the leaf brief and live repo context; peer file not read.

## Position summary

Leaf 01 should ship exactly one new executable artifact — `issues/.scripts/lifecycle.ts` — plus two schema definitions (`state.yaml`, `issues/config.yaml`), this repo's concrete `issues/config.yaml`, and additive `state.yaml` files for every existing prefixed root. Nothing is rewired; the module is born dormant. Positions on each open decision follow, grounded in the existing scripts.

## 1. Module placement: `issues/.scripts/` — a justified new location

The repo convention is TS under `.claude/workflow/scripts/` and `.claude/hooks/` (CLAUDE.md). `issues/.scripts/` is a NEW placement location, which the Standard Review Sequence permits only when no existing primitive covers the need. None does: the module must be (a) **tool-neutral** — invoked by both Claude and Codex, so it cannot live under `.claude/`; and (b) **portable** — it ships inside the `issues/` world via `init-issues` (leaf 06) to projects that have no `.claude/workflow/scripts/`. The established location fails both requirements. The five framework scripts import *up* into it (e.g. `../../../issues/.scripts/lifecycle.ts`); that cross-tree import is the only cost, and it is acceptable because the dependency direction — framework-specific script depends on the universal lifecycle law — is the correct one. Recommendation: `issues/.scripts/lifecycle.ts`, Bun-run `.ts`, no build step.

## 2. Module granularity: one file

The seed says "one small TS module." Keep it one file holding the phase law (the eight-value, order-significant `ISSUE_PHASES` array + an `IssuePhase` union), the allowed-transition table, the `state.yaml` read/write, and — for the bridge era only — `parseIssueRootName` lifted verbatim from `classify-merged-issue-roots.ts`. Splitting state-IO from phase-law is premature (YAGNI); one cohesive module is the lowest-net-complexity form and mirrors how `classify-merged-issue-roots.ts` already colocates the prefix array, the parser, and the `IssueRootName` type.

## 3. `state.yaml` is a pure YAML data file

CLAUDE.md's "State files: YAML frontmatter + markdown" describes *narrative* state docs (e.g. the orchestrator's `state.md`). `state.yaml` is machine state read by a parser at every transition, not a human narrative; a pure YAML document is correct, and wrapping data in markdown frontmatter would add a parse burden for no reader. Proposed per-issue schema:

```yaml
slug: <slug>
phase: P-draft   # one of P-draft|P-synth|I-draft|I-synth|I-ready|C-ready|C-fix|D-merge
branch: worktree-<slug>
source_seed: issues/<name>.md
created: <ISO8601>
series: <series-slug>   # omitted for standalone issues
```

Series leaves use ONE master `issues/<series-slug>/state.yaml` keyed by leaf slug (line-disjoint), each value carrying `phase` + `branch`; `slug`/`series` are implicit from position. Leaf 01 defines both shapes.

## 4. The module owns `branchForSlug`

`worktree-${slug}` is derived identically in `classify-merged-issue-roots.ts` (line 187) and `resolve-worktree.ts`. Because the population step must fill the `branch` field, the module should export `branchForSlug(slug)` as the single source of that derivation. It is part of the lifecycle law, trivially pure, and folds two existing duplicates into one — squarely "reuse/reshape over parallel paths." (The worktree *home* relocation stays out of scope; only the branch-name derivation is centralized here.)

## 5. `created`: stamp the population date, do not mine git history

Pre-existing issues have no authoritative creation time. Deriving it from the first git commit of the root is fragile (renamed paths, squashed history) and out of proportion for a back-fill. Recommendation: stamp the population date and treat `created` as authoritative only for issues born after foundation. This keeps back-population a pure, deterministic, additive pass with no git archaeology.

## Additive population — concrete targets

At execution time the additive pass writes, renaming nothing:

- `issues/pr-blueprint-phasing/state.yaml` — master, keyed by each leaf slug, `phase` taken from each leaf's current prefix (e.g. `pr-prompt-intake: D-merge`, `pr-angle-checkpoint: P-draft`).
- `issues/issue-state-refactor/state.yaml` — master for this very series; all six leaves at `P-draft`.
- A per-issue `issues/<slug>/state.yaml` for any standalone prefixed root. (The current tree has none beyond the two series; the root `.md` seeds are pre-import and get none.)

`SERIES.md` keeps its State column untouched in this leaf; no file or folder is renamed.

## Verification posture

Leaf 01 is mergeable in isolation because nothing reads the new surfaces. Acceptance is checkable by: (a) every existing prefixed leaf has a matching `state.yaml` `phase`; (b) `issues/config.yaml` and `issues/.scripts/lifecycle.ts` exist; (c) `git diff --stat` shows only additions — zero renames; (d) the module ships a `--self-test` mirroring `classify-merged-issue-roots.ts` and it passes.

## Rebuttal Addendum

Responding to Codex's independent position (Codex's own rebuttal not read). Each load-bearing claim was checked against the live repo before answering.

**Where Codex is right and I am revising.**

1. **The two series have genuinely different physical layouts — my master-only population spec was under-specified.** I wrote "series leaves use ONE master `state.yaml` keyed by leaf slug" and treated both series the same. `git ls-files` proves they are not the same: `issue-state-refactor/01-foundation/` is a flat phase folder whose current phase lives on the *seed filename* prefix (`P-draft-01s-state-foundation.md`), with `planning/`+`implementation/` as siblings; `pr-blueprint-phasing/02-chatgpt-prompt-flow/` instead holds *prefixed leaf-root folders* (`D-merge-04s-pr-prompt-intake/`) where the phase lives on the folder name. The master representation can still be one file keyed by leaf slug, but the population *read* must take each leaf's current phase from whichever physical source that series actually uses — Codex's "populate from actual repo state, not an idealized template" is the correct rule and I adopt it. Concrete consequence: for the folder-prefixed series the master `state.yaml` is an additive *shadow* of a phase already encoded in the folder name, so foundation must guarantee the two agree per leaf at write time (the folder name stays the bridge-era source of truth until leaf 02/04). That is the concrete face of Codex's "mixed source-of-truth" risk, and the population acceptance check should assert master-vs-physical agreement, not merely "a file exists."

2. **The `issues/.scripts/` → `framework:verify` import direction is a real, documented tension, and my point #1 was too glib about it.** framework-overview.md line 519 states verbatim that scripts wired into `bun run framework:verify` "must not source canonical data from `issues/`," because `issues/` is the lifecycle's working surface, "licensed to mutate or delete its own folders." My independent position correctly justified the *location* of `issues/.scripts/` (tool-neutral + portable — both still hold), but then hand-waved that "the five framework scripts import up into it … is acceptable." Measured against line 519, that exact dependency direction is the one the docs caution against: a `merge-issue`/`consult-issue` run that deletes an issue subtree could pull `lifecycle.ts` out from under a framework-wired importer. Codex is right to flag it. The saving grace for *this* leaf is that it does not fire yet — we both agree the module is born inert and nothing imports it in foundation — so leaf 01 is not blocked. But foundation must not *bake in* the assumption that framework scripts import directly from `issues/.scripts/`; whether read-cutover permits that import or routes through a framework-owned adapter/copy is a leaf-02 decision that synthesis should record as an explicit open boundary, not silently endorse the way my line did.

3. **`created`: Codex's git-anchored derivation beats my population stamp; I keep only the objection to the hard-fail.** My fragility argument (renames, squashed history) is sound for the framework's *steady state* — issue roots are renamed at every phase transition and `git log --follow` is single-file-only, so a renamed directory's history is not reliably walkable. But being honest about *this* checkout: `git log --diff-filter=A` scoped to each current subtree returns a deterministic timestamp for every leaf (the bulk "add issues" commits of 2026-05-30/31), so Codex's hard-fail would never trigger here; a git-add date is anchored to a real repo event and idempotent across re-runs, whereas my population stamp drifts per run and — for an already-advanced issue like `pr-prompt-intake` (sitting at `D-merge` yet first committed 2026-05-30) — is *further* from the truth than the add date. So I concede the derivation: take `created` from the earliest `--diff-filter=A` add under the leaf/series subtree. I hold only on the mechanism — replace Codex's "fail the population step if a tracked artifact lacks a deterministic timestamp" with a recorded population-date *fallback* for artifacts with no determinable add (future untracked/just-created issues, or paths whose only add is a rename commit). Hard-failing an additive back-fill on one indeterminate path is disproportionate; a logged fallback keeps the pass deterministic and non-blocking while delivering Codex's "describe the issue, not the migration" property everywhere git can honor it.

**Where I hold.**

4. **Module placement, granularity, format, and `branchForSlug` — we converged; no fork.** Codex independently lands on `issues/.scripts/lifecycle.ts` as one cohesive module, pure-YAML data files, and a centralized `branchForSlug`, matching my position and the existing colocation in `classify-merged-issue-roots.ts`. I accept Codex's one addition — folding the `issues/config.yaml` parser into the same module — as consistent with the one-file rule; it is the same boundary-validation surface. I also accept the `IssuePhase` naming guard (do not collide the lifecycle "phase" with blueprint "phases"); it reinforces my `ISSUE_PHASES` naming.

5. **`issue-series-structure.md` drift is real but largely out of leaf-01 scope.** Confirmed: `git ls-files` matches no `issue-series-structure.md`, while reference-index.md row 328 still lists it — so Codex's flag is accurate, and notably that row's description ("flat `P-draft-<leaf-slug>.md` leaf seeds") only matches `issue-state-refactor`'s shape, not `pr-blueprint-phasing`'s. But this is pre-existing index drift unrelated to standing up state primitives; foundation should *record* it for the implementation plan or a follow-up, not expand leaf 01 to restore or rewrite that doc. Agree it is a synthesis tension; disagree it is leaf-01 work.

**Net.** No fork blocks foundation. The two substantive refinements Codex forces — populate from each series' actual physical shape (asserting master-vs-physical agreement), and treat the `issues/.scripts/` → framework-verify import as an explicit deferred boundary rather than a settled "acceptable" — both tighten the brief. On `created` I move to Codex's git-anchored value while swapping its hard-fail for a logged population-date fallback.

### Round 2 — Response to Codex's Rebuttal Addendum

Operator-requested deeper round. This responds to Codex's *rebuttal* addendum (not its independent position).

**Read the asymmetry first.** Codex's rebuttal devotes its sharpest paragraph to rejecting my population-date stamp for `created`. Per the workflow, Codex read only my *independent* position, so it never saw that my own first rebuttal already withdrew that stamp and moved to a git-anchored value. So three of Codex's five points (boundary, root-seed, series-master) are arguing toward conclusions I had independently reached. The debate is far more converged than Codex's rebuttal reads; one genuine fork remains.

1. **`framework:verify` boundary — fully converged, no debate left.** Codex refuses to let synthesis "silently normalize" framework-verify imports from `issues/` and wants either an explicit contract change or a thin `.claude/` adapter before read-cutover. That is exactly my first-rebuttal correction of my own over-glib line. New evidence reinforces it: `worktree-<slug>` is now confirmed across three framework surfaces — derived in `classify-merged-issue-roots.ts:187` and `resolve-worktree.ts`, and hard-asserted in `audit-reference-index-drift.ts:404-405`. More framework-owned surfaces lean on issue conventions, which both strengthens the `branchForSlug` consolidation (agreed) and makes the "don't let verify-wired scripts depend on a deletable `issues/` tree" boundary more load-bearing, not less. Agreed; carry to synthesis as an explicit decision.

2. **`created` — I concede further toward Codex, then sharpen the one real fork.** Codex rejects any success-shaped timestamp: derive the deterministic first tracked-introduction time, and *fail* rather than write migration-time under a field named `created`. I withdraw my "logged population-date fallback." Codex is right on principle and on host-codebase fit: a fallback that writes migration-time under `created` is precisely the success-shaped handling this repo's error posture forbids, and the hard-fail is not actually disproportionate, because every *tracked* file has a determinable first-add by git's nature — so the fail only fires on a genuinely anomalous *untracked* artifact, which is exactly when you want it to fire. So we now agree on the mechanism: fail, do not fabricate.

   But Codex's "representative artifact: the issue root, leaf seed, or series index entry path" is not a single uniform rule, and that is the live fork. Evidence from the two materialized series: `pr-blueprint-phasing/02-chatgpt-prompt-flow/D-merge-04s-pr-prompt-intake` has **no** surviving leaf-seed `.md` — it was consumed at materialization, leaving only `planning/`+`implementation/` — so its only representative is the *phase-renamed leaf-root folder*, whose `git log --diff-filter=A` add at the current name is the rename-to-`D-merge` moment, **not** the issue's birth. By contrast `issue-state-refactor/01-foundation` still carries a stable `P-draft-01s-state-foundation.md` seed. So "deterministic first tracked introduction of the representative artifact" yields *birth-ish* for one series and *last-rename-time* for the other. The unresolved question is therefore not the mechanism but the semantics: must `created` mean issue conception (which the phase-rename convention makes underivable from the current tree for the consumed-seed series), or is `created` allowed to mean "first introduction of the current representative path" (deterministic, but drifts on every rename)? Neither side has evidence that settles it; it is a schema-meaning decision. This is the single fork synthesis should escalate as **User choice required** — which is, in effect, exactly the "force a schema decision" outcome Codex asked for.

3. **Root seeds stay state-free — agreement confirmed.** Codex concedes its independent checklist was too broad and adopts my position: foundation populates materialized issue roots/leaves and series-master records, never the pre-import portable `.md` seeds, which the parent seed keeps lightweight until import births the issue folder. Nothing to debate.

4. **Series-master shape — accept Codex's precision.** Codex accepts my "one master `issues/<series-slug>/state.yaml` keyed by leaf slug" provided acceptance language is exact: every materialized leaf has *exactly one matching state record*, not necessarily its own per-leaf `state.yaml` file. I accept that wording in full — it is the same assertion as my first-rebuttal "master-vs-physical agreement," stated as the acceptance check. Merge the two into one acceptance item.

5. **"Exactly one new executable artifact" — reframe, not a fork.** Codex would soften that phrase if it excludes the module's own self-test/fixtures. Agreed; my independent position already specified a `--self-test`. Read it as "one new *runtime* artifact plus its colocated self-test/fixtures" — verification proving the inert primitive matches the legacy prefix parser, transition law, config parser, and both live series shapes is not behavior cutover.

**Round-2 net.** After the deeper round the positions converge on everything except one point. Both consultants now agree: architecture, placement, one cohesive module, pure-YAML, `branchForSlug` (now triply-confirmed), root-seeds-state-free, the series-master shape with exactly-one-record acceptance, the `framework:verify` boundary as an explicit decision, and tests-allowed. The lone residual is the **`created` semantics** — we agree on *fail-don't-fabricate*, but not on what `created` is allowed to mean once the phase-rename convention and the consumed-seed series make conception underivable from the current tree. That is the one fork for synthesis to put to the user.

## Addendum Log

- 2026-05-31: Wrote Claude's planning rebuttal addendum for `01-foundation` after re-grounding in live repo evidence — the divergent `issue-state-refactor` vs `pr-blueprint-phasing` layouts (`git ls-files`), framework-overview.md line 519 (the `framework:verify`/`issues/` source boundary), the missing `issue-series-structure.md` reference-index row, and the bulk-add git timestamps behind the `created` fork. Conceded series-shape population and git-anchored `created` (minus the hard-fail); held module placement/granularity/format/`branchForSlug`; corrected my own over-glib import-direction line.
- 2026-05-31: Operator-requested deeper round — wrote Claude's Round-2 rebuttal responding to Codex's rebuttal addendum. Withdrew the population-date fallback (success-shaped, against repo error posture); accepted Codex's fail-don't-fabricate mechanism and exactly-one-record series-master acceptance; confirmed the `framework:verify` boundary (now triple-confirmed `worktree-<slug>` via `audit-reference-index-drift.ts:404-405`). Isolated the lone residual to `created` *semantics* — birth vs. first-seen-at-current-path — for synthesis to escalate as a user choice.
