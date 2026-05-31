# Position

The implementation should proceed, but not from the current implementation scaffold as-is. The approved planning brief is now the real contract; `implementation/plan.md` still says planning is pending, status is `P-draft`, and deliverables/checklists are provisional. Before execution, synthesis needs to promote the planning decision into an execution-grade implementation plan, then `implement-issue` can run from that plan. The authoritative lifecycle phase is already `I-draft` in `state.yaml`, and issue phase vocabulary is owned by `state.yaml` rather than visible path shape. `.claude/docs/llm-context.md`

My independent recommendation is to keep the implementation narrow and ordering-driven: first make the physical rename observable as a pure git move, then change the code that no longer needs bridge behavior, then remove prompt-native skill defenses, then update the one canonical vocabulary sentence and verify the lanes separately. The local lifecycle module owns executable parser/writer law while the global issue skills own prompt-native phase semantics, so this leaf has two different edit surfaces and they should not be collapsed into one broad rewrite. `.claude/docs/reference-index.md`

The highest-risk implementation mistake would be deleting bridge code before the repository has a committed stripped path history. `createdFor` currently relies on `git log --follow --diff-filter=A`, while `createdForCurrentRepresentative` and `stagedRenameSourceFor` exist specifically to survive in-flight staged renames. `issues/.scripts/lifecycle.ts` Once the pure rename is committed, those bridge helpers become removable; before that commit, removing them risks breaking the `created` invariant the series audit checks.

The second-highest risk is treating "remove NORMALIZE" or "delete duplicate guards" as whole-section deletion. The path-as-state branches are dead after the strip, but ordinary merge hygiene and series materialization collision checks still serve real jobs. Keep the merge skill's `D-merge` confirmation, dirty-worktree commit, rebase, and main-revision capture; keep `consult-issue` worktree write-location guidance and series-slug collision protection; delete only the name-sync, duplicate-prefix, staged-rename, D3, and D7 residue. The split authority between skills and the lifecycle module is intentional, not an implementation smell. `.claude/docs/reference-index.md`

# Recommended Direction

Use a staged implementation plan with hard checkpoints:

1. Rewrite `implementation/plan.md` first so it no longer says planning is pending. Carry over the approved planning checklist nearly verbatim, because the planning synthesis already resolved all six gates.
2. Inventory the live prefixed targets using both tracked paths and filesystem paths. The working tree already contains untracked consult artifacts under this leaf, so the implementation plan should explicitly keep those out of the pure rename commit.
3. Make the first implementation commit a pure rename-only commit: all prefixed tracked `issues/` paths become slug-only or marker-only, with no content edits.
4. Immediately verify the rename commit with `git --no-pager diff --summary`, sampled `git log --follow --diff-filter=A -- <new path>`, and `bun issues/.scripts/lifecycle.ts --audit-bridge`.
5. Update locator text and hardcoded references after the pure rename: both `SERIES.md` files, parent-seed references, phantom-row File text if choosing the approved default, and `auditLiveSeries`'s parent-seed literal.
6. Retire `lifecycle.ts` bridge plumbing only after the rename is committed: delete `stagedRenameSourceFor`, delete `createdForCurrentRepresentative`, reduce live artifact recognition to marker-only, and leave exactly one legacy-prefix detector used only for fail-loud migration residue.
7. Update the classifier so slug-only top-level `.md` seeds are discovered, and add the F6/D3 guard for top-level prefixed directories without `state.yaml`.
8. Add durable tests on the surfaces already in use: lifecycle self-test for marker-only/fail-loud behavior, classifier self-test for slug-only discovery, and hook test coverage through `test-merge-docs-scripts.ts` for any exported classifier helper.
9. Apply behavior-equivalent edits to both global skill trees for `merge-issue` and `consult-issue`; verify parity after the edits.
10. Update only the canonical lifecycle vocabulary sentence in `llm-context.md` unless a directly misleading satellite sentence is found. `framework:verify` must not source live issue data, so keep live series checks in the explicit `--audit-bridge` lane. `.claude/docs/framework-overview.md`

This keeps the implementation aligned with the approved plan while reducing the chance of a half-migrated state where paths are stripped but the checker still expects prefixed artifacts, or bridge code is deleted before git history can prove `created`.

# Risks

1. **Stale implementation plan.** The current execution brief is still a scaffold. Running `implement-issue` against it would rely on the planning brief by implication instead of an explicit implementation contract.

2. **Dirty consult artifacts around a rename-only commit.** `state.yaml` is modified and this leaf's planning/implementation folders are untracked. Those changes are valid workflow state, but they can contaminate the pure rename commit if the implementer does not isolate commit boundaries.

3. **Created-date regression.** Removing the staged-rename bridge before the pure rename is committed could make `createdFor` fail on renamed artifacts. The implementation sequence should prove `git log --follow --diff-filter=A` works before deleting the wrapper. `issues/.scripts/lifecycle.ts`

4. **Classifier over-correction.** Switching top-level seed discovery from prefixed names to every `.md` file is correct post-strip, but the fail-loud guard must target only a stranded prefixed directory without `state.yaml`; it should not reject valid slug-only series folders or marker-only series leaves.

5. **Skill prose over-deletion.** The stale path-as-state rules should die, but worktree-location guidance, merge hygiene, and series-slug collision checks still protect live workflows.

6. **Verification-lane bleed.** The live-series audit belongs in `--audit-bridge`; `framework:verify` remains fixture-safe and must not start depending on mutable `issues/` state. `.claude/docs/framework-overview.md`

# Simpler Alternative

The simplest acceptable execution path is not a smaller scope; planning already approved the full strip-and-retire movement. The simpler path is stricter sequencing:

- Update `implementation/plan.md` from the planning brief.
- Land the pure rename first.
- Then make code/doc/skill edits in small surface-specific commits.
- Defer cosmetic renames such as `--audit-bridge`.
- For the phantom `pr-blueprint-phasing` rows, use the approved default of stripping retained File text only, with the strict-minimal fallback of leaving them untouched if locator normalization creates extra churn.

I would not split off the F6/D3 guard or the classifier seed-discovery change. They are what prevent the stripped representation from silently losing root seeds or silently ignoring a broken prefixed directory.

# Checklist

- [ ] Rewrite `implementation/plan.md` so its status, trigger, deliverables, risks, checklist, verification steps, and done-means reflect the approved planning decision rather than the original scaffold.
- [ ] Preflight tracked and filesystem prefix inventory under `issues/`; record the exact rename set and keep untracked consult artifacts out of the pure rename commit.
- [ ] Commit the bulk `git mv` rename with no content edits.
- [ ] Verify the rename commit with `git --no-pager diff --summary`, sampled `git log --follow --diff-filter=A -- <new path>`, and `bun issues/.scripts/lifecycle.ts --audit-bridge`.
- [ ] Update `SERIES.md`, parent seed references, phantom-row locator text if using the default, and the `auditLiveSeries` hardcoded parent-seed path.
- [ ] Delete staged-rename bridge helpers from `issues/.scripts/lifecycle.ts` after the rename proof is green.
- [ ] Convert prefix parsing into one fail-loud detector with no normal resolution path.
- [ ] Update classifier seed discovery to slug-only `.md` seeds and add the stranded prefixed-directory guard.
- [ ] Add durable lifecycle/classifier/hook tests for marker-only discovery, slug-only seed discovery, and prefixed-residue failure.
- [ ] Remove path-as-state defenses from both global skill trees while preserving non-path hygiene and series collision protection.
- [ ] Update the canonical `llm-context.md` issue-lifecycle vocabulary sentence; avoid duplicating that wording into satellite docs unless a specific sentence is wrong.
- [ ] Run the full verification battery named by the planning brief, including `--self-test`, `--audit-bridge`, `framework:verify`, hook tests, typecheck, parity scans, no-prefix scans, and `git --no-pager diff --check`.

## Rebuttal Addendum

Claude's implementation position improves the execution plan in four material ways, and I would fold those corrections into synthesis rather than defend my first-pass checkpoints.

First, Claude is right that `--audit-bridge` is the wrong verification checkpoint immediately after a pure rename-only commit. A zero-content `git mv` can prove history preservation, but the live audit still compares `SERIES.md` File-column locators against the physical artifact paths and still calls the hardcoded `issues/refactor-issues.md` parent-seed path. Until the locator/reference fixup commit lands, the audit is expected to fail for representation-mismatch reasons, not because the rename is bad. The corrected contract should be: after commit 1, verify only rename purity and sampled `git log --follow --diff-filter=A`; after commit 2, run `bun issues/.scripts/lifecycle.ts --audit-bridge` over both series. The live-series audit is explicitly separate from fixture-safe `framework:verify`, so this checkpoint split also matches the verification-lane contract. `.claude/docs/framework-overview.md`

Second, I agree that fixture migration is not optional. The lifecycle self-test fixture still contains `02-folder/02p-folder/`, so reducing live artifact recognition to marker-only without migrating that fixture would break the module's own fixture-only self-test. The merge recipe coverage fixture also still names `normalize:staged-rename-reconcile`, D3, and D7, so stripping those recipes from `merge-issue` without updating the coverage fixture would create a false verification failure. Synthesis should make both fixture moves lockstep items, not follow-up cleanup. `issues/.scripts/lifecycle.ts`

Third, Claude's callout on `createdLogEntries` is a useful precision fix. If `createdForCurrentRepresentative` and `stagedRenameSourceFor` are deleted, `createdLogEntries` becomes dead private helper code and should be removed too. The only real `created` call-site rewrite is `assertSeriesMatchesPhysical` moving from the wrapper to `createdFor`; the `auditLiveSeries` assertion already uses `createdFor` and only needs its path literal changed. That is a smaller and clearer module edit than my first wording implied. `issues/.scripts/lifecycle.ts`

Fourth, I agree with adding the bounded `merge-issue` shape-cue prose sweep to the implementation plan. The leaf's purpose is to remove issue-lifecycle prefixes as a live representation, so leaving `D-merge-...` described as a root shape in `merge-issue` would preserve stale operator guidance even after D3/D7 and the path-as-state NORMALIZE branches are gone. This should be scoped to the misleading shape-cue/SWEEP/failure-rule wording Claude identified, while preserving ordinary merge hygiene and state.yaml-based `D-merge` confirmation. The skill/module authority split still matters: global issue skills own prompt-native phase semantics, and `issues/.scripts/lifecycle.ts` owns executable parser/writer law. `.claude/docs/reference-index.md`

The one place I would not follow Claude's simpler alternative as the default is collapsing the pure rename and locator fixups into one commit. It is valid as an emergency fallback, but it loses the cleanest proof that the 19 path changes are pure `R100` moves. The better synthesis is a two-commit sequence with an explicitly red-aware gap: commit 1 is rename-only and is verified by rename/history checks only; commit 2 fixes locators and makes `--audit-bridge` green. That preserves the auditability my first position cared about while correcting the impossible checkpoint Claude found.

For synthesis, I would update `implementation/plan.md` to carry these deltas:

- Replace "audit green immediately after pure rename" with "rename/history checks after commit 1; live audit after locator/reference fixups."
- Add lockstep migration for the lifecycle fixture and the merge-recipe coverage fixture.
- Delete `createdLogEntries` alongside the staged-rename wrapper helpers.
- Treat the classifier guard as a pure per-entry decision that tests `parseIssueRootName(...) !== null`, never `.state`, to stay within the existing no-name-derived-state test.
- Include the bounded `merge-issue` stale shape-cue prose sweep in the global-skill workstream.
- Keep the two-commit implementation path as the preferred path, with one combined commit only as a fallback if the intermediate gap becomes operationally noisy.

## Addendum Log

- 2026-05-31: Added Codex's rebuttal to Claude's independent implementation position. Accepted Claude's corrections on the post-rename audit checkpoint, lockstep fixture migrations, `createdLogEntries` deletion, and bounded `merge-issue` stale shape-cue prose sweep; retained the two-commit rename/fixup sequence as the preferred synthesis path with corrected verification timing. Leaf remains `I-draft` until Claude's owned implementation rebuttal is present and synthesis advances the phase.
- 2026-05-31: Replaced the placeholder with Codex's independent implementation position. Grounded the position in the approved planning brief, the current scaffold mismatch, live `lifecycle.ts` and classifier surfaces, both global skill trees, and the configured grounding docs. Leaf remains `I-draft` pending Claude's independent implementation position and one rebuttal round each.
