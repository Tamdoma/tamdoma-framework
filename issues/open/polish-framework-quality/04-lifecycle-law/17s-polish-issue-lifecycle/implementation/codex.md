# Position

Codex's implementation position: rewrite the scaffolded implementation brief into an execution plan that preserves the planning synthesis ordering exactly: read-only audit, payload contract restoration, mirror-paired prose polish, gated payload polish, then final sync and verification. The current `implementation/plan.md` is still a scaffold, so the implementation contract must be inherited from the synthesized `planning/plan.md` rather than invented anew.

The first implementation milestone should be contract restoration, not wording polish. The repo lifecycle script is the live behavior this series currently runs on, while the payload is stale in the exact surfaces the planning brief names: `lifecycle.ts` has the `phase`/`transition` control-root verbs and the directory-created instability, repo `prune-worktree.ts` has boundary-aware dirty handling plus `--self-test`, and the payload `prune-worktree.ts` remains a simple no-self-test remover (`issues/.scripts/lifecycle.ts`, `issues/.scripts/prune-worktree.ts`, `~/.claude/skills/init-issues/payload/issues/.scripts/prune-worktree.ts`). Therefore the implementation plan should require repo-to-payload porting of `lifecycle.ts`, `prune-worktree.ts`, and `classify-merged-issue-roots.ts` before any global skill prose edit.

The `createdRepresentativePath` repair should be treated as a narrow invariant restoration. The current directory path chooses the lexicographically first tracked child under a marker directory, so a later file that sorts earlier can change the derived `created` timestamp and make `assertSeriesMatchesPhysical` fail (`issues/.scripts/lifecycle.ts`). The execution plan should require a failing fixture first, then the smallest fix that derives directory creation from the directory pathspec's oldest added tracked content rather than a mutable child-file choice, with the existing file path behavior preserved.

The sync lane should remain write-only and final. `pull-init-issues-payload.ts` invokes the global sync script with `--into <repo-root>`, and the sync script accepts only `--into`, copies every payload file, asserts byte identity, and runs only the files listed in `SELF_TEST_FILES` (`.claude/workflow/scripts/pull-init-issues-payload.ts`, `~/.claude/skills/init-issues/scripts/sync-payload.ts`). Implementation should not add a report/dry-run mode just to support this leaf; the read-only baseline can use explicit hash/diff commands. It should add `prune-worktree.ts` to `SELF_TEST_FILES` as part of restoring the existing payload manifest contract because `PAYLOAD_FILES` already includes it (`~/.claude/skills/init-issues/scripts/sync-payload.ts`).

Global skill prose edits should be second-order work after the executable lifecycle contract is caught up. The prose pass should be mirror-paired, scratch-copy staged, and role-swap-normalized, with `.env` excluded from every parity artifact because it is secret operator state, not source parity. The Part III behavior-preserving protocol is the controlling standard for this whole leaf: polish structure and wording without changing behavior, and record non-polish findings rather than smuggling behavior changes into prose cleanup (`.claude/docs/quality-standards.md`).

# Recommended Direction

Synthesize `implementation/plan.md` around four concrete execution phases:

1. **Audit and staging.** Create local scratch copies of the 16 global skill folders and payload folder, excluding `.env` from recorded artifacts; run read-only baseline diffs/hashes for mirror parity and payload-vs-repo lag; run the current repo self-tests that are safe before mutation.
2. **Payload contract restoration.** Port the repo versions of the three lagging scripts into the `.claude` init-issues payload, add `prune-worktree.ts` to `SELF_TEST_FILES`, and implement the `createdRepresentativePath` fixture plus fix payload-side. Run the relevant payload self-test after each executable change.
3. **Mirror-paired polish.** Polish SKILL.md prose in small pairs, applying the same edit to the opposite mirror with only documented Claude/Codex role swaps. Keep locked templates, phase names, command names, state fields, and footer labels byte-stable unless the planning brief explicitly authorizes wording.
4. **Propagation and verification.** Run the no-`--into` sync to mirror payload into `.codex`, then run `bun run issues:pull-init-payload` as the final repo propagation step. Verify byte identity, lifecycle self-tests, merge-recipe coverage, role-swap-normalized mirror parity, `docs:audit-drift`, `hooks:typecheck`, and `framework:verify` where runtime cost is acceptable for final sign-off (`package.json`).

The implementation plan should also make the active-control-root rule explicit: consult artifacts stay in the primary checkout, while any actual code edit during implementation can happen in the managed issue worktree. Lifecycle phase reads and transitions must continue to use the control-root state, matching the framework vocabulary for lifecycle control root versus inert worktree snapshots (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

# Risks

- **Early sync regression.** Running `bun run issues:pull-init-payload` before payload catch-up would overwrite the repo scripts from the stale payload because the lane copies unconditionally (`.claude/workflow/scripts/pull-init-issues-payload.ts`, `~/.claude/skills/init-issues/scripts/sync-payload.ts`).
- **Fixture that proves too little.** A `createdRepresentativePath` test that only covers the existing marker-folder happy path will miss the live failure. The fixture must add a later tracked file that sorts before the original scaffold and prove the `created` value stays stable.
- **Manifest drift.** Any new payload helper file is invisible unless `PAYLOAD_FILES`, `SELF_TEST_FILES`, and fresh-stamp imports are all updated. That makes a shared `test-helpers.ts` optional and gated rather than default (`~/.claude/skills/init-issues/scripts/sync-payload.ts`).
- **Secret leakage.** Mirror parity evidence can accidentally capture `broadcast-issue/.env`; the implementation plan should ban `.env` content from diffs, notes, and issue artifacts.
- **Prose changing law.** The skill polish pass touches lifecycle instructions. The plan should force behavior-preserving edits and separate deferred findings from executable changes (`.claude/docs/quality-standards.md`).

# Simpler Alternative

The simpler safe alternative is to defer broad Part II prose polish and execute only the contract restoration path: scratch-copy staging, repo-to-payload port, `prune-worktree.ts` self-test registration, `createdRepresentativePath` fixture plus fix, `.codex` payload mirror sync, final repo sync, and verification. That would satisfy the most urgent broken fresh-stamp contract with less editing surface, but it would leave the operator-requested global skill prose quality pass incomplete.

# Checklist

- [ ] Rewrite `implementation/plan.md` from scaffold to execution-grade brief, preserving the synthesized planning decision and implementation intent block.
- [ ] Stage scratch copies of the global skill mirrors and init-issues payload before any global edits; exclude `.env` from recorded artifacts.
- [ ] Run read-only mirror parity and payload-vs-repo baselines without invoking `issues:pull-init-payload`.
- [ ] Port repo `lifecycle.ts`, `prune-worktree.ts`, and `classify-merged-issue-roots.ts` into the `.claude` init-issues payload in small steps.
- [ ] Add `prune-worktree.ts` to `SELF_TEST_FILES` and run payload self-tests after the manifest change.
- [ ] Add the directory-created instability fixture before fixing `createdRepresentativePath`.
- [ ] Implement the narrow directory-created fix without changing phase names, transition guards, state fields, or CLI verbs.
- [ ] Mirror payload to `.codex` through the no-`--into` sync lane after origin payload self-tests pass.
- [ ] Polish SKILL.md files in mirror pairs with role-swap-normalized diffs after contract restoration.
- [ ] Run final `bun run issues:pull-init-payload` only after the repaired payload is authoritative.
- [ ] Verify `lifecycle --self-test`, `prune-worktree --self-test`, `docs:check-merge-recipe-coverage`, `docs:audit-drift`, `hooks:typecheck`, role-swap-normalized mirror parity, and final payload/repo byte identity.
- [ ] Record parity notes and deferred findings without secret content.

## Rebuttal Addendum

Claude's implementation position is directionally correct and should be promoted into synthesis. Its six-milestone runbook is a better execution shape than my four broad phases because it gives the executor explicit verification gates, abort criteria, and a concrete place to close the `createdRepresentativePath` design fork. I would adopt that structure, with contract restoration still first and prose polish still second-order.

The most important addition is treating `bun issues/.scripts/lifecycle.ts --audit-bridge` as live before/after evidence. I confirmed it currently exits non-zero on `wire-lens-review:blueprint-lens-phases`, and the failure path runs through `assertSeriesMatchesPhysical` comparing stored `created` against `createdFor(artifact.repoPath, execRoot)` (`issues/.scripts/lifecycle.ts`). That makes Claude's M0/M6 audit-bridge gate worth carrying forward: the final synced repo should pass the audit without opportunistic state edits.

I also accept Claude's recommended fix shape as the best synthesis candidate: for directory artifacts, derive `created` from one directory-scoped `git log --diff-filter=A --format=%aI -- <leaf>/` scan and take the oldest entry. It preserves the file-path behavior I called out, removes the unstable lexicographic child-file representative, avoids a per-file scan on the phase/transition hot path, and does not invent a required scaffold filename (`issues/.scripts/lifecycle.ts`). The implementation plan should still require a fixture that fails on the current representative-path logic before accepting the fix.

Two cautions should be explicit in synthesis. First, Claude's "zero state-file hand-edits" rule is right as a default, but if the operator-approved `polish-hooks-tests` created-value patch from leaf 04 now conflicts with the corrected derivation, that residue should be surfaced before delivery as a named operator decision rather than treated as executor discretion. Second, the benchmark requirement belongs around the actual `createdFor`/series-audit path as well as the user-facing `phase`/`transition` verbs, because the repair changes the derivation primitive that those transitions depend on (`issues/.scripts/lifecycle.ts`, `package.json`).

I would not adopt one part too literally: "run the sync lane exactly twice" is correct for the contract-restoration path, but Workstream C can legitimately require a second no-`--into` sync after later payload polish, as Claude's own M5 notes. The synthesized plan should phrase the invariant as "no sync before payload origin is authoritative; run no-`--into` after each completed payload batch and `issues:pull-init-payload` only once at final delivery" rather than counting invocations globally (`~/.claude/skills/init-issues/scripts/sync-payload.ts`, `.claude/workflow/scripts/pull-init-issues-payload.ts`).

Net: synthesis should merge Claude's M0-M6 runbook, my earlier payload-first ordering, and the stricter sync wording above. That gives the executor a concrete path without reopening planning decisions or adding a new tool mode.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Codex independent implementation position written from implementation/plan.md, inherited planning/plan.md, and live lifecycle/sync/standards grounding without reading the peer implementation consultant file.
- Codex implementation rebuttal written against Claude's independent implementation position only; Claude's rebuttal addendum was not read.
