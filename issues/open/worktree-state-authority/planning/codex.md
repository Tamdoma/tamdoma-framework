# Position

The planning direction should adopt a mechanical single-ledger fix: keep managed worktrees as implementation roots, but make the primary checkout the only lifecycle control root for issue state, planning/review artifacts, approval transitions, and merge cleanup decisions. The current split is not just wording drift. The repo-owned lifecycle helpers accept whichever checkout is passed as `execRoot`, and the public CLI only wires `advance`, `--self-test`, and `--audit-bridge`; there is no standalone `transition` command despite the issue skills naming one as the state-write path (`issues/.scripts/lifecycle.ts`, `~/.codex/skills/implement-issue/SKILL.md`, `~/.codex/skills/check-issue/SKILL.md`).

The in-repo scripts must be the primary enforcement surface. The reference index explicitly splits authority between prompt-native global issue skills and the local lifecycle module, with `issues/.scripts/lifecycle.ts` owning executable parser/writer law and `issues/config.yaml` owning grounding configuration (`.claude/docs/reference-index.md`). Because the skill files live outside this repo, they should be tracked as a coordinated follow-up, while this issue lands the durable enforcement in the repo-owned script payload and framework docs (`.claude/workflow/scripts/refresh-init-issues-payload.ts`).

I recommend resolving the forks this way:

1. **Enforcement surface:** mechanical-first. Change repo scripts, docs, and propagated init payloads now; record global skill text as a required coordinated follow-up, not as an in-repo deliverable.
2. **Control-root authority mechanism:** add a lifecycle control-root resolver and route lifecycle reads/writes through it. Auto-commit and merge guards are necessary but not sufficient because stale-state reads can still influence implementation, review, or approval decisions before a merge ever happens (`issues/.scripts/lifecycle.ts`, `.claude/docs/llm-context.md`).
3. **Auto-commit behavior:** fail fast when worktree-local `issues/open/**` is dirty. Silent exclusion would hide the exact authority bug the issue is meant to expose, and the current helper's `git add .` behavior is too broad for an implementation-root-only branch (`issues/.scripts/auto-commit-if-dirty.ts`).
4. **Approval dual-write:** remove the worktree copy write. `advanceSeriesLeafForApproval` currently writes both the main root and the managed worktree copy, which directly conflicts with the requested single-ledger invariant (`issues/.scripts/lifecycle.ts`).
5. **Missing `transition` verb:** include a narrow `transition` CLI in scope. This is not a merge-workflow redesign; it is the documented state-write command used by implementation and review skills, and leaving it inert would keep lifecycle authority partly prompt-only (`~/.codex/skills/implement-issue/SKILL.md`, `~/.codex/skills/check-issue/SKILL.md`, `issues/.scripts/lifecycle.ts`).

# Recommended Direction

Implement the fix as one authority boundary rather than as isolated guards.

First, add a small control-root helper in `issues/.scripts/lifecycle.ts`. It should resolve the primary checkout from either the primary checkout or a managed worktree by using `git worktree list --porcelain`, configured `worktree_root`, and configured `branch_prefix`, reusing the existing managed-worktree parsing shape already present in the lifecycle module. Lifecycle state reads and writes should use the resolved control root; implementation file inspection remains rooted in the managed worktree. This matches the docs' current vocabulary that lifecycle phase is authoritative in `issues/open/<slug>/state.yaml` or `issues/open/<series>/state.yaml`, while making "which checkout owns that path" explicit (`.claude/docs/llm-context.md`).

Second, wire the documented `transition` command narrowly:

- `transition issue <slug> <to-phase> --message <commit-message>`
- `transition series <series> <leaf> <to-phase> --message <commit-message>`

The command should resolve the control root, perform the existing allowed-transition checks, write only the control-root state file, and leave checkpoint behavior aligned with the lifecycle contract once the implementation plan decides the exact commit mechanics. It should not introduce new lifecycle phases, broad CLI modes, or merge-side effects.

Third, harden worktree commit and merge entry points. `auto-commit-if-dirty.ts` should inspect the dirty path set and stop with the offending lifecycle paths when a managed worktree has dirty `issues/open/**`. `merge-branch.ts` should inspect branch deltas before `git merge` and reject unauthorized `issues/open/**` changes with path-specific context. These checks should live in scripts because `merge-issue` already delegates worktree dirty commits and branch merging to those script entry points (`~/.codex/skills/merge-issue/SKILL.md`, `issues/.scripts/auto-commit-if-dirty.ts`, `issues/.scripts/merge-branch.ts`).

Fourth, update docs with the precise vocabulary:

- **control root:** primary checkout, owner of lifecycle state, planning artifacts, review addenda, approval transitions, and merge cleanup decisions.
- **implementation root:** managed issue worktree, owner of implementation diffs only.
- **worktree-local issue artifacts:** copied context snapshots, never lifecycle truth and never implementation commit material.

The docs update belongs in `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md`, with `.claude/docs/reference-index.md` updated only if script purposes or helper names change. Verification must stay fixture-safe and avoid sourcing live `issues/open/**` data in `framework:verify` (`.claude/docs/framework-overview.md`).

# Risks

- The biggest implementation risk is overcorrecting merge cleanup. `merge-issue` currently says the paired issue folder exists in both checkouts and that FINALIZE handles issue-folder cleanup in both checkouts, so the merge guard must block branch-carried lifecycle artifacts without breaking primary-root cleanup after merge (`~/.codex/skills/merge-issue/SKILL.md`).
- A control-root resolver can accidentally become a fallback if it guesses when worktree metadata is ambiguous. It should fail with the candidate path, configured `worktree_root`, and branch information instead of silently choosing a root (`issues/config.yaml`, `issues/.scripts/lifecycle.ts`).
- Adding `transition` could sprawl if it tries to solve every lifecycle operation. Keep it to phase writes for standalone issues and series leaves, using the existing parser and allowed-transition model (`issues/.scripts/lifecycle.ts`).
- Fail-fast auto-commit will surface more operator friction when a worktree has stale issue dirt. That friction is acceptable because the dirty lifecycle path is a real authority violation, not a harmless implementation file.
- Global skill text will still need an out-of-repo update after the repo enforcement lands. Until that follow-up is applied, the scripts should be strong enough that stale instructions cannot commit or merge lifecycle artifacts.

# Simpler Alternative

The simpler alternative is to skip the control-root resolver and only add `auto-commit-if-dirty.ts` plus `merge-branch.ts` guards. That would reduce the code change, but it leaves read/write ambiguity intact: an agent or helper running from the worktree can still read the stale worktree `state.yaml` or write the worktree copy before the branch reaches merge. Since the observed incident included stale review/repair interpretation before merge, that alternative fixes only the commit/merge leak and not the lifecycle authority bug.

The smallest complete version is therefore:

- one control-root resolver in `lifecycle.ts`;
- one narrow `transition` CLI using that resolver;
- removal of series approval dual-write;
- fail-fast dirty lifecycle path detection in auto-commit;
- pre-merge lifecycle path rejection;
- fixture-safe self-tests and docs vocabulary updates.

# Checklist

## Planning Decisions

- [ ] Adopt "primary checkout = lifecycle control root" and "managed worktree = implementation root" as the core decision.
- [ ] Treat repo-owned scripts and docs as in-scope deliverables; treat global skill text as a coordinated out-of-repo follow-up.
- [ ] Include a narrow `transition` CLI in scope because issue skills already name it as the lifecycle write command.
- [ ] Choose fail-fast handling for dirty `issues/open/**` in managed worktrees.
- [ ] Remove worktree-copy state writes from series approval behavior.

## Implementation Surfaces To Plan

- [ ] `issues/.scripts/lifecycle.ts`: add control-root resolution, route lifecycle reads/writes through control root, wire narrow `transition`, remove approval dual-write, and update self-tests.
- [ ] `issues/.scripts/auto-commit-if-dirty.ts`: replace blanket `git add .` with dirty-path inspection and fail-fast lifecycle path rejection.
- [ ] `issues/.scripts/merge-branch.ts`: reject branch deltas under unauthorized `issues/open/**` before merge.
- [ ] `.claude/workflow/scripts/refresh-init-issues-payload.ts`: re-run after script edits so init payloads stay byte-identical and self-test-gated.
- [ ] `.claude/docs/llm-context.md`: add control-root / implementation-root / inert snapshot vocabulary.
- [ ] `.claude/docs/framework-overview.md`: document the authority boundary and keep verification fixture-safe.
- [ ] `.claude/docs/reference-index.md`: update only if changed helper purposes or new helper names require refreshed rows.

## Verification To Require

- [ ] `bun issues/.scripts/lifecycle.ts --self-test` proves a stale worktree-local `state.yaml` cannot influence lifecycle reads or writes.
- [ ] `bun issues/.scripts/lifecycle.ts --self-test` proves transition writes only the control-root state for standalone and series issues.
- [ ] Auto-commit coverage proves implementation-file dirt can commit while dirty `issues/open/**` fails with named paths.
- [ ] Merge-branch coverage proves a branch carrying lifecycle artifacts is rejected before merge.
- [ ] Existing parallel managed-worktree creation and resolution remain valid.
- [ ] `bun .claude/workflow/scripts/classify-merged-issue-roots.ts --self-test` remains green.
- [ ] `bun .claude/workflow/scripts/refresh-init-issues-payload.ts` passes after the payload refresh.
- [ ] `bun run hooks:verify` remains green after the implementation.

## Rebuttal Addendum

Claude's position is strong on the core diagnosis. I agree with its mechanical-first enforcement surface, the minimal control-root resolver, fail-fast handling for dirty worktree-local `issues/open/**`, collapse of the approval dual-write, and the warning that the merge guard must inspect branch deltas rather than reject legitimate control-root cleanup (`issues/.scripts/lifecycle.ts`, `issues/.scripts/auto-commit-if-dirty.ts`, `issues/.scripts/merge-branch.ts`, `~/.codex/skills/merge-issue/SKILL.md`).

The material disagreement is Fork 5. Keeping the `transition` CLI out of scope preserves the exact live/write ambiguity this issue is trying to remove. The current issue skills name `transition` as the durable state-write command for implementation completion and review repair, but `runCli` accepts only `--self-test`, `--audit-bridge`, and `advance`; an unrecognized `transition` command prints the inert-module message instead of writing state (`~/.codex/skills/implement-issue/SKILL.md`, `~/.codex/skills/check-issue/SKILL.md`, `issues/.scripts/lifecycle.ts`). Retargeting `writeIssuePhase` and `advance` alone improves library callers, but it does not fix the actual prompt-native command path the framework tells agents to run.

I would therefore keep `transition` in scope, but accept Claude's scope-control concern by making it only a wiring fix: no new phases, no merge effects, no broad lifecycle redesign, and no new state semantics. The command should call the existing guarded primitives through the new control-root resolver, with `transition issue <slug> <to-phase> --message <commit-message>` for standalone issues and `transition series <series> <leaf> <to-phase> --message <commit-message>` for series leaves. That is smaller than leaving the documented command broken and then asking future skill text to route around it.

Claude's simpler alternative also falls short for this issue as written. Commit and merge guards close the branch-leak path, but the incident also included stale worktree-local lifecycle interpretation before merge. The planning acceptance criteria require stale worktree-local `state.yaml` not to influence review, implementation, or merge decisions, so read/write resolution needs to be mechanical, not only conventional (`issues/open/worktree-state-authority/planning/plan.md`, `.claude/docs/llm-context.md`).

Synthesis should adopt Claude's caution on resolver placement and merge-cleanup scope, but keep Codex's narrow `transition` requirement. If synthesis chooses to defer `transition`, it should explicitly weaken the acceptance criteria and record that the documented phase-write command remains a known unresolved drift rather than pretending the authority boundary is complete.

### Rebuttal Of Rebuttal

Claude's rebuttal resolves the main disagreement: the narrow `transition` verb is now load-bearing, not an optional follow-up. I agree with Claude's revised framing that `transition issue <slug> <to-phase>` is the missing standalone command path, and that leaving it inert would keep the exact ad hoc state-edit surface this issue is meant to close (`issues/.scripts/lifecycle.ts`).

The residual `advance` vs. `transition` question should be resolved as a compatibility-and-authority decision, not as a new product fork. `transition` should become the canonical lifecycle command because it matches the issue skills' documented durable-write path and supports both standalone and series issues. The existing `advance <series> <leaf> <to-phase>` command should remain only as a compatibility alias that calls the same series transition implementation, so existing callers do not break during rollout. It should not keep a separate write path, separate validation, or separate self-test expectation.

That keeps DRY intact while avoiding a migration cliff. The implementation plan should make this explicit: one control-root-resolved series writer, two CLI spellings during compatibility, and tests proving both spellings write only the control root. If the project wants to retire `advance` later, that should be a follow-up once skill text and any external callers have moved to `transition`.

I also agree with Claude's merge-guard sharpening. The guard should inspect branch deltas against the merge base, not all `issues/open/**` filesystem changes, because legitimate primary-root cleanup happens outside the worktree branch after the merge. This keeps the issue's authority boundary tight without breaking the current merge cleanup shape (`issues/.scripts/merge-branch.ts`, `~/.codex/skills/merge-issue/SKILL.md`).

Finally, Claude is right that the dual-write collapse, `transition series`, and the self-test assertion are one coordinated edit. The implementation plan should name that atomic work item directly: update `advanceSeriesLeafForApproval`, invert the worktree-copy assertion, and route both `transition series` and legacy `advance` through the same single-ledger path (`issues/.scripts/lifecycle.ts`).

## Addendum Log

- 2026-06-03: Wrote Codex's independent planning position from `planning/plan.md`, configured grounding docs, and live repo/script context without reading the peer consultant file.
- 2026-06-03: Wrote Codex's planning rebuttal addendum after reading `planning/plan.md`, Codex's position, and Claude's independent position only; did not read or answer Claude's rebuttal addendum.
- 2026-06-03: Wrote Codex's explicit rebuttal-of-rebuttal after the operator requested a deeper debate round and after reading Claude's rebuttal addendum.
