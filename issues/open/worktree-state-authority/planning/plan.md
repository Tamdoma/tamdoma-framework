# Planning Brief

Seed: `issues/open/worktree-state-authority.md`

## User Intent Snapshot

Requested change: Keep the parallel managed-worktree model, but stop the copied `issues/open/**` artifacts inside a worktree from acting as a second lifecycle authority.

Outcome sought: One lifecycle ledger — the primary checkout — even while many implementation worktrees are live. Worktree-local copied issue artifacts are inert snapshots; framework tools never read, write, commit, or merge them as lifecycle truth.

Why this matters now: A real review-and-repair incident inspected a stale worktree-local `state.yaml` and a worktree commit ended up carrying a lifecycle file under `issues/open/<slug>/`. It was caught pre-merge and was low severity, but the split-brain surface is systemic.

Constraints and exclusions: Do not remove worktrees, serialize issue work, move implementation into primary, make the worktree authoritative, or silently sync lifecycle state into every worktree as the primary fix. Do not broaden into a merge-workflow redesign or change lifecycle-phase meaning beyond clarifying their control root.

Operator workflow to preserve (clarified 2026-06-03): issue lifecycle files are always authored in the primary checkout; a managed worktree is created only at the implement stage, holds code changes only, and merges back to primary. Worktrees exist solely so multiple issues can run in parallel without colliding on the main branch. The worktree's own copy of the issue files is never meant to be read or written — so it may be present-but-inert or absent, and no tool may require it to be present. Prefer the lowest-complexity change that enforces this boundary; do not add abstractions beyond what the authority boundary requires.

Decision trigger: Both planning consultant files carry substantive independent positions plus rebuttal addendums (and a user-requested rebuttal-of-rebuttal round); synthesis has resolved the decision forks and the brief now awaits operator approval to advance to implementation planning.

## Scope

- Define the primary checkout as the lifecycle control root for standalone and series issues, and managed worktrees as implementation roots only.
- Make lifecycle reads, writes, and approval transitions resolve to the control root rather than to whichever checkout the command happens to run from, via a small `resolveControlRoot` helper that reuses the existing managed-worktree parsing.
- Wire the documented `transition` CLI verb (standalone-issue and series-leaf phase writes) through the control-root resolver, since the issue skills already name it as the durable state-write command but the CLI does not implement it.
- Prevent dirty-worktree auto-commit from staging lifecycle-owned `issues/open/**` artifacts; fail fast with a control-root remedy when they are dirty.
- Make merge reject (or route back) a worktree branch that carries unauthorized `issues/open/**` changes outside the explicitly allowed cleanup path, scoped to branch deltas vs. the merge base.
- Collapse the existing approval dual-write to a single control-root write.
- Encode the control-root vs implementation-root boundary in the in-repo framework docs.
- Add verification-safe self-test / fixture coverage for the authority boundary.

## Non-Goals

- Removing or serializing managed worktrees, or moving implementation edits into primary.
- Making worktree-local issue state authoritative.
- Silent synchronization of lifecycle state into every worktree as the fix.
- `git add .`-style helper behavior that can commit lifecycle artifacts from the implementation root.
- A complete merge-workflow redesign or any change that blocks multiple simultaneous issue branches.
- App-specific assumptions.
- New lifecycle phases, new CLI modes beyond the narrow `transition` wiring, or new state semantics inside `transition`.
- Retiring the legacy `advance` verb in this issue; it is kept as a thin compatibility alias and its removal is a deferred follow-up once skill text and external callers migrate.

## Deliverables

Concrete deliverables, all in-repo and propagating:

- `issues/.scripts/lifecycle.ts` — add `resolveControlRoot`; route lifecycle state reads (gating) and writes through the control root; wire the narrow `transition` verb; collapse the approval dual-write; extend `--self-test`.
- `issues/.scripts/auto-commit-if-dirty.ts` — replace blanket `git add .` with lifecycle-path-aware behavior; fail fast on dirty `issues/open/**`.
- `issues/.scripts/merge-branch.ts` — pre-merge guard against `issues/open/**` deltas on the worktree branch (branch-vs-merge-base scope).
- `.claude/workflow/scripts/refresh-init-issues-payload.ts` — re-run to propagate the changed payload (byte-identity + self-test gated; no code change expected).
- `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md` — control-root vs implementation-root vocabulary; `.claude/docs/reference-index.md` rows only if helper surfaces change.
- Out-of-repo coordinated follow-up: lifecycle skill text in `~/.claude/skills/{implement,check,merge}-issue/SKILL.md` and the `~/.codex/` mirror (see Finding F1), including aligning the skills onto the now-working `transition` command.

## Inputs Reviewed

- Seed report `issues/open/worktree-state-authority.md` (full).
- Lifecycle scripts: `issues/.scripts/lifecycle.ts`, `auto-commit-if-dirty.ts`, `create-worktree.ts`, `resolve-worktree.ts`, `merge-branch.ts`.
- Propagation: `.claude/workflow/scripts/refresh-init-issues-payload.ts`.
- Merge residue classifier: `.claude/workflow/scripts/classify-merged-issue-roots.ts`.
- Live skill text: `~/.claude/skills/merge-issue/SKILL.md`, `~/.claude/skills/check-issue/SKILL.md`.
- Docs: `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `issues/config.yaml`, `.gitignore`.

## Inherited Agreements

None. This is a fresh import; no prior phase agreements exist.

## Findings

- **F1 — The enforceable, in-repo surface is the scripts + docs, not the lifecycle skill text.** The issue lifecycle skills (`consult/implement/check/merge-issue`) are not tracked in this repo; they live only in `~/.claude/skills/` and `~/.codex/skills/`. The lifecycle *scripts* are tracked at `issues/.scripts/` and are the byte-identical source that `refresh-init-issues-payload.ts` copies into both home payloads. So mechanical enforcement in the scripts (plus the in-repo docs) is what this repo can durably own and propagate; skill-text wording is a coordinated out-of-repo follow-up.
- **F2 — There is no control-root abstraction (confirms seed T1).** Every entrypoint script derives `execRoot` from `git rev-parse --show-toplevel` (`auto-commit-if-dirty.ts:17`, `merge-branch.ts:16`, `resolve-worktree.ts:9`, `create-worktree.ts:20`). Inside a worktree that resolves to the worktree, so `readConfig`/`writeIssuePhase` operate on the worktree's own copy. The same writer updates whichever checkout invoked it.
- **F3 — Auto-commit stages everything (confirms seed T2).** `auto-commit-if-dirty.ts:43` runs `git -C <worktree> add .`, which will stage a dirty worktree-local `issues/open/**` copy onto the branch; `merge-branch.ts` then merges it into main. This is the exact commit→merge leak chain.
- **F4 — Merge has no lifecycle-artifact guard (confirms seed T4, and is deeper than stated).** `merge-branch.ts` is a bare `git merge <branch> --no-edit` with no path inspection. The `merge-issue` skill's NORMALIZE bans `git add -A`/`commit -a` on main and path-scopes main writes, but it still calls `auto-commit-if-dirty.ts` on the worktree, asserts "the paired folder exists in both checkouts," and FINALIZE removes the issue folder "in both checkouts." So the current design actively *depends on* the worktree-copy issue folder existing — de-authorizing it must be reconciled with this dependency.
- **F5 — Approval already dual-writes both roots (the anti-pattern the seed forbids).** `advanceSeriesLeafForApproval` (`lifecycle.ts:533-539`) writes the control-root state and then resolves the managed worktree and writes its copy too. This is the "synchronize lifecycle state into every worktree" approach the seed's constraints reject; adopting control-root authority means collapsing this to a single write.
- **F6 — The worktree dir is gitignored in main, but `issues/open/**` is tracked on the branch.** `.gitignore:44` ignores `issues/worktrees/`, so a nested worktree is invisible as dirt in main and the SWEEP/discovery helpers already skip it. But inside the worktree, `issues/open/**` is fully tracked: `create-worktree.ts:95` runs a plain `git worktree add -b <branch> <dir> HEAD` with no per-issue copy step, so git materializes the entire tracked tree (every issue's folder) at HEAD into the new desk. That is precisely why branch commits and merges can carry it — and also why a worktree branched before an issue folder was committed simply will not contain that folder (the absence case).
- **F7 — Existing test patterns already cover the needed shapes.** `lifecycle.ts` `--self-test` builds temp git fixtures and even adds a real managed worktree (`git worktree add -b worktree-sample`) to exercise dual-root approval; `classify-merged-issue-roots.ts` is a pure-function classifier with its own `--self-test`. `framework-overview.md:519` already mandates that `framework:verify` not source live `issues/open/` data, with `--self-test` as the fixture-safe lane and `--audit-bridge` as the live lane. New coverage should follow these patterns, not invent a new harness.
- **F8 — The CLI has no standalone-issue write path at all (confirms T5, sharper than the seed).** `runCli` (`lifecycle.ts:761-781`) wires only `--self-test`, `--audit-bridge`, and `advance`, and `advance` is parsed strictly as the *series* form `advance <series> <leaf> <to-phase>` (lines 771-778). There is no `advance issue`/`transition issue` path, so a standalone issue's phase can only be moved by editing `state.yaml` directly — the exact ad hoc state-edit surface this issue exists to close. (This brief's own advance to `P-synth` had to be a direct edit for this reason.) That makes wiring `transition` load-bearing, not optional.
- **F9 — The worktree issue folder is optional, not guaranteed (absence is a normal state).** Because the worktree is built with `git worktree add … HEAD` (F6), a worktree branched before an issue folder was committed will not contain it, and standalone issues routinely have no worktree at all. Under the operator workflow (issue files authored only in primary), the worktree copy is never meant to be used, so present-but-inert and absent are equally valid. The fix must therefore *tolerate* an absent worktree issue folder — never assert its presence — which also removes the current `merge-issue` "paired folder exists in both checkouts" assumption (F4) rather than re-encoding it.

## Judge Synthesis

The two consultants converged. Both reached the same single-ledger direction independently; the one genuine disagreement (Fork 5) was conceded in the first rebuttal round, and the user-requested rebuttal-of-rebuttal round confirmed full strategic convergence, leaving one bounded mechanics question that is itself evidence-resolvable. Each fork is resolved below.

### Fork 1 — Where should enforcement live: in the scripts, or in the skill prose?

What this choice means: the rule "the worktree copy is not lifecycle truth" can be enforced by code (the tracked `issues/.scripts/*.ts`, which propagate into both home payloads) or by instructions in the issue skills (which live outside this repo).

Both sides: mechanical-first. The seed's own goal is that agents "do not need to infer the invariant ad hoc"; prose in a worktree-resident, out-of-repo skill is exactly the kind of thing inferred ad hoc, while a script that refuses to commit `issues/open/**` from a worktree is not. The repo can only durably own and propagate the scripts and docs (F1).

**Merged decision:** Mechanical-first. Enforcement lands in `issues/.scripts/*.ts` and `.claude/docs/*`. Skill-text wording is a tracked out-of-repo follow-up, not an in-repo deliverable. Tradeoff accepted: until the follow-up lands, the skills may still describe drift-reconciliation (T3) — so the scripts must be strong enough that stale instructions cannot commit or merge lifecycle artifacts.

### Fork 2 — Do we need a real control-root resolver, or is "uncommittable copy + convention" enough?

What this choice means: the authority bug has two halves — a *write/commit/merge* leak (the copy reaches main) and a *read* leak (a stale copy steers a gating decision). Commit/merge guards close the first half. The second half needs the tool to know which checkout owns the ledger when it reads phase state.

Both sides: add a small `resolveControlRoot` that reuses the existing `git worktree list --porcelain` parsing (`lifecycle.ts:501-527`); the main working tree is the control root. Claude initially offered a no-resolver "uncommittable copy + convention" alternative, then downgraded it to a fallback: the observed incident included a *stale review/repair interpretation before merge*, i.e. a read steering a decision, which convention alone does not stop. Codex made the same point from the acceptance criteria.

**Merged decision:** Add the resolver; it is load-bearing. Lifecycle phase reads (gating) and writes resolve through the control root; config reads and implementation-file inspection stay local to the worktree. Tradeoff accepted: one new helper, scoped tightly to the lifecycle state path so it cannot metastasize into rewriting every `execRoot` call site.

### Fork 3 — When the worktree's `issues/open/**` copy is dirty, should auto-commit fail loudly or quietly skip it?

What this choice means: `auto-commit-if-dirty.ts` currently stages everything with `git add .`. If lifecycle artifacts are dirty in the worktree, we can either stop with an error or silently leave those paths out of the commit.

Both sides: fail fast. Silent exclusion hides the exact authority bug the issue is meant to expose and conflicts with the framework's no-silent-fallback posture. In the healthy end state the worktree copy is never written, so it is clean and the guard never trips; it fires only in the bug condition, which is precisely when a loud stop with a control-root remedy is wanted.

**Merged decision:** Fail fast on dirty `issues/open/**` in the worktree, naming the offending paths and the control-root remedy; preserve the existing clean/auto-committed reporting and exit-code contract. Tradeoff accepted: more operator friction when a worktree has stale lifecycle dirt — acceptable, because that dirt is a real authority violation, not a harmless implementation file.

### Fork 4 — Should approval keep writing both checkouts, or only the control root?

What this choice means: `advanceSeriesLeafForApproval` (`lifecycle.ts:533-539`) writes the control root and then writes the managed-worktree copy too — the "synchronize into every worktree" pattern the seed forbids, already shipped.

Both sides: collapse it to a single control-root write. Once writes resolve to the control root, the worktree write is redundant and contradicts the one-ledger invariant; removing it is a net-complexity reduction.

**Merged decision:** Collapse the dual-write to a single control-root write. This is one atomic edit with two coupled parts: the function change *and* inverting the `--self-test` assertion that currently requires the worktree copy be written (`lifecycle.ts:744-745`) to require it is *not* written. They must land together or the self-test breaks.

### Fork 5 — Build the documented `transition` verb, or leave it out of scope?

What this choice means: the issue skills tell agents to run a `transition` CLI command to write lifecycle state, but `runCli` does not implement it — an unrecognized `transition` hits the inert-module message and writes nothing (`lifecycle.ts:761-781`). And `advance` is series-only, so there is no standalone-issue write path at all (F8).

Both sides (after the rebuttal rounds): include the narrow `transition` verb. Claude's independent position had kept it out as "separate drift," then conceded: routing writes through the control root while leaving the documented command inert gives the resolver no CLI choke point for standalone issues — internally inconsistent with the authority goal. Codex held it in scope throughout as a wiring-only fix. The rebuttal-of-rebuttal sharpened it past a fork: the acceptance criteria require the documented state-write path to actually work, and today no CLI path advances a standalone issue's phase — so deferring `transition issue` leaves an acceptance criterion unmet by construction.

**Merged decision:** Wire `transition` narrowly — `transition issue <slug> <to-phase> --message <msg>` and `transition series <series> <leaf> <to-phase> --message <msg>` — resolving the control root, reusing the existing allowed-transition checks and parser, writing only the control-root state, with no new phases and no merge side effects.

### Residual (resolved on evidence, not a user fork) — `advance` vs `transition` overlap.

`transition series` and the existing `advance` would both write series phase, so shipping both as independent writers violates DRY. Both consultants converged in the rebuttal-of-rebuttal: make `transition` the canonical control-root-resolved phase-write verb; keep `advance <series> <leaf> <to-phase>` as a thin compatibility alias that routes to the *same* single-ledger series writer — no separate write path, no separate validation, no separate self-test expectation. Note the asymmetry confirmed by grounding (F8): `transition issue` is genuinely new functionality (load-bearing), while `transition series` overlaps `advance` (the alias half). Removing `advance` is a deferred follow-up once skill text and any external callers move to `transition`.

## Decision

Adopt the mechanical single-ledger fix, landing entirely in the in-repo, propagating scripts and docs, with skill-text wording flagged as a coordinated out-of-repo follow-up:

1. **Control root = primary checkout; implementation root = managed worktree.** Add `resolveControlRoot(anyCheckoutPath)` in `lifecycle.ts`, reusing the porcelain worktree-list parsing; the main working tree is the control root. Route lifecycle state reads (gating) and writes through it; keep config reads and implementation-file inspection local to the worktree.
2. **Wire `transition` narrowly** through the resolver for standalone issues and series leaves; make `transition` canonical and reduce `advance` to a thin compatibility alias over the same single-ledger series writer.
3. **Fail fast** in `auto-commit-if-dirty.ts` when worktree `issues/open/**` is dirty; replace blanket `git add .` with a lifecycle-path-aware stage set.
4. **Guard the merge** in `merge-branch.ts` against `issues/open/**` branch deltas vs. the merge base, naming the offending path, without rejecting the control-root post-merge cleanup.
5. **Collapse the approval dual-write** to a single control-root write, inverting the coupled `--self-test` assertion in the same edit.
6. **Document** the control-root vs implementation-root boundary in the in-repo docs and **propagate** via `refresh-init-issues-payload.ts`.

Complexity bound (operator-directed): land the smallest change that enforces the boundary and matches the workflow above. `resolveControlRoot` stays one small helper reusing the existing porcelain parser, scoped to the lifecycle-state read/write path only — not a broad `execRoot` rewrite. `transition` stays wiring-only over existing primitives. Every surface must *tolerate an absent worktree issue folder* (F9) and must not add presence guards. If implementation planning finds the resolver's read-routing is fully covered by the workflow plus the auto-commit/merge guards in practice, it may flag the resolver's read path as trimmable — but the write path and absence-tolerance remain required.

Residual risks carried into implementation: (a) the merge guard must whitelist the legitimate control-root cleanup path (branch-vs-merge-base scoping is the mechanism); (b) in-flight worktrees with already-dirty copies (e.g. `grounding-verification-gap`) will trip fail-fast and need a one-time control-root reconciliation — do not weaken the guard for legacy dirt; (c) the skill follow-up must be filed, not assumed, or skills will keep naming behaviors the scripts no longer perform.

## Dependencies

- The `transition` wiring depends on `resolveControlRoot` existing first (it resolves the control root before writing).
- Fork 4's dual-write collapse, the `transition series`/`advance`-alias consolidation, and the `--self-test` assertion inversion all land on the same function and fixture — treat as one atomic edit.
- The merge guard's allowed-cleanup carve-out depends on reconciling with `merge-issue` FINALIZE (removes the issue folder "in both checkouts").
- Propagation depends on the post-edit `--self-test` passing before `refresh-init-issues-payload.ts` copies the payload.

## Detailed Checklist

This checklist is the execution contract. Items are grouped by workstream.

### W1 — Control-root resolution + `transition` wiring (Fork 2 / Fork 5 / residual)

- [ ] Add `resolveControlRoot(anyCheckoutPath)` to `issues/.scripts/lifecycle.ts`, reusing the `git worktree list --porcelain` parsing already in `listManagedWorktrees` (`lifecycle.ts:501-527`); the main working tree is the control root. On ambiguous worktree metadata, fail with the candidate path, configured `worktree_root`, and branch info — never silently guess a root.
- [ ] Route lifecycle state reads used for phase gating to the control root.
- [ ] Route lifecycle state writes (`writeIssuePhase` and the series approval path) to the control root.
- [ ] Keep config reads and implementation-file inspection pointed at the implementation root (the worktree).
- [ ] Wire `transition issue <slug> <to-phase> --message <msg>` in `runCli`, resolving the control root and calling `writeIssuePhase` through the existing allowed-transition checks; control-root write only; no new phases; no merge side effects.
- [ ] Wire `transition series <series> <leaf> <to-phase> --message <msg>` through the same single-ledger series writer used by the collapsed approval path.
- [ ] Make `transition` canonical; reduce `advance <series> <leaf> <to-phase>` to a thin alias routing to the same series writer (no separate write path, validation, or self-test expectation). Do not remove `advance` in this issue.

### W2 — Auto-commit hardening (Fork 3)

- [ ] Replace `git add .` in `auto-commit-if-dirty.ts:43` with a lifecycle-path-aware stage set.
- [ ] Fail fast when `issues/open/**` is dirty in the worktree, naming the offending paths and the control-root remedy.
- [ ] Preserve the existing clean/auto-committed reporting and exit-code contract.
- [ ] Verify the `merge-issue` NORMALIZE caller routes the new fail-fast outcome to control-root handling rather than swallowing it.

### W3 — Merge guard (Fork 4-adjacent)

- [ ] Add a pre-merge check in `merge-branch.ts` that the worktree branch introduces no `issues/open/**` deltas vs. the merge base.
- [ ] On violation, reject/route back with the offending path named, in the style of the existing `SHARED-REGISTRY`/`SHARED-LOGIC` stop pattern.
- [ ] Reconcile with `merge-issue` FINALIZE (removes the issue folder "in both checkouts", F4): the branch-vs-merge-base scope must leave the control-root post-merge cleanup untouched.
- [ ] Tolerate an absent worktree issue folder (F9): the guard and any merge-time bookkeeping must treat a missing worktree copy as valid, not assert it exists. Removing the "paired folder exists in both checkouts" assumption is part of this workstream (in-repo where the scripts own it; skill wording via the W6 follow-up).

### W4 — Approval dual-write collapse (Fork 4) — atomic with W1's series writer

- [ ] Collapse `advanceSeriesLeafForApproval` (`lifecycle.ts:533-539`) to a single control-root write; remove the worktree write.
- [ ] Invert the `--self-test` assertion at `lifecycle.ts:744-745` from "expected worktree root written" to "expected worktree root NOT written" in the same edit.
- [ ] Ensure `advance` (alias) and `transition series` both route through this single collapsed writer.

### W5 — Verification (must accompany every chosen workstream)

- [ ] Extend `lifecycle.ts` `--self-test` to prove: a stale worktree-local `state.yaml` does not affect phase gating; a `transition issue` writes only the control root; a `transition series` (and the `advance` alias) writes only the control root; parallel worktrees for distinct slugs remain valid implementation roots.
- [ ] Add auto-commit coverage proving implementation-file dirt can commit while dirty `issues/open/**` fails fast with named paths.
- [ ] Add merge-guard coverage (via `merge-branch.ts` self-test and/or `.claude/workflow/fixtures/tamdoma-merge-issue/` + `.claude/workflow/scripts/check-merge-recipe-coverage.ts`) proving a branch carrying copied lifecycle state is blocked before merge while legitimate control-root cleanup is not.
- [ ] Keep the fixture-only / live-lane split intact per `framework-overview.md:519` (no live `issues/open/` sourced into `framework:verify`).

### W6 — Documentation & propagation

- [ ] Add the control-root / implementation-root / inert-snapshot vocabulary to `.claude/docs/llm-context.md` (Issue Lifecycle Vocabulary) and `.claude/docs/framework-overview.md`.
- [ ] Update `.claude/docs/reference-index.md` rows only if a helper surface is added/renamed (the merge-time `audit-reference-index-drift.ts` gate will catch drift).
- [ ] Re-run `bun .claude/workflow/scripts/refresh-init-issues-payload.ts` so both home payloads receive the byte-identical updated scripts; confirm the post-copy `--self-test` passes.
- [ ] File the out-of-repo skill-text follow-up (Fork 1 / F1) covering `implement/check/merge-issue` wording, the drift-reconciliation language (T3), and aligning the skills onto the now-working `transition` command.

### Preservation constraints

- [ ] Parallel managed worktrees for distinct slugs keep working as implementation roots.
- [ ] Implementation edits still commit on the worktree branch; only lifecycle-owned `issues/open/**` is restricted.
- [ ] An absent worktree issue folder is a valid state (F9); no surface asserts the worktree copy exists.
- [ ] The path-disjoint foreign-tolerance behavior in `merge-issue` NORMALIZE is not regressed.
- [ ] `bun issues/.scripts/lifecycle.ts --self-test`, `bun .claude/workflow/scripts/classify-merged-issue-roots.ts --self-test`, and `bun run hooks:verify` stay green.

## Acceptance Criteria

- The framework docs (and, via the follow-up, the issue skills) define the control-root vs implementation-root boundary in consistent terms.
- Running an implementation from a managed worktree still edits and commits implementation files on the worktree branch.
- Issue phase reads and writes resolve to the primary checkout's `issues/open/<slug>/state.yaml` (or series state) even when a managed worktree exists.
- The documented `transition` command actually writes lifecycle state for standalone issues and series leaves through the control root (no longer inert), and `advance` continues to work as an alias over the same single-ledger writer.
- Review addenda and implementation-plan bookkeeping are written to the primary issue folder, not the worktree copy.
- Worktree-local copied issue artifacts are explicitly described as inert snapshots.
- `auto-commit-if-dirty.ts` no longer stages all dirty files with `git add .` when lifecycle-owned issue artifacts are dirty in the worktree; it fails fast instead.
- Merge preparation rejects or routes back any worktree branch carrying unauthorized `issues/open/**` changes vs. the merge base, without breaking control-root cleanup.
- A fixture/self-test demonstrates a stale worktree-local `state.yaml` cannot influence review, implementation, or merge decisions.
- A fixture/self-test demonstrates a branch with implementation changes plus copied lifecycle-state changes is blocked or cleaned before merge.
- A fixture/self-test demonstrates `transition` (and the `advance` alias) writes only the control root.
- Support for multiple parallel issue worktrees remains intact.

## Done Means

The authority boundary is enforced mechanically in the in-repo propagating scripts, with the documented `transition` command wired through a control-root resolver, proven by verification-safe self-tests, documented in the framework docs, and propagated to both home payloads — with the worktree copy provably inert (never gating, never committed, never merged) while parallel worktrees and worktree implementation commits keep working.

## Framework Anchors

### Skills

- `~/.claude/skills/merge-issue/SKILL.md` — NORMALIZE runs from primary, calls `auto-commit-if-dirty.ts`, asserts the paired folder exists in both checkouts, and FINALIZE removes the issue folder in both checkouts.
- `~/.claude/skills/check-issue/SKILL.md` — review-state handling, main/worktree drift reconciliation language, `transition`-verb references, and review-addendum persistence rules.

### Documentation

- `.claude/docs/reference-index.md` — configured grounding index (identified; not deeply re-read this synthesis turn).
- `.claude/docs/llm-context.md` — Issue Lifecycle Vocabulary: lifecycle phase is authoritative in `issues/open/<slug>/state.yaml`.
- `.claude/docs/framework-overview.md` — durable lifecycle law vs mutable live issue data; verification must not source live `issues/open/`; `--self-test` fixture-safe, `--audit-bridge` live (line 519).

### Workflow

- `.claude/workflow/scripts/refresh-init-issues-payload.ts` — byte-identical propagation of the lifecycle scripts into both home payloads; self-test gated.
- `.claude/workflow/scripts/classify-merged-issue-roots.ts` — SWEEP residue classifier; pure-function verdicts + `--self-test`; reuses worktree-list parsing.
- `.claude/workflow/scripts/audit-reference-index-drift.ts` — pre-merge reference-index drift gate (identified via seed and search; not deeply re-read this turn).

### Principles

- None consulted.

### Root Artifacts

- `issues/config.yaml` — grounding active; `index` + `docs` configured (re-read this turn to confirm activation).
- `issues/.scripts/lifecycle.ts` — `execRoot` from `git rev-parse --show-toplevel`; `writeIssuePhase`/`createIssueState`/series writers; `listManagedWorktrees`/`resolveManagedWorktree`; `advanceSeriesLeafForApproval` dual-write (533-539); `runCli` verb set with series-only `advance`, no `transition` (761-781); `--self-test` worktree fixture asserting both roots (744-745) — all re-confirmed this synthesis turn.
- `issues/.scripts/auto-commit-if-dirty.ts` — stages dirty worktree with `git add .`.
- `issues/.scripts/create-worktree.ts` — creates the managed worktree branch from `HEAD`.
- `issues/.scripts/resolve-worktree.ts` — resolves a managed worktree by name.
- `issues/.scripts/merge-branch.ts` — bare `git merge <branch> --no-edit`, no lifecycle-path guard.
- `.gitignore` — `issues/worktrees/` ignored in main.

## Doc/Code Tensions

- **T1 — Worktree implementation root vs lifecycle control root (diverged; resolved by this plan).** Skill text says implementation edits belong in the worktree and primary handles state synchronization, but the helper layer exposes no control-root abstraction: `execRoot` is `git rev-parse --show-toplevel`, so the same writer mutates the worktree copy when invoked from the worktree (`lifecycle.ts:226-233`, `writeIssuePhase`). Resolved by W1's `resolveControlRoot`.
- **T2 — Auto-commit vs lifecycle authority (diverged; resolved by this plan).** Merge relies on auto-committing dirty worktree changes, but `auto-commit-if-dirty.ts:43` stages everything with `git add .`, which can carry copied `issues/open/**` onto the branch. Resolved by W2's fail-fast.
- **T3 — Drift-reconciliation language vs inert worktree artifacts (diverged; out-of-repo follow-up).** `check-issue` instructs reconciling issue-folder drift between main and the active worktree copy, which treats the worktree copy as live reconcilable state — conflicting with the desired "inert snapshot" invariant. The in-repo scripts enforce the invariant; the skill wording is the W6 follow-up.
- **T4 — Merge acknowledgement vs missing prohibition, and an active dependency (diverged; resolved with carve-out).** `merge-issue` acknowledges the worktree-copy issue folder and even depends on it existing "in both checkouts," but provides no hard rule blocking unauthorized `issues/open/**` deltas before merge. Resolved by W3's branch-vs-merge-base guard, scoped to leave control-root cleanup intact.
- **T5 — Documented `transition` verb vs inert CLI (diverged; adopted into scope).** `consult-issue` and `check-issue` instruct calling a `transition` verb, but `runCli` (`lifecycle.ts:761-781`) implements only `--self-test`, `--audit-bridge`, and a series-only `advance`; an unrecognized `transition` hits the inert default branch, and `writeIssuePhase` is unreachable from the CLI. Re-confirmed against the live file this turn. Resolved by W1's narrow `transition` wiring (Fork 5 decided in scope).
- **T6 — Approval dual-write vs single-ledger intent (diverged; resolved by this plan).** `advanceSeriesLeafForApproval` (`lifecycle.ts:533-539`) writes both the control root and the managed-worktree copy — the "synchronize into every worktree" pattern the seed rejects. Resolved by W4's collapse to a single control-root write.

## Addendum Log

- 2026-06-03: Imported from portable seed `issues/open/worktree-state-authority.md`. Translated into the canonical planning brief; re-resolved seed anchors against live surfaces; recorded findings F1-F7, decision forks 1-5, and tensions T1-T6 (T5/T6 newly surfaced during the import grounding pass). State seeded at `P-draft`.
- 2026-06-03: Planning rebuttal round complete (both consultants), plus a user-requested rebuttal-of-rebuttal round. Convergence reached on all five forks; state advanced to `P-synth`.
- 2026-06-03: Planning synthesis. Re-confirmed the load-bearing `lifecycle.ts` contracts directly (runCli verb set 761-781, series-only `advance`, dual-write 533-539, self-test assertion 744-745, worktree-list parser 501-527). Resolved all five forks (mechanical-first; control-root resolver load-bearing; fail-fast auto-commit; collapse dual-write; narrow `transition` in scope) and the residual `advance`/`transition` overlap (make `transition` canonical, keep `advance` as a thin alias over the same single-ledger writer, defer removal). Added Finding F8 (no CLI standalone-issue write path). No user-choice fork remains; brief awaits operator approval to advance to implementation planning.
- 2026-06-03: Operator workflow clarification + absence handling folded in. Confirmed `create-worktree.ts:95` materializes the whole tracked tree via `git worktree add … HEAD` (no per-issue copy), corrected F6, and added F9 (the worktree issue folder is optional; absence is normal). Recorded the operator workflow (issue files authored only in primary; worktree is implement-only, code-only, parallel, merges back) as a constraint, added a "tolerate absence, never require presence" rule across W3 and Preservation, and set an explicit minimal-complexity bound (resolver = one small helper scoped to the lifecycle-state path; resolver read path flagged trimmable at implementation planning if the workflow plus guards cover it). State stays `P-synth`.
