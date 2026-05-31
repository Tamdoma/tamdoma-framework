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

Pending Codex's independent position.
