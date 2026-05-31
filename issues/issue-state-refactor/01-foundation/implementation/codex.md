# Position

Codex's implementation position is that leaf 01 should execute as a small, inert foundation patch with no read or write cutover. The approved planning brief is already specific enough to drive implementation, but the current `implementation/plan.md` is still a placeholder from before planning synthesis. Implementation synthesis should therefore replace that placeholder before execution, using the approved planning decision as the real contract.

The safest execution shape is one committed lifecycle module plus additive YAML data. Do not touch existing prefix readers, folder names, seed filenames, worktree homes, merge behavior, or `framework:verify` wiring. This leaf should prove the future state model can faithfully describe today's repo, not make today's repo consume it.

# Recommended Direction

Build `issues/.scripts/lifecycle.ts` as one cohesive Bun TypeScript module. Keep all exported lifecycle law there:

- `ISSUE_PHASES` as the ordered tuple: `P-draft`, `P-synth`, `I-draft`, `I-synth`, `I-ready`, `C-ready`, `C-fix`, `D-merge`.
- `IssuePhase` derived from that tuple.
- allowed transition data for the existing lifecycle.
- `parseIssueRootName(name)` matching the current legacy prefix parser in `.claude/workflow/scripts/classify-merged-issue-roots.ts`.
- `branchForSlug(slug)` returning `worktree-${slug}` and nothing about worktree paths.
- parser functions for per-issue `state.yaml`, series-master `state.yaml`, and `issues/config.yaml`.

Use `js-yaml`, which is already in `package.json`, and confine YAML shape validation to the parser boundary. After parsing, use typed values directly rather than carrying nullable or loosely typed data through the module. If `unknown` is needed because `js-yaml` returns external data, keep it inside the parser boundary only.

Use pure YAML files:

- `issues/config.yaml` with explicit Tamdoma grounding paths, no discovery, and no lazy bootstrap behavior.
- `issues/issue-state-refactor/state.yaml` as the series master keyed by leaf slug.
- `issues/pr-blueprint-phasing/state.yaml` as the series master keyed by leaf slug.
- one `state.yaml` in each materialized issue/leaf root.

For this repo's two live series, population should read current phase from actual physical shape:

- `issue-state-refactor` leaves are flat phase folders whose phase lives in the leaf seed filename.
- `pr-blueprint-phasing` leaves are prefixed leaf-root folders whose phase lives in the folder name.

The population step should assert every series-master record agrees with that physical source. It should derive `created` from deterministic `git log --diff-filter=A` first-add history for the representative tracked artifact and fail with the target path named if the value cannot be derived. Do not write a population-date fallback and do not stamp pre-import portable root seeds.

For tests, prefer an embedded `--self-test` lane in `issues/.scripts/lifecycle.ts`, matching the style already used by `.claude/workflow/scripts/classify-merged-issue-roots.ts` and `.claude/workflow/scripts/audit-reference-index-drift.ts`. Cover the pure functions and schema parsers with inline fixtures, then add live-shape checks that read the two materialized series. Verification for this leaf should include:

- `bun issues/.scripts/lifecycle.ts --self-test`
- a no-runtime-import check proving existing framework and skill code do not import `issues/.scripts/lifecycle.ts`
- `git --no-pager diff --stat` review proving additions only and zero renames

# Risks

The main risk is letting this foundation leaf quietly become a read-cutover leaf. Any import from existing runtime surfaces, especially scripts wired into `bun run framework:verify`, would cross a boundary the planning brief explicitly deferred to leaf 02.

The second risk is over-modeling the YAML. The schema needs enough identity to describe the current materialized issue, its phase, branch, and created timestamp, plus enough series-master structure to check one record per materialized leaf. It should not add unneeded lifecycle metadata that later leaves would have to preserve.

The third risk is treating both live series as if they share one physical layout. They do not. The implementation must handle flat seed-file phase markers and prefixed leaf-root folders separately, then converge them into the same state schema.

The fourth risk is making `created` look stronger than the resolved planning decision. It means "first tracked introduction of the current representative path," not original idea birth. The schema and fixture expectations should preserve that exact meaning.

# Simpler Alternative

A smaller but still acceptable implementation would create only `issues/.scripts/lifecycle.ts`, `issues/config.yaml`, and the two series-master `state.yaml` files, while deferring per-leaf `state.yaml` files. I do not recommend it because the approved planning acceptance requires every materialized leaf/issue to have exactly one matching state record. Dropping per-leaf files would make leaf 02 start with an incomplete target surface.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis so it no longer says planning is pending.
- [ ] Add `issues/.scripts/lifecycle.ts` as the only new runtime code artifact.
- [ ] Export the lifecycle phase tuple, `IssuePhase`, transition table, legacy prefix parser, `branchForSlug`, and YAML parser functions.
- [ ] Keep the module inert: no imports from `.claude/`, skill-local scripts, package scripts, hooks, or framework verification paths in this leaf.
- [ ] Create `issues/config.yaml` with explicit Tamdoma grounding paths and no discovery behavior.
- [ ] Create series-master `state.yaml` files for `issue-state-refactor` and `pr-blueprint-phasing`.
- [ ] Create per-leaf `state.yaml` files for every materialized leaf in both live series.
- [ ] Do not create state files for pre-import portable root seed markdown files.
- [ ] Populate phases from actual physical shape, then assert series-master values match physical prefixes.
- [ ] Populate `branch` with `branchForSlug(slug)`.
- [ ] Populate `created` from deterministic git first-add history; halt on any non-derivable target rather than fabricating a timestamp.
- [ ] Add `--self-test` coverage for transitions, prefix parsing, branch derivation, config parsing, state parsing, and both live series shapes.
- [ ] Verify no existing runtime path imports the new module.
- [ ] Verify the diff is additions only with zero renames.

## Rebuttal Addendum

Claude's implementation position is a stronger host-fit version of the same execution shape, and I would adopt most of it into synthesis. The `classify-merged-issue-roots.ts` skeleton is the right model for this repo: Bun shebang, exported pure helpers, `--self-test`, git calls through `git -C`, and no package-script registration in this leaf. I also agree with direct `js-yaml` instead of a `.claude/` helper. The module's whole justification is that it is tool-neutral and later init-shippable; importing back into `.claude/` would undercut that reason before read-cutover even starts.

The main correction is against my own first pass: I over-specified per-leaf `state.yaml` files. The planning synthesis says the series master is keyed by leaf slug and that acceptance is exactly one matching state record per materialized leaf, "not necessarily a per-leaf file." Claude's recommendation to write series-master records for the two live series, and only write per-issue `state.yaml` for standalone prefixed roots, fits that text better. Since there are no standalone prefixed roots beyond the two series in the current tree, implementation should not add per-leaf `state.yaml` files under every series leaf folder.

I would keep three tightening points for synthesis. First, the written records should include `branch: worktree-<slug>` wherever the schema expects branch identity; Claude's examples omit it even though both planning and `branchForSlug` justify the field. Second, the master-key rule should be explicit: keys are clean leaf slugs from `SERIES.md`, while representative artifact discovery may use marker slugs such as `01s-state-foundation`; those must never leak into the master keys. Third, `createdFor` must be specified as oldest deterministic add timestamp after `--follow`, with an empty result throwing the path-named error. That keeps the resolved "created means first tracked introduction of the current representative path" rule precise enough to implement.

Net: synthesis should mostly take Claude's implementation detail, replace my per-leaf-file checklist item with series-master records plus standalone-only per-issue state, keep the module unregistered and inert, and preserve the branch/clean-slug/created precision above.

## Addendum Log

- 2026-05-31: Wrote Codex's independent implementation position after reading the approved planning synthesis, the stale implementation placeholder, the live series layouts, the existing workflow scripts, package/tsconfig surfaces, framework verification boundary, and representative git first-add timestamps.
- 2026-05-31: Wrote Codex's implementation rebuttal after reading Claude's independent implementation position only. Conceded that series leaves should be represented as series-master records rather than per-leaf `state.yaml` files, agreed on unregistered `--self-test` and direct `js-yaml`, and retained branch, clean-slug, and deterministic `created` precision for synthesis.
