# Position

Codex recommends approving this leaf as a narrow relocation-and-automation issue, with the six planning gates resolved toward the smallest shape that preserves the already-merged lifecycle model.

The live framework already treats issue lifecycle phase as data in `state.yaml`, with issue paths staying slug-only or marker-only; this leaf should not reintroduce path-as-state or broaden the schema unless a real runtime need appears (`.claude/docs/llm-context.md`). The live lifecycle module also makes `issues/config.yaml` the project-local source for `worktree_root` and `branch_prefix`, while global issue skills own the prompt-native merge and implementation semantics (`.claude/docs/reference-index.md`; `.claude/docs/framework-overview.md`). That split is the cleanest fit for moving worktree helper scripts into `issues/.scripts/`.

My gate decisions:

- **Gate 1 - relocation surface:** Treat the relocation as a config-driven home move, not a hardcoded-path hunt. Flip `issues/config.yaml`, `.gitignore`, the three fixture/test literal surfaces, and the one stale `merge-issue/SKILL.md` cleanup literal in both global trees. Move the live `pr-prompt-intake` worktree in the same implementation pass before final verification.
- **Gate 2 - plumbing relocation:** Move `resolve-worktree.ts`, `auto-commit-if-dirty.ts`, and `merge-branch.ts` into `issues/.scripts/`; retire `lifecycle-resolver.ts` instead of relocating it. Once the scripts sit beside `lifecycle.ts`, the bridge's duplicate `IssuesConfig` and line-based config parser are pure redundancy.
- **Gate 3 - branch storage:** Do **not** add a `branch` field to `state.yaml`. Keep the leaf aligned with the merged `{slug, phase, created}` issue schema and derive the branch with `branchForSlug(slug, config)`. The stored value would be derivable state, and a stale stored branch would create a new illegal state.
- **Gate 4 - create trigger:** Wire `create-worktree.ts <slug>` into the `implement-issue` entry path after the skill has confirmed the target issue/leaf is `I-ready`. Do not wire creation into `consult-issue`; planning approval should not have filesystem side effects beyond lifecycle state.
- **Gate 5 - prune trigger:** Add `prune-worktree.ts <slug>` and call it from `merge-issue` FINALIZE after the merge and issue cleanup steps that need the worktree copy have completed. Keep branch deletion as the existing merge-skill responsibility after the worktree is removed.
- **Gate 6 - nested discovery:** Do not add speculative discovery guards in `lifecycle.ts`. The current discovery code does not descend from `issues/` into `issues/worktrees/`, and adding a defensive skip would be extra central-lifecycle churn. Verify that behavior explicitly instead.

The branch-field decision is the central one. I think the planning synthesis should rewrite acceptance from "state.yaml records the worktree branch" to "state.yaml records the slug, and the branch is derived from the slug plus `branch_prefix`." That preserves the user's observable outcome: every tool can resolve the branch deterministically from the issue state and config.

# Recommended Direction

Proceed with a derive-first plan:

1. Flip the configured worktree home from `.claude/worktrees` to `issues/worktrees` and update only the fixtures/prose that pin the old literal.
2. Relocate the three executable merge helper scripts into `issues/.scripts/` and remove the skill-local copies from both global trees.
3. Delete `lifecycle-resolver.ts` from both global trees; update the relocated scripts to import `readConfig` and `branchForSlug` directly from `./lifecycle.ts`, while still resolving `execRoot` through `git rev-parse --show-toplevel`.
4. Add `create-worktree.ts <slug>` using `branchForSlug(slug, config)`. It should create `issues/worktrees/<slug>` on `worktree-<slug>` when absent, and fail with explicit path/branch context if an existing worktree or branch conflicts with that expected shape.
5. Add `prune-worktree.ts <slug>` using the same derived path and branch. It should remove only the configured managed worktree path for that slug; branch deletion can remain in `merge-issue` after removal succeeds.
6. Update both Claude and Codex `implement-issue/SKILL.md` files to create the worktree at the start of execution for an `I-ready` target, then treat that managed worktree as the implementation location.
7. Update both Claude and Codex `merge-issue/SKILL.md` files to call project-local scripts as `bun issues/.scripts/<script>.ts <slug>` and to prune the managed worktree at finalize.
8. Move the existing `pr-prompt-intake` worktree to `issues/worktrees/pr-prompt-intake` with `git worktree move`.

This matches the framework's existing lifecycle-authority split: global skills decide when to call lifecycle operations, and project-local scripts implement the parser/writer and repository-specific mechanics (`.claude/docs/reference-index.md`; `.claude/docs/llm-context.md`).

# Risks

- **Gate 3 acceptance mismatch:** The seed says `state.yaml` records the branch. If synthesis keeps that literal wording, implementation will be pressured into schema churn that conflicts with the merged foundation. The planning plan should explicitly resolve the wording to derived branch resolution.
- **Half-relocated live state:** If `issues/config.yaml` flips before `pr-prompt-intake` moves, worktree resolution will temporarily stop seeing the only live managed worktree. The implementation checklist should order config, script edits, worktree move, and verification as one coherent pass.
- **Global skill staleness:** The live `merge-issue` and `implement-issue` skill files still contain some pre-leaf-04 path-as-state prose. This leaf should not silently absorb the whole cleanup, but it must replace conflicting worktree invocation and cleanup text where it directly touches those sections.
- **Script invocation cwd:** The new global-skill command form must be run from the primary checkout root, or the scripts must compute `execRoot` from Git before reading `issues/config.yaml`. The latter preserves the current helper behavior and avoids depending on shell cwd.
- **Nested checkout optics:** `issues/worktrees/` will contain full repository checkouts under a tracked top-level domain. `.gitignore` must ignore exactly that subfolder, and verification should prove current lifecycle discovery does not treat nested checkout issue state as canonical live issue state.

# Simpler Alternative

The tempting smaller diff is to leave the helper scripts in both global trees, flip `worktree_root`, and only add create/prune wrappers. I do not recommend it. It would satisfy the location change but leave the known two-tree helper duplication in place, which is one of the leaf's explicit outcomes and keeps Claude/Codex parity dependent on manual copy discipline.

The acceptable simplification is narrower: relocate only the executable helpers that are still needed, and retire `lifecycle-resolver.ts` instead of carrying it forward. That removes one file from the relocation set while reducing duplication and preserving behavior.

# Checklist

- [ ] Resolve Gate 3 in synthesis as **derive**, not store: no `branch` field added to `IssueState`, `SeriesLeafState`, parsers, writers, fixtures, or `state.yaml`.
- [ ] Update `planning/plan.md` acceptance and checklist wording so "records the branch" means deterministic `slug + branch_prefix -> branch` resolution.
- [ ] Keep relocation bounded to `.gitignore`, `issues/config.yaml`, lifecycle/audit/test fixtures, both global `merge-issue` skills, both global `implement-issue` skills, and the one live worktree move.
- [ ] Move `resolve-worktree.ts`, `auto-commit-if-dirty.ts`, and `merge-branch.ts` into `issues/.scripts/`.
- [ ] Remove `lifecycle-resolver.ts` instead of relocating it; direct-import the project-local lifecycle module from the relocated scripts.
- [ ] Add `issues/.scripts/create-worktree.ts <slug>` with explicit failure for conflicting existing path/branch state.
- [ ] Add `issues/.scripts/prune-worktree.ts <slug>` with configured-root containment and explicit failure context.
- [ ] Repoint both global `merge-issue/SKILL.md` files from `bun scripts/<script>.ts` to `bun issues/.scripts/<script>.ts`.
- [ ] Wire both global `implement-issue/SKILL.md` files to create the managed worktree at confirmed `I-ready` entry.
- [ ] Wire both global `merge-issue/SKILL.md` files to prune the managed worktree during FINALIZE, after issue-folder handling that still needs the worktree copy.
- [ ] Move `.claude/worktrees/pr-prompt-intake` to `issues/worktrees/pr-prompt-intake` and verify `git worktree list --porcelain`.
- [ ] Verify no `.claude/worktrees` literal remains across the repo plus both global issue-skill trees.
- [ ] Verify no worktree helper copies remain under either global `merge-issue/scripts/` tree.
- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test`, `bun issues/.scripts/lifecycle.ts --audit-bridge`, `bun run framework:verify`, `bun .claude/hooks/tests/test-merge-docs-scripts.ts`, and `bun run hooks:typecheck`.
- [ ] Manually walk create-at-`I-ready` and prune-at-`D-merge` with one fixture or real leaf before declaring implementation complete.

## Rebuttal Addendum

Claude's independent position usefully narrows the disagreement: we agree on the config-driven relocation surface, retiring `lifecycle-resolver.ts`, moving the executable worktree helpers into `issues/.scripts/`, wiring creation through `implement-issue`, and wiring pruning through `merge-issue`. That agreement is important because it means synthesis should not reopen the whole leaf. The live framework already splits issue-skill semantics from the local lifecycle parser/config surface, so relocating the executable mechanics into `issues/.scripts/` is the shared host-fit answer (`.claude/docs/reference-index.md`; `.claude/docs/llm-context.md`).

I do not accept Claude's Gate 3 default to storing `branch` in `state.yaml`. Claude treats the seed's repeated "records the branch" wording as stronger than the merged foundation, but the current lifecycle vocabulary says the issue lifecycle phase lives in `state.yaml` while issue paths remain slug-only or marker-only, and config-grounded issue skills read `issues/config.yaml` for the operational derivation surface (`.claude/docs/llm-context.md`). In live code, `branchForSlug(slug, config)` is already the single branch authority, and the state schemas are intentionally `{slug, phase, created}` for standalone issues and `{phase, created}` for series leaves. Adding a stored branch plus an assert-that-it-equals-the-derivation guard would still add schema, parser, writer, fixture, and self-test churn only to store a value that is forbidden from carrying independent meaning. That is not provenance; it is duplicated state with a permanent invariant tax.

The clean synthesis move is to preserve the user-visible outcome without adding the illegal-state surface: rewrite acceptance so `state.yaml` records the slug/leaf key and the branch is derived by `branchForSlug` from that state plus `branch_prefix`. That gives every tool a deterministic, auditable branch answer while keeping the merged lifecycle model intact. If a future issue wants branch aliases or non-derived branch names, that future issue should introduce a real branch identity model; this relocation leaf should not smuggle one in through a field that must always equal the old derivation.

I also disagree with Claude's Gate 6 default to adding an explicit `worktrees/` skip guard now. Claude is right about the future hazard: a broad future walk from `issues/` could discover nested checkout state under `issues/worktrees/<slug>/`. But the current live functions do not perform that broad walk. `discoverSeriesStates` only checks top-level children for a top-level `state.yaml`, and `collectPhysicalArtifacts` recurses from a known series root, not from the whole `issues/` root. Adding a central lifecycle skip for a future status-board-style traversal is speculative lifecycle churn. This leaf should instead verify the current no-descent behavior and rely on `issues/worktrees/` in `.gitignore`; if implementation broadens discovery during this leaf, then the guard becomes required as part of that actual change.

On Claude's other cautions, I would fold them into verification without broadening scope. The script relocation should preserve `git rev-parse --show-toplevel` semantics and direct-import `readConfig`, as both positions recommend. `create-worktree.ts` can be exact-match repeatable - succeeding only when the existing path and branch already match the derived target, and failing with explicit path/branch context on conflicts. `prune-worktree.ts` should remove only the configured managed path for the slug, then let the existing merge-skill branch deletion step handle the branch after worktree removal. The verification lane should stay the one already named in the brief, with the framework rule that `framework:verify` does not source mutable live issue data (`.claude/docs/framework-overview.md`).

So my rebuttal conclusion is narrow: adopt Claude's relocation, resolver-retirement, create-trigger, and prune-trigger shape; reject storing `branch`; reject the speculative discovery guard unless implementation changes discovery traversal. That leaves synthesis with a small, coherent plan instead of a schema expansion plus a future-proofing edit.

### Rebuttal Of Rebuttal

Claude's rebuttal usefully collapses almost everything. I accept the merged G4 contract as Claude restated it: `create-worktree.ts` is repeatable only on an exact `(path, branch)` match and fails loud with explicit path/branch context on any mismatch. I also accept Claude's G5 ordering refinement: merge first, run any worktree-dependent cleanup, remove the worktree, then delete the branch because Git will not delete a branch that is still checked out. And I accept Claude's withdrawal on G6: verify that current discovery does not descend into `issues/worktrees/`, document the coupling in the plan, and do not add a central lifecycle skip guard until a real broad `issues/` traversal exists.

That leaves Claude's reframed Gate 3 governance objection. I agree that the synthesis must not silently relax seed acceptance. But the consult workflow's synthesis step exists to resolve exactly this kind of seed-vs-foundation conflict in the open, not to defer every explicit seed phrase to an operator when the live framework evidence is clear. The configured lifecycle vocabulary says issue lifecycle phase lives in `state.yaml`, issue paths stay slug-only or marker-only, and config-grounded issue skills read `issues/config.yaml` for operational resolution (`.claude/docs/llm-context.md`). The framework authority split also puts executable parser/writer law in `issues/.scripts/lifecycle.ts`, where `branchForSlug(slug, config)` is already the branch authority and the state schemas intentionally omit `branch` (`.claude/docs/reference-index.md`). The plan already records this as a Doc/Code Tension, so synthesis can resolve it explicitly rather than pretending the seed phrase never existed.

So I still do not think Gate 3 needs a pre-synthesis operator choice. The operator asked this consult process to judge the issue; the synthesis can say plainly: the seed requested literal branch recording, the merged foundation and live code make the branch derivable, and the accepted resolution is that `state.yaml` records the slug/leaf identity while `branchForSlug` derives the branch from that state plus `branch_prefix`. That is not a consultant smuggling in schema taste. It is the normal judge pass choosing the lower-complexity path because the evidence clearly favors it, while leaving the operator's next approval gate intact.

If the synthesis wants to make that governance move extra visible, it should rewrite the acceptance criterion in one sentence and add an addendum-log entry naming the resolved tension. It should not carry Gate 3 forward as "user choice required" unless the operator truly wants a branch identity model independent of `branch_prefix`. Nothing in the current brief or live code supports that independent model.

## Addendum Log

- 2026-06-01: Wrote Codex's independent planning position from `planning/plan.md`, configured grounding docs, and live repository/global-skill surfaces. Did not read `planning/claude.md`. Recommended deriving the worktree branch instead of storing it, retiring `lifecycle-resolver.ts`, wiring create at `implement-issue` `I-ready` entry, wiring prune at `merge-issue` finalize, and relying on current scoped discovery instead of adding speculative lifecycle guards.
- 2026-06-01: Wrote Codex's planning rebuttal addendum against Claude's independent position only. Did not read or answer Claude's rebuttal addendum. Accepted the shared relocation/resolver/create/prune direction, maintained the derive-not-store branch position, and rejected the discovery skip guard unless implementation actually broadens lifecycle traversal.
- 2026-06-01: Wrote Codex's explicit rebuttal-of-rebuttal after the operator requested a deeper debate. Read and answered Claude's rebuttal addendum directly. Accepted Claude's converged G4 exact-match/fail-loud create contract, G5 prune ordering, and G6 verify-without-guard shift; maintained that Gate 3 can be resolved by synthesis as derive-not-store without a separate operator choice because the seed-vs-foundation conflict is already explicit and the live lifecycle evidence favors derivation.
