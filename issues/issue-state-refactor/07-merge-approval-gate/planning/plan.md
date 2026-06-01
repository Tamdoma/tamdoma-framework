# Planning Brief - merge-approval-gate

> Phase: planning. Canonical decision brief for series leaf `07-merge-approval-gate` of `issue-state-refactor`.
> Leaf seed: `issues/issue-state-refactor/07-merge-approval-gate/07s-merge-approval-gate.md`
> Origin seed: `issues/merge-approval-gate.md` (standalone seed report, adopted as leaf 07)
> Series parent seed: `issues/refactor-issues.md`
> Inherited barrier: `06-init-issues-skill` must settle and merge to `main` before this leaf's implementation begins. Leaf 06 bundles `issues/.scripts/lifecycle.ts` into the `init-issues` payload and edits `check-issue`; leaf 07 edits both of those same surfaces, so it must build on the settled leaf-06 result and re-bundle through leaf 06's maintainer refresh. Per master `state.yaml`, leaf 06 is currently `C-fix` (not merged), so the barrier is NOT yet satisfied — planning may proceed; implementation waits.
> Status: `I-draft`. Planning synthesis is complete (all five gates resolved with no operator choice outstanding), and the operator approved implementation planning to begin, so the leaf advanced `P-synth → I-draft` through the module writer. Implementation drafting is next — both implementation consultant files are still pending scaffolds. Implementation **execution** stays blocked behind leaf 06 (`C-fix`, not merged); implementation **planning** may proceed and will carry the blocked-execution status into `implementation/plan.md`.

## User Intent Snapshot

- **Requested change:** Gate the check phase's advance into the terminal merge phase (`→ D-merge`) on explicit operator approval, instead of letting a single clean `check-issue` review advance the issue to `D-merge` on its own.
- **Outcome sought:** The check phase (`C-ready`/`C-fix`) stays open for as many review/fix rounds as needed, from either consultant. A clean review records its verdict in the active `## Review Addendum` and reports the issue as merge-ready-pending-approval, but holds in the check phase. Only an explicit operator merge approval advances the issue to `D-merge`, after which `merge-issue` performs the actual merge.
- **Why this matters now:** A live regression — leaf `init-issues-skill` of this very series was advanced to `D-merge` by a single Codex `check-issue` run with no operator approval and no second-consultant review, and `D-merge` is terminal (`allowedTransitions['D-merge'] === []`), so there was no sanctioned way to reopen it. The live `issues/issue-state-refactor/state.yaml` now shows `init-issues-skill` at `C-fix` — consistent with the rogue advance having been manually walked back outside the sanctioned transition law, which is itself the corroborating evidence for "the terminal state offered no sanctioned path back."
- **Constraints and exclusions:** No new lifecycle state (a `C-synth` / dedicated approval phase was considered and rejected as overcomplication). `check-issue` does not auto-run `merge-issue`; merge stays a separate operator-invoked step. No change to the approval semantics of any transition other than making the `→ D-merge` advance operator-approved. Consumer-app remediation is out of scope; this is a framework lifecycle/skill fix only. Prefer the lowest net complexity change that satisfies the issue.
- **Decision trigger:** All five planning gates are resolved in `## Judge Synthesis` and locked in `## Decision`: (G1) add `C-fix → D-merge` as reconciliation, never shipped before the skill edit; (G2) `check-issue` owns the operator-approved `→ D-merge` write, `merge-issue` stays a `D-merge`-only finalizer; (G3) operator-judged review sufficiency with reviewer identity visible in the active `## Review Addendum`, no machine-counted dual-review gate; (G4) a clean review records "merge-ready, awaiting operator approval" and holds, rewriting only the four advance sites and the touched terminal bullets to current state-writer wording; (G5) the `lifecycle.ts` edit fans out to both `init-issues` payloads via leaf 06 and is sequenced after leaf 06, with a narrowly law-coherent skill-only fallback. No operator choice remains; the only gate left is operator approval to begin implementation planning.

## Observed Symptom

Running `check-issue` in one agent (Codex) against an implemented issue produced a clean contract review and immediately advanced the issue from the check phase to `D-merge` on that single review. The operator was never asked to approve the merge, the second consultant (Claude) had no opportunity to review, and because `D-merge` has no outgoing transitions there is no sanctioned path to reopen the issue for a further review. The advance is mechanical: `check-issue/SKILL.md` line 65 (`## Issue Root State`) says "If review is clean enough for merge, advance the issue state from `C-ready` or `C-fix` to `D-merge`," and line 125 (`## Review Standard`) repeats it as a review-result step — both treat the reviewer's own clean verdict as merge authorization.

## Expected Behavior

The check phase should behave like the planning and implementation phases, which hold at a synthesis state (`P-synth`, `I-synth`) and only advance on explicit operator approval. Concretely: the issue stays in the check phase (`C-ready`/`C-fix`) across any number of review and fix rounds from either consultant; a clean review records its verdict but must not advance the lifecycle on its own; advancing to `D-merge` requires an explicit operator merge approval; after approval the issue is at `D-merge` and the operator invokes `merge-issue` to perform the actual merge.

## Violated Framework Intent

The dual-consult lifecycle gates every consequential, hard-to-reverse phase advance on explicit operator approval. In `consult-issue`'s `## Issue Root State` and attach-flow rules, `P-synth → I-draft` advances only "when planning synthesis exists … and the user has approved implementation planning to begin," and `I-synth → I-ready` advances only when "implementation synthesis exists … and the issue is explicitly execution-ready"; a synthesized `plan.md` "may remain in `P-synth` or `I-synth` until the approval gate is met." `state.yaml` carries the next durable step, not whether prose exists on disk. The advance into the terminal merge phase is the most consequential hand-off of all, yet `check-issue` performs it mechanically on a single clean review, bypassing the approval gate the rest of the lifecycle enforces.

## Broken Systemic Contract

A phase advance that hands off to an irreversible next phase must be operator-approved. The check → merge boundary violates this in two ways:

1. `check-issue` treats its own clean verdict as authorization to advance to `D-merge`, with no operator approval gate — unlike `*-synth → next`, which holds for approval.
2. There is no requirement that both consultants have reviewed before merge, so an issue can reach the terminal state single-checked.

There is also a latent contradiction: `check-issue/SKILL.md` (lines 65, 73-74, 125) describes a terminal `C-fix → D-merge` transition, but `lifecycle.ts` `allowedTransitions['C-fix']` is `['C-ready']` only (line 72), so the documented behavior is rejected by the executable law. A `check-issue` run that today tried to advance `C-fix → D-merge` via the module writer would throw `Illegal series transition`; the only `→ D-merge` advance the law currently permits is `C-ready → D-merge` (line 71).

## Why This Is Framework-Owned

The defect lives entirely in framework-owned surfaces: the executable transition law in `issues/.scripts/lifecycle.ts` (`allowedTransitions`) and the `check-issue` skill behavior in both global skill trees (`~/.claude/skills/check-issue/`, `~/.codex/skills/check-issue/`). It can be fixed without any consumer-app internals. Per the documented lifecycle-authority split (`.claude/docs/reference-index.md`), `lifecycle.ts` owns the executable parser/writer law while the global issue skills own the prompt-native phase semantics — both framework surfaces.

## Scope Of The Leaf

- **`issues/.scripts/lifecycle.ts`** — `allowedTransitions['C-fix']` and the `--self-test` lane. Make the operator-approved merge grantable from the fix phase and resolve the latent skill/law contradiction. `C-ready → D-merge` stays legal, unchanged.
- **`check-issue` skill, both trees** — remove the mechanical clean-review → `D-merge` advance (lines 65, 125; frontmatter line 3; the terminal-transition handling lines 73-74). A clean review records its verdict in the active `## Review Addendum` and holds in the check phase; only an explicit operator approval performs the `C-ready/C-fix → D-merge` write via the module writer in both the main checkout and the active worktree copy.
- **Out of scope:** no new lifecycle state; no change to other transitions' approval semantics; no auto-invocation of `merge-issue` from `check-issue`; no rewrite of `check-issue`'s pre-existing legacy "rename / prefix" prose beyond what the advance change touches (flag, do not absorb).

## Non-Goals

- No new lifecycle state and no dedicated approval phase (`C-synth` rejected as overcomplication). The check phase keeps exactly two states, `C-ready` and `C-fix`.
- No change to the eight phases, their order, or any transition's approval semantics other than the `→ D-merge` advance.
- No auto-merge: `check-issue` never invokes `merge-issue`; merge stays a separate operator step that starts from `D-merge`.
- No consumer-app remediation; no rewrite of the leaf-`init-issues-skill` corrupted state (its reconciliation is the operator's separate concern, surfaced here only as corroborating evidence).
- No broad cleanup of `check-issue`'s legacy prefix/rename prose; this leaf touches only the advance behavior. Pre-existing legacy text is flagged in `## Doc/Code Tensions`, not absorbed.

## Deliverables

1. `issues/.scripts/lifecycle.ts`: `allowedTransitions['C-fix']` extended to `['C-ready', 'D-merge']`; `--self-test` extended to assert `isAllowedTransition('C-fix', 'D-merge')` is true, `isAllowedTransition('C-ready', 'D-merge')` stays true, and an illegal `→ D-merge` transition still throws a specific error.
2. `check-issue` (both trees): the mechanical clean-review → `D-merge` advance removed; clean-review records verdict + reports merge-ready-pending-approval + holds; the operator-approved `C-ready/C-fix → D-merge` write defined as a distinct, explicitly-approved action through the module writer in both checkout and worktree.
3. `check-issue` frontmatter `description` (line 3) reworded so it no longer promises "advance to `D-merge` when merge-ready" unconditionally.
4. Behavior-equivalent edits across both trees with a closing parity diff.
5. The leaf-06 distribution path honored: the `lifecycle.ts` change re-bundled into the `init-issues` payload (both trees) through leaf 06's maintainer refresh once leaf 06 has settled, so the bundled payload, both trees, and the repo origin stay byte-identical.
6. A verification battery: `bun issues/.scripts/lifecycle.ts --self-test`; a scan that no mechanical clean-review → `D-merge` language survives in either `check-issue` tree; a both-trees parity diff; and a walkthrough proving a clean review holds in `C-ready`/`C-fix` and only an explicit approval reaches `D-merge`.

## Inputs Reviewed

- Origin seed `issues/merge-approval-gate.md` — the standalone seed report this leaf adopts (user intent, observed symptom, expected behavior, violated intent, broken contract, recommended direction, acceptance, constraints, the doc/code tension).
- `issues/.scripts/lifecycle.ts` — `ISSUE_PHASES`, `allowedTransitions` (`'C-ready': ['C-fix', 'D-merge']`, `'C-fix': ['C-ready']`, `'D-merge': []`), `isAllowedTransition`, `writeIssuePhase` / `transitionSeriesLeaf` (the module writers that throw `Illegal … transition` on a disallowed target), and the `--self-test` lane (lines 506-509 cover `P-draft→P-synth`, `C-ready→C-fix`, `C-fix→C-ready`, and a rejected skipped transition; no D-merge assertion today).
- `~/.claude/skills/check-issue/SKILL.md` and `~/.codex/skills/check-issue/SKILL.md` — byte-equivalent; the defect lives at frontmatter line 3, `## Issue Root State` line 65, the terminal-transition handling lines 73-74, `## Review Standard` line 125, and the `## Review Addendum` state enum line 148.
- `consult-issue` `## Issue Root State` + `## Attach Flow` lifecycle rules — the approval-gate precedent (`P-synth → I-draft`, `I-synth → I-ready` only on explicit operator approval) this fix mirrors one phase later.
- `merge-issue` skill description — the operator-invoked merge step that should follow approval and start from `D-merge`.
- `.claude/docs/reference-index.md` — the lifecycle-authority split (global issue skills own prompt-native phase semantics; `issues/.scripts/lifecycle.ts` owns the executable transition law) that scopes where this fix lands.
- Live `issues/issue-state-refactor/state.yaml` (leaf `init-issues-skill` at `C-fix`) and `SERIES.md` — the series this leaf joins, and the corroborating live evidence of the walked-back rogue advance.

## Inherited Decision Context (series + lifecycle law)

- **State lives in `state.yaml`; paths are slug-/marker-only and invariant** (leaves 01-04). This leaf adds no lifecycle state and no name-as-state surface; the visible issue path stays stable through any transition.
- **`lifecycle.ts` owns the executable transition law; the global issue skills own prompt-native semantics** (`reference-index.md`). The law and the skill must agree on `C-fix → D-merge` — today they do not. This leaf changes both surfaces in one coherent pass.
- **Approval gates are prompt-native, not encoded in the transition table** (leaves 01-06; `consult-issue`). `allowedTransitions` says which moves are *legal*; the skills decide *when* a legal move is taken. So `C-ready → D-merge` being legal today does not mean it should fire automatically — the gate that holds it is skill prose, exactly as `P-synth → I-draft` is legal yet held for approval.
- **`lifecycle.ts` is bundled as an `init-issues` payload in both trees** (leaf 06 design note). A `lifecycle.ts` edit fans out to: the repo origin `issues/.scripts/lifecycle.ts`, and both trees' `init-issues/payload/issues/.scripts/lifecycle.ts` via leaf 06's determinism-by-copy maintainer refresh. This is the explicit reason leaf 07 is sequenced after leaf 06.
- **Both-trees parity is atomic per surface** (leaves 02-06). Every `check-issue` edit lands in `~/.claude` and `~/.codex` in one pass per surface with a closing parity diff.

## Findings (host-codebase grounding)

- **F1 — `C-ready → D-merge` is already legal; only `C-fix → D-merge` is rejected.** `allowedTransitions['C-ready'] = ['C-fix', 'D-merge']` (line 71) but `allowedTransitions['C-fix'] = ['C-ready']` (line 72). So the law already permits a clean-from-`C-ready` merge advance, and the *only* law gap is `C-fix → D-merge`. The behavioral defect (mechanical advance with no approval) is therefore overwhelmingly a *skill* problem, not a law problem; the law change is the narrow piece that removes the latent skill/law contradiction and lets approval be granted from the fix phase.
- **F2 — `check-issue` documents `C-fix → D-merge` in four places the law rejects.** Frontmatter line 3, `## Issue Root State` line 65, terminal-transition lines 73-74, and `## Review Standard` line 125 all name `C-fix → D-merge`. Any of these firing through `writeIssuePhase`/`transitionSeriesLeaf` today throws `Illegal … transition`. The skill is already written for the post-fix world; the law has not caught up.
- **F3 — the approval gate is prose, and the precedent is concrete.** `consult-issue`'s attach flow advances `P-synth → I-draft` and `I-synth → I-ready` only on explicit operator approval, holding the synthesized state otherwise. Mirroring it for check means: a clean review records its verdict and holds at `C-ready`/`C-fix`; a separate, explicitly-approved action performs the `→ D-merge` write. No new mechanism is invented — the same hold-then-approve shape moves one phase later.
- **F4 — both trees are byte-equivalent on the defect.** `~/.claude` and `~/.codex` `check-issue/SKILL.md` carry the identical defect lines (65, 73-74, 125, 148, frontmatter 3). The edit is a behavior-equivalent change applied once per surface to both trees — the leaf-02..06 parity pattern.
- **F5 — `merge-issue` starts from `D-merge`.** `merge-issue` is the operator-invoked merge tool; its precondition is a merge-ready (`D-merge`) issue. If the operator-approved `→ D-merge` write is owned by `check-issue`, `merge-issue`'s contract is unchanged. If instead `merge-issue` were to perform the advance, its precondition would change from "issue is at `D-merge`" to "issue is at `C-ready`/`C-fix` and the operator is approving" — a contract change beyond this leaf's stated scope.
- **F6 — the live series state corroborates the symptom.** `issues/issue-state-refactor/state.yaml` shows `init-issues-skill` at `C-fix`, while its `planning/plan.md` Status says `P-synth`. The only sanctioned route into `C-fix` is `C-ready → C-fix`; there is no legal route *out of* `D-merge`. The most consistent reading is that the rogue `→ D-merge` advance was manually reverted by hand-editing `state.yaml` (outside the transition law), which is exactly the "no sanctioned path to reopen the terminal state" failure the seed names. Reconciling leaf 06's own state is out of scope here; it is recorded only as live evidence.
- **F7 — the distribution fan-out makes sequencing load-bearing.** Because leaf 06 bundles `lifecycle.ts` into the `init-issues` payload in both trees, leaf 07's `allowedTransitions` edit must propagate to three copies (repo origin + two payload copies) through leaf 06's maintainer refresh. Doing leaf 07's `lifecycle.ts` edit *before* leaf 06 merges would either touch a payload that does not exist yet or fork the origin from a not-yet-bundled payload. Hence the barrier: implement leaf 07 on the settled leaf-06 result.

## Judge Synthesis

The two consultant files entered synthesis already converged. Across the independent positions, one rebuttal round each, and the operator-invoked deeper round, no decision fork survives on the evidence. Judged authorship-blind through the six planning lenses (QA, Systems, Security, Scale, Intent, DRY) and host-codebase fit, the merged path is the one both consultants reached from two independent grounding reads.

**The load-bearing reframing both sides hold (Intent + Systems lenses).** The behavioral defect is a *skill* problem, not a *law* problem. `allowedTransitions['C-ready']` already includes `D-merge` (`issues/.scripts/lifecycle.ts:71`), so the live regression — a single clean review marching to the terminal state — was reachable through an already-legal transition. Adding `C-fix → D-merge` does not close that hole; removing the mechanical clean-review trigger from `check-issue` and requiring an explicit operator approval does. The law edit earns its place only as reconciliation: `check-issue` already documents `C-fix → D-merge` in four sites the law rejects (F2), so the law must catch up to make the *approved* advance grantable from the fix lane. Both consultants state this plainly; synthesis adopts it as the spine of the plan.

**G1 — convergent, with a hard ordering rule (Security lens).** Both adopt Option A (`allowedTransitions['C-fix'] = ['C-ready', 'D-merge']`) over Option B (route clean-from-fix through `C-ready`), because Option B trades one table entry for more skill surgery, a new `C-fix → C-ready` re-clean semantic, and a worse operator path — higher net complexity across both surfaces, against the complexity posture. The one delta the deeper round closed: Claude's independent position carried R1 (adding `C-fix → D-merge` *alone* widens the mechanical advance to a second source state — strictly worse) as a one-sided guard; Codex's rebuttal independently adopted the same ordering. It is now jointly held and promoted to a hard rule: skill-with-law is the normal path, skill-before-law is the only acceptable split, law-before-skill is invalid.

**G2 — convergent on a principle, not just scoping (Intent lens).** `check-issue` owns the operator-approved `C-ready/C-fix → D-merge` write on a distinct approval invocation, mirroring how `consult-issue` performs `*-synth → next` on approval; `merge-issue` stays a `D-merge`-only finalizer (F5). Both reject letting `merge-issue` perform the approval write — not only because it would change `merge-issue`'s precondition, but because "the operator ran the next tool" silently becoming "the operator approved" is the exact reviewer-action-as-authorization conflation this leaf exists to break. Synthesis records that as the deciding rationale.

**G3 — convergent, strengthened by reviewer identity (QA + Scale lenses).** Merge is gated on operator approval with unbounded review/fix rounds from either consultant; no machine-counted "both consultants reviewed" precondition. The configured grounding confirms the fit: no lifecycle primitive records a per-round reviewer count (`.claude/docs/llm-context.md`), so a mechanical gate would force a new state or status field the constraints exclude. Once `check-issue` stops auto-advancing, the issue simply stays in the check phase, which structurally preserves the second consultant's opportunity and hands the operator the sufficiency judgment. Codex's amendment — surface the latest clean verdict *and reviewer identity* in the active `## Review Addendum` — is adopted: it gives the operator the evidence to judge without inventing a counted gate, and lives entirely in the existing addendum surface.

**G4 — the only real textual fork, resolved toward current wording on touched bullets (DRY + Systems lenses).** Claude's independent "retie the terminal-transition trigger but preserve the legacy rename prose verbatim" is internally incoherent against the live skill: `check-issue` line 59 forbids renaming the visible issue root, yet line 73 still bundles a still-valid requirement ("commit so the branch is ≥1 commit ahead of `main`," which `merge-issue` needs) with a phantom "commit the staged rename" action the prefix-bridge retirement already removed. Re-pointing that trigger at the approval action while keeping its wording would produce "on approval, commit the staged rename" — a live trigger aimed at a forbidden mechanism. Both consultants converge: the *touched* terminal bullets must get current state-writer wording (line 73 keeps the "≥1 commit ahead" requirement and drops the staged-rename framing; line 74's terminal clause regates on the approval action without the prefix-reconcile premise). The boundary is held tight: only the bullets the retie crosses are reworded; the broader rename cluster (lines 68, 70-72, 75-77) stays flagged in `## Doc/Code Tensions` for a dedicated cleanup leaf, so this leaf does not become a legacy-prose sweep (protecting R5).

**G5 — convergent default, with a narrowed law-coherent fallback (Systems + Scale lenses).** The clean path is both workstreams together after leaf 06 merges, because leaf 06 creates the `init-issues` payload and the maintainer refresh the `lifecycle.ts` edit must fan out through to three byte-identical copies (F7). The fallback for a leaf-06 stall is constrained on two axes: the split-first skill-only landing is permitted only when (i) the operator declares it an urgency patch *and* (ii) the interim skill restricts the approval lane to the already-legal `C-ready → D-merge` (`issues/.scripts/lifecycle.ts:71`), deferring the `C-fix` approval lane to ride with the law edit. The deeper round established why labeling alone is insufficient: a label governs *when* the split happens but does not remove the incoherence *during* it; only the lane restriction keeps the interim skill from documenting a `C-fix → D-merge` the deferred writer would reject. Codex's added precision is folded in: under the fallback, the interim wording must make the operator-facing consequence explicit — direct approval from `C-fix` is blocked until Workstream A lands — so the operator is never invited into an approval the writer answers with `Illegal series transition`.

**Residual risks carried into implementation.** R1 (law-without-skill) is now a hard ordering rule, not a footnote. R2 (approval degrading back into a tool side-effect) is addressed by G2's distinct-approval-invocation requirement. R3/R4 (both-trees and payload parity) ride the leaf-02..06 parity pattern with closing diffs and a byte-identity assertion. R5 (scope bleed into legacy rename prose) is bounded by G4's touched-bullets-only rule. None blocks approval; all are execution-time guards.

## Decision

All five planning gates are resolved with no operator choice outstanding. The leaf is a two-surface fix — `check-issue` skill (both trees) plus the `lifecycle.ts` reconciliation — executed under a hard ordering rule, sequenced after leaf 06.

- **G1 — law shape:** Adopt `allowedTransitions['C-fix'] = ['C-ready', 'D-merge']`; leave `'C-ready'` and `'D-merge'` entries unchanged. The law edit is reconciliation, not the cure, and ships under the ordering rule: **skill-with-law (normal) ▸ skill-before-law (only acceptable split) ▸ law-before-skill (invalid).**
- **G2 — approval-write owner:** `check-issue` performs the operator-approved `C-ready/C-fix → D-merge` write on a distinct approval invocation through the module writer (`transitionSeriesLeaf` / `writeIssuePhase`) in the main checkout and the active worktree copy. `merge-issue` is unchanged: a `D-merge`-only finalizer. Principle: running the next tool is not approval; approval is a named operator act inside the phase that holds.
- **G3 — review sufficiency:** Operator approval is the gate; unbounded review/fix rounds from either consultant; no machine-counted dual-review precondition and no new state. The active `## Review Addendum` records the latest clean verdict and reviewer identity as the operator's sufficiency evidence.
- **G4 — clean-review recording + surfaces:** A clean review writes "merge-ready, awaiting operator approval" into the active `## Review Addendum` and holds at `C-ready`/`C-fix`. Rewrite the four advance sites (frontmatter line 3, `## Issue Root State` line 65, `## Review Standard` line 125, and the `## Review Addendum` status enum line 148) plus the two touched terminal bullets (lines 73-74) to current state-writer wording. The broader prefix/rename cluster is left flagged in `## Doc/Code Tensions`, not absorbed.
- **G5 — distribution + sequencing:** The `lifecycle.ts` edit fans out to the repo origin and both trees' `init-issues` payloads via leaf 06's maintainer refresh with a byte-identity assertion, sequenced after leaf 06 merges. Fallback for a leaf-06 stall: skill-only edits may land first only on operator-declared urgency and only with the interim approval lane restricted to the already-legal `C-ready → D-merge`, with explicit operator-facing wording that direct `C-fix` approval is blocked until the law edit lands.

The synthesized plan exists on disk; the leaf holds at `P-synth`. The only remaining gate is the operator's approval to begin implementation planning (`P-synth → I-draft`), and implementation execution stays blocked behind leaf 06.

## Detailed Checklist

> Execution-grade contract, tightened to the resolved `## Decision`. The G-gates are locked; the items below reflect the merged directions, not open options.

### Workstream A — executable law (`issues/.scripts/lifecycle.ts`)
- [ ] Change `allowedTransitions['C-fix']` from `['C-ready']` to `['C-ready', 'D-merge']` (G1).
- [ ] Leave `allowedTransitions['C-ready'] = ['C-fix', 'D-merge']` and `allowedTransitions['D-merge'] = []` unchanged.
- [ ] Extend `--self-test`: assert `isAllowedTransition('C-fix', 'D-merge')` is true; assert `isAllowedTransition('C-ready', 'D-merge')` stays true; add an `assertThrows(() => transitionSeriesLeaf(... illegal → D-merge ...), 'Illegal series transition')` (or `writeIssuePhase` equivalent) so an illegal merge advance still throws a specific error.
- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test` green.
- [ ] **Ordering rule (R1, hard):** land this Workstream in the same pass as Workstream B, or after it — never before. Law-before-skill is invalid because `C-ready → D-merge` is already legal, so the law edit alone widens the mechanical advance to a second source state.

### Workstream B — `check-issue` approval gate (both trees)
- [ ] Rewrite `## Issue Root State` line 65: a clean review records its verdict and holds in the check phase; it never advances to `D-merge` on its own.
- [ ] Rewrite `## Review Standard` line 125: a clean review reports merge-ready-pending-approval; the `→ D-merge` write is the separate operator-approval action.
- [ ] Define the operator-approved `C-ready/C-fix → D-merge` write as a distinct approval invocation (G2) applied through the module writer (`transitionSeriesLeaf` / `writeIssuePhase`) in both the main checkout and the active worktree copy. Record the rationale that running `merge-issue` is not approval — approval is a named operator act inside the holding phase.
- [ ] Reword the two touched terminal bullets (lines 73-74) to current state-writer wording (G4): line 73 keeps the still-valid "≥1 commit ahead of `main`" requirement and drops the "staged rename" framing; line 74's terminal clause regates on the approval action without the prefix-reconcile premise. Do NOT touch the broader rename cluster (lines 68, 70-72, 75-77) — it stays flagged in `## Doc/Code Tensions` (R5).
- [ ] Reword frontmatter `description` (line 3) so it no longer promises an unconditional "advance to `D-merge` when merge-ready."
- [ ] Update the `## Review Addendum` status wording (line 148 area) to carry a "merge-ready, awaiting operator approval" status alongside `C-ready | C-fix | D-merge`, and to record the latest clean verdict's reviewer identity as the operator's sufficiency evidence (G3).
- [ ] State that the check phase supports unbounded review/fix rounds from either consultant before approval, with no machine-counted dual-review precondition (G3).
- [ ] Apply each edit to both trees in one pass; closing per-tree parity diff.

### Workstream C — distribution + sequencing
- [ ] Sequence Workstream A after leaf 06 has settled/merged (F7), so the `lifecycle.ts` edit lands on the bundled payload chain rather than forking the origin.
- [ ] Re-bundle the edited `lifecycle.ts` into both trees' `init-issues` payloads via leaf 06's maintainer refresh; assert byte-identity (repo origin == both payload copies).
- [ ] **Leaf-06-stall fallback (G5, conditional):** only on operator-declared urgency, land Workstream B first with the interim approval lane restricted to the already-legal `C-ready → D-merge`; defer the `C-fix` approval lane (and Workstream A) until leaf 06 settles; and make the interim skill state explicitly to the operator that direct `C-fix` approval is blocked until the law edit lands (so no approval is offered that the writer rejects with `Illegal series transition`).

### Workstream D — verification
- [ ] `bun issues/.scripts/lifecycle.ts --self-test`; `bun run framework:verify`; `bun run hooks:typecheck`; `git --no-pager diff --check`.
- [ ] Scan both `check-issue` trees: no mechanical "clean review → advance to `D-merge`" language survives; the approval gate text is present and behavior-equivalent across trees.
- [ ] Walkthrough: a clean review holds at `C-ready`/`C-fix` and reports merge-ready-pending-approval; an explicit approval advances to `D-merge`; `merge-issue` (separate step) starts from `D-merge`.
- [ ] Preservation: no new lifecycle state; the eight phases / order / other transitions' approval semantics unchanged; `check-issue` does not auto-run `merge-issue`.

## Acceptance Criteria

- `check-issue` never advances an issue to `D-merge` without an explicit operator merge approval.
- The check phase supports an unbounded number of review/fix rounds from either consultant before approval.
- `isAllowedTransition('C-fix', 'D-merge')` is true; `--self-test` covers it; illegal transitions still throw with a specific error.
- The `check-issue` skill text and `lifecycle.ts` no longer contradict each other on the `C-fix → D-merge` transition.
- After approval the issue state is `D-merge` and `merge-issue` performs the actual merge (not auto-invoked by `check-issue`).
- Both skill trees are behavior-equivalent.

## Dependencies

- **Upstream barrier:** `06-init-issues-skill` settled and merged to `main` (F7). Currently `C-fix` per master `state.yaml`; barrier NOT yet satisfied. Planning may proceed now; implementation waits for leaf 06.
- **Series position:** new final leaf of `issue-state-refactor`. After this leaf merges, leaf 06's "final phase" barrier in `SERIES.md` shifts to leaf 07.
- **No downstream barrier.**

## Done Means

Leaf 07 is mergeable in isolation once leaf 06 has settled: `lifecycle.ts` allows `C-fix → D-merge` (with `--self-test` covering it and still rejecting illegal advances), the `check-issue` skill in both trees holds a clean review in the check phase and reports merge-ready-pending-approval, the operator-approved `→ D-merge` write is the only path into the terminal phase, `merge-issue` remains a separate operator step starting from `D-merge`, no new lifecycle state is introduced, both trees are behavior-equivalent, and the `lifecycle.ts` change is re-bundled byte-identically into both `init-issues` payloads.

## Framework Anchors

### Skills

- `~/.claude/skills/check-issue/SKILL.md` (+ `~/.codex/skills/check-issue/SKILL.md`) — the skill whose mechanical clean-review → `D-merge` advance (lines 65, 125; frontmatter 3; terminal lines 73-74) is the defect this leaf removes.
- `~/.claude/skills/consult-issue/SKILL.md` (+ Codex) — the `## Issue Root State` / `## Attach Flow` approval-gate precedent (`*-synth → next` advances only on explicit operator approval) this fix mirrors one phase later.
- `~/.claude/skills/merge-issue/SKILL.md` — the operator-invoked merge step that follows approval and starts from `D-merge`.

### Documentation

- `.claude/docs/reference-index.md` — the lifecycle-authority split (global issue skills own prompt-native phase semantics; `issues/.scripts/lifecycle.ts` owns the executable transition law) that scopes where this fix lands.
- `.claude/docs/llm-context.md` — the issue-lifecycle vocabulary (state lives in `state.yaml`; paths are slug-/marker-only; no lifecycle primitive records a per-round reviewer count) grounding the G3 decision to keep dual-review operator-judged rather than machine-counted.

### Workflow

- None read this turn.

### Principles

- None read this turn.

### Root Artifacts

- `issues/.scripts/lifecycle.ts` — `ISSUE_PHASES`, `allowedTransitions` (`'C-ready': ['C-fix', 'D-merge']`, `'C-fix': ['C-ready']`, `'D-merge': []`), `isAllowedTransition`, `writeIssuePhase`/`transitionSeriesLeaf`, and the `--self-test` lane: the executable transition law this leaf amends.
- `issues/issue-state-refactor/state.yaml` + `SERIES.md` — the series this leaf joins, and the live corroboration (leaf `init-issues-skill` at `C-fix`).
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **`check-issue` documents a `C-fix → D-merge` transition the executable law rejects (origin-seed tension).** `check-issue/SKILL.md` lines 65, 73-74, 125 name `C-fix → D-merge`, but `lifecycle.ts` `allowedTransitions['C-fix']` is `['C-ready']` only (line 72). The G1 law addition (`'C-fix': ['C-ready', 'D-merge']`) resolves it.
- **`check-issue` treats a clean reviewer verdict as merge authorization, contradicting the lifecycle's approval-gate intent.** Lines 65 and 125 advance to `D-merge` mechanically, while `consult-issue`'s documented `*-synth → next` advances hold for explicit operator approval. The G2/G4 skill rewrite reconciles the check boundary to the same approval-gate posture.
- **`check-issue` lines 73-74 carry pre-migration "rename / prefix" mechanics.** The series moved to slug-only/marker-only paths (the prefix bridge was retired), yet the terminal-transition handling still speaks of committing a "staged rename" and reconciling "multiple prefixes." This is legacy residue adjacent to the surface this leaf edits; flagged here, not absorbed (out of scope per `## Non-Goals`).

## Addendum Log

- 2026-06-01: Materialized the `07-merge-approval-gate` leaf in the `issue-state-refactor` series (main checkout; no worktree exists for this slug — the live `init-issues-skill` and `pr-prompt-intake` worktrees belong to other issues). Adopted the standalone seed `issues/merge-approval-gate.md` as leaf 07 per its explicit placement directive and the operator's "take the entire issue series into account" instruction; left the origin seed untouched and froze a translated copy at `07s-merge-approval-gate.md`. Seeded this canonical planning brief and wrote Claude's first independent planning position; `planning/codex.md` and both implementation consultant files remain pending scaffolds. Grounded against `issues/.scripts/lifecycle.ts` (`allowedTransitions`, `--self-test`), both trees' `check-issue/SKILL.md` (defect lines 65, 73-74, 125, 148, frontmatter 3), the `consult-issue` approval-gate precedent, `merge-issue`, `.claude/docs/reference-index.md`, and the live series `state.yaml`/`SERIES.md`. Framed five decision gates (G1 law shape, G2 approval-write owner, G3 dual-review gate, G4 clean-review recording + surfaces, G5 distribution fan-out + sequencing); none resolved. Added the leaf to series `state.yaml` (`P-draft`) and `SERIES.md`; the `created` timestamp is provisional pending the marker's first commit (the series audit reconciles `created` to git first-add). Next: Codex's independent planning position, then one rebuttal round each, then synthesis. Leaf stays `P-draft`.
- 2026-06-01: After the operator explicitly requested a rebuttal-of-rebuttal, Codex wrote a second-round response in `planning/codex.md` against Claude's rebuttal. Both normal consultant rebuttal addendums are now substantive, so the series leaf advanced to `P-synth`; the lifecycle writer persisted the state update, but its post-write physical audit reported the expected provisional-created timestamp limitation while the new leaf files remain untracked.
- 2026-06-01: Planning synthesis. Rewrote `## Decision Framing` into `## Judge Synthesis` + `## Decision` and tightened the checklist to the resolved directions, after re-grounding the load-bearing contracts against the configured docs `.claude/docs/reference-index.md` (lifecycle-authority split) and `.claude/docs/llm-context.md` (issue-lifecycle vocabulary; no reviewer-count primitive). Both consultant files (independent position + one rebuttal round each + the operator-invoked deeper round) converged on all five gates with no surviving fork: G1 add `C-fix → D-merge` as reconciliation under a hard ordering rule (skill-with-law normal, skill-before-law the only acceptable split, law-before-skill invalid — R1); G2 `check-issue` owns the operator-approved write on the "tool-run ≠ approval" principle, `merge-issue` unchanged; G3 operator-judged sufficiency with reviewer identity in the active `## Review Addendum`, no machine-counted gate; G4 current state-writer wording on the touched terminal bullets only (line 73 keeps "≥1 commit ahead of `main`", drops "staged rename"; line 74 regated on approval), broader rename cluster left as a flagged tension; G5 fan-out after leaf 06 with a split-first fallback restricted to the already-legal `C-ready → D-merge` lane plus an explicit "`C-fix` approval blocked until Workstream A lands" operator-facing note. No operator choice required. State held at `P-synth`: synthesis exists on disk, but `P-synth → I-draft` waits on explicit operator approval to begin implementation planning, and implementation stays blocked behind leaf 06. Did not advance `state.yaml`; did not commit.
- 2026-06-01: Operator approved implementation planning to begin. Advanced the series leaf `P-synth → I-draft` through the module writer (`transitionSeriesLeaf`, the mandated path; not a hand-edit). The durable `state.yaml` write landed (leaf now `I-draft`); the post-write physical audit reported the expected untracked-artifact limitation — leaf 07's `07s-merge-approval-gate.md` has no git first-add timestamp yet, so `assertSeriesMatchesPhysical`/`createdFor` cannot reconcile `created` — which is benign because the write at `transitionSeriesLeaf` line 418 precedes the audit at line 419. Did not commit. Next consult work is the I-draft drafting passes (Claude + Codex independent implementation positions, one rebuttal round each, then implementation synthesis); implementation execution remains blocked behind leaf 06 (`C-fix`, not merged).
