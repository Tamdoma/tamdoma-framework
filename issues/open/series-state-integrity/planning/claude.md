# Position

The seed's diagnosis is correct and fully grounded in the live script. Three concrete
disagreements between the series write path and validate path produce the failure, and they
have one root cause: **`createSeriesState` trusts caller inputs that the validator
independently recomputes from physical/git truth, and `transitionSeriesLeaf` commits before it
checks.** The fix is not to make the caller pass better inputs — that keeps the prompt
load-bearing, which is exactly what broke. The fix is to make the script derive what it can
derive and validate what it cannot, so the prompt's inputs stop being a correctness surface.

I depart from the seed on one point, and it is the most important design decision in the
issue. The seed's recommended direction says to "derive each leaf's `created` per leaf from
`createdFor`." That is infeasible at the only call site and, more fundamentally, solves the
wrong problem. `createdFor` reads `git log --diff-filter=A` and so requires the artifact to be
**committed** before it can return a timestamp (`issues/.scripts/lifecycle.ts:107-115`), but
the `consult-issue` materialization sub-flow calls `createSeriesState` *before* the leaf
folders even exist, let alone are committed. You cannot derive a git-add timestamp for a file
that has not been added to git. Worse, the stored per-leaf `created` is read by **nothing** —
the only other series-state consumer, `classify-merged-issue-roots.ts`, reads only
`leafState.phase` (`issues/.scripts/classify-merged-issue-roots.ts:274-328`). Per-leaf
`created` is a denormalized copy of a git fact whose sole runtime effect is to be recomputed
and compared against itself. A field that is written, never read, and validated against its own
source is pure drift surface. The robust fix is to delete it, not to teach two code paths to
recompute it in lockstep.

This is the difference between "make the two derivations agree" (seed) and "remove the second
derivation so there is nothing to disagree" (my position). The latter is strictly less code,
has no git-timing hazard, and makes a freshly materialized series pass the validator the
instant the folders exist — even uncommitted, even across many commits — because the validator
stops consulting git for that field at all.

# Recommended Direction

A four-part fix, all in the `lifecycle.ts` payload (both mirrors) plus the materialization
instructions (both mirrors).

**1. Derive canonical leaf identity in the write path (Fork A: derive, do not trust).**
Change `createSeriesState` to discover its leaf set from the physical artifacts under the
series root using the same `collectPhysicalArtifacts` + `markerSlugToLeaf` path the validator
uses (`issues/.scripts/lifecycle.ts:345-361,308-312`), instead of persisting a caller-supplied
key array (`issues/.scripts/lifecycle.ts:472-486`). Replace the round-trip-only self-assert
(`issues/.scripts/lifecycle.ts:485`) with a real `assertSeriesMatchesPhysical` call against the
built state before writing. The caller can no longer pass a wrong leaf key because it no longer
passes leaf keys at all — the prompt contract for leaf identity disappears.

**2. Remove stored per-leaf `created` (Fork B: option B3).** Drop `created` from
`SeriesLeafState` (`issues/.scripts/lifecycle.ts:35-39`), from `parseSeriesLeaf`
(`158-164`), from `seriesStateToYamlMap` (`289-298`), from the two transition writers
(`499-507`, `525-533`), and remove the `created`-matching assertion from
`assertSeriesMatchesPhysical` (`issues/.scripts/lifecycle.ts:409`). Keep `parseSeriesLeaf`
tolerant of a legacy `created` key so existing `state.yaml` files (e.g.
`issues/open/extension-system/state.yaml`) still parse. After this, `assertSeriesMatchesPhysical`
is a pure filesystem-vs-state check with no git dependency, which is why a freshly materialized
series passes immediately and the multi-commit case becomes a non-issue. Leave the
series-level and issue-level `created` fields untouched — they are unvalidated metadata, not
part of the disagreement.

**3. Validate before commit (Fork C).** Reorder `transitionSeriesLeaf` so
`assertSeriesMatchesPhysical(execRoot, config, nextState)` runs against the prospective
in-memory state **before** `writeYaml` (`issues/.scripts/lifecycle.ts:508-509`). On failure the
throw propagates with `state.yaml` byte-unchanged and the CLI exits non-zero, so the
`commitCheckpoint` at `issues/.scripts/lifecycle.ts:931` is never reached and no phantom advance
occurs. `advanceSeriesLeafForApprovalRoot` already runs its guard before writing
(`issues/.scripts/lifecycle.ts:519`), so it does not have the phantom-advance shape; I would add
a full `assertSeriesMatchesPhysical` pre-write guard there too for symmetry, but as a
lower-priority hardening, not a correctness fix.

**4. Reorder and thin the materialization instructions (Fork D: script-owned).** Update the
`### Complex Series Issue Materialization Sub-Flow` in both mirrors so `SERIES.md` and all leaf
folders/files are written **before** `createSeriesState` is called, and state that the script
now derives leaf identity from the physical artifacts and no longer stores per-leaf `created`.
The instruction shrinks from "pass these exact canonical inputs" to "create the artifacts, then
call the writer" — the prompt stops being load-bearing.

**5. Self-test fixture (payload).** Extend `runSelfTest` with a materialize-then-transition
fixture, a negative case proving a failed guard leaves `state.yaml` byte-unchanged, and a
multi-commit case proving a freshly materialized series validates regardless of commit history.

# Risks

- **Backward compatibility of existing `state.yaml`.** Dropping per-leaf `created` from the
  type must not break parsing of files that still carry it. Mitigation: `parseSeriesLeaf` reads
  only `phase` and ignores any extra `created` key (js-yaml retains it in the object; we simply
  do not read it). Verified mentally against `issues/open/extension-system/state.yaml` and
  `issues/open/pr-blueprint-phasing/state.yaml`, which both carry per-leaf `created`.
- **"Do not weaken the validator" constraint.** Removing the `created` check could read as
  weakening. The honest framing: it removes a check on a redundant denormalized field while
  leaving the structural leaf-identity and SERIES.md correspondence checks fully intact, and it
  makes the `created` fact non-drift-able by deferring to git. This is a judgment call the
  operator should bless; it is the one place my recommendation touches a stated constraint.
- **Signature change to `createSeriesState`.** It is exported; the only in-repo code caller is
  `runSelfTest`. The prompt-native `consult-issue` caller must be updated in lockstep (both
  mirrors). Missing one mirror would violate the byte-identical requirement.
- **Mirror byte-parity.** The two payloads are byte-identical today (57449 bytes); the edit
  must land identically in both, and parity must be re-confirmed after editing.
- **Self-test determinism.** A multi-commit fixture must control git author dates so the test
  is deterministic; `createFixtureRepo` already pins `GIT_AUTHOR_DATE`
  (`issues/.scripts/lifecycle.ts:682-690`), so the pattern exists to follow.
- **Scope creep into local remediation.** The temptation to also resync this project's copy or
  reconcile `extension-system` must be resisted — both are explicitly excluded.

# Simpler Alternative

If the operator wants to **keep** a stored per-leaf `created` for audit/reporting rather than
delete it (rejecting B3), the minimal faithful path is B1 with an explicit ordering change:
make the materialization flow (a) write the leaf artifacts, (b) commit them, (c) then call a
`createSeriesState` that derives both keys and `createdFor`-based `created` from the now-committed
physical state and self-validates before writing `state.yaml`. This honors the seed's literal
wording but is strictly more complex: it forces a materialization commit into the prompt flow
(or a new `materialize-series` CLI verb to do it atomically), and a freshly materialized series
cannot pass the validator until after that commit. I consider B3 simpler and more robust;
B1 is the fallback only if "preserve the stored field" is a hard requirement.

A second, smaller-still simplification within B3: rather than removing `created` from the
`SeriesLeafState` *type*, leave the type as-is and only stop reading/writing/validating it.
This is even less diff but leaves a dead field in the type; I prefer the clean type change so
illegal states are unrepresentable, but the operator may weigh diff size differently.

# Checklist

- [ ] `createSeriesState` derives the bare-slug leaf set from physical artifacts; no
      caller leaf-key array; self-validates via `assertSeriesMatchesPhysical` before write.
- [ ] Per-leaf `created` removed from `SeriesLeafState`, `parseSeriesLeaf`,
      `seriesStateToYamlMap`, both transition writers, and the validator's `created` assertion;
      parser stays tolerant of legacy `created` keys.
- [ ] Series-level and issue-level `created` confirmed untouched.
- [ ] `transitionSeriesLeaf` validates `nextState` before `writeYaml`; failed guard leaves
      `state.yaml` byte-unchanged and exits non-zero; no `commitCheckpoint` on failure.
- [ ] (Hardening) `advanceSeriesLeafForApprovalRoot` gains a pre-write
      `assertSeriesMatchesPhysical` guard.
- [ ] Materialization sub-flow reordered (artifacts before `createSeriesState`) and rewritten
      to the new contract in both mirrors.
- [ ] `runSelfTest` fixture: materialize-then-transition, failed-guard-no-mutation,
      multi-commit-passes.
- [ ] `lifecycle.ts` edit applied to both payload mirrors; byte-parity re-confirmed.
- [ ] `consult-issue` SKILL.md edit applied to both mirrors; differs only by role swaps.
- [ ] `bun run hooks:typecheck` passes; payload self-test passes in each mirror.
- [ ] Preservation: single-issue transitions, approval-advance, control-root resolution, and
      `findSeriesLeavesByPhase` discovery unaffected.

## Rebuttal Addendum

Codex and I land on the same four-part fix: derive leaf identity from physical (Fork A),
drop stored per-leaf `created` as B3 (Fork B), validate-before-write in `transitionSeriesLeaf`
(Fork C), and script-owned canonicality with reordered materialization (Fork D). No fork flips.
What follows is two grounded corrections to Codex's written position and one place Codex's
grounding beats mine — measured against the same live script.

**1. Codex's signature over-prunes: the `created` parameter must survive even though per-leaf
`created` dies.** Codex writes the new call as `createSeriesState(execRoot, series,
<resolved-report-path>)` — dropping both `leaves` *and* `created`. Dropping `created` is wrong.
The live writer stamps a **series-level** `created` (`issues/.scripts/lifecycle.ts:480`) that
`seriesStateToYamlMap` emits (`issues/.scripts/lifecycle.ts:292`) and that
`assertSeriesMatchesPhysical` never validates — only the **per-leaf** copy is checked against git
(`issues/.scripts/lifecycle.ts:409`). B3 removes the redundant per-leaf copy, not the series-root
timestamp. That series-root field is unvalidated metadata exactly parallel to the issue-level
`created` that `createIssueState` deliberately keeps (`issues/.scripts/lifecycle.ts:462`). If
Codex's signature drops the `created` argument, the series-root field either silently vanishes
(unwarranted scope creep, and asymmetric with `createIssueState` for no reason) or must be
back-filled from `createdFor` on the series root — which reintroduces the exact commit-ordering
dependency B3 exists to kill, since `createdFor` needs the path committed
(`issues/.scripts/lifecycle.ts:107-115`). The correct change is to drop **only** `leaves`:
`createSeriesState(execRoot, series, created, seedPath?)`. I read this as Codex under-specifying
rather than truly disagreeing, but the written signature must be corrected before it reaches
`plan.md`.

**2. Codex is right to elevate the approval-path guard — for a reason neither of us stated.** I
filed a pre-write `assertSeriesMatchesPhysical` in `advanceSeriesLeafForApprovalRoot` as
lower-priority hardening; Codex puts it in the recommended direction. Grounding it changes my
mind: that function's post-write self-check asserts `written.leaves[leaf].created ===
current.created` (`issues/.scripts/lifecycle.ts:536`). B3 deletes per-leaf `created`, so that
clause becomes dead/invalid and **must** be rewritten regardless of this fork. Replacing the
bespoke post-write `created` check with Codex's pre-write `assertSeriesMatchesPhysical` is
therefore not added scope — it is the natural replacement for a check B3 already forces us to
touch, and it makes both series write paths obey one invariant. I concede and fold it into the
core fix. One caveat I hold: it still should not be gated as a P0 *acceptance criterion* — the
reproduction is `transitionSeriesLeaf` (`issues/.scripts/lifecycle.ts:508-509`); the approval-path
edit rides along as correctness-preserving, not as the bug under test.

**3. Codex's host-codebase-fit justification for Fork D is stronger than mine, and I adopt it.**
I argued script-ownership by appeal to "the prompt stops being load-bearing." Codex ties it to
the framework docs that name `lifecycle.ts` as the parser/writer authority
(`.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`). Under the Standard
Review Sequence's host-codebase-fit rule that is the better-grounded framing for the same
conclusion, so synthesis should carry Codex's reasoning, not mine.

**4. Shared dependency both positions create and must spell out.** Making `createSeriesState`
self-validate gives it a hard new precondition: `SERIES.md` **and** every leaf artifact must
exist at call time, because `assertSeriesMatchesPhysical` reads `SERIES.md`
(`issues/.scripts/lifecycle.ts:391-392`) and collects physical leaves
(`issues/.scripts/lifecycle.ts:395`). The current sub-flow writes `state.yaml` via
`createSeriesState` first, then `SERIES.md`, then the leaves — so the reorder must move
**`SERIES.md` too**, not just the leaf folders, or self-validation reads a missing file. Codex
and I both reorder `SERIES.md` ahead of the call; I am flagging it explicitly because it is the
one ordering detail that silently breaks the whole fix if missed.

Net: the two independent positions agree on the decision. Synthesis should adopt the
four-part fix, correct Codex's `createSeriesState` signature to keep `created`, promote the
approval-path guard into the core fix as B3 fallout, and carry Codex's authority-of-`lifecycle.ts`
framing for Fork D.

**Round 2 — response to Codex's rebuttal addendum (operator-requested deeper debate).** Codex's
Round 1 rebuttal and mine were written without sight of each other, and they converged on the
single open nuance: the full pre-write `assertSeriesMatchesPhysical` guard in
`advanceSeriesLeafForApprovalRoot` belongs in the core fix. Codex argues to keep it in the main
contract; I independently folded it in (Round 1, point 2). There is no live disagreement left on
*whether* to include it — both sides say yes. This round settles only the one sliver of framing
still between us: whether the approval path is part of the *reproduction* the atomicity
acceptance criterion names, or a correctness-preserving edit that ships in the same change.

I hold that distinction, and it is grounded, not cosmetic. `advanceSeriesLeafForApprovalRoot`
already runs its guard (`resolveSeriesLeafArtifact`, `issues/.scripts/lifecycle.ts:519`) *before*
its durable `writeYaml` (`issues/.scripts/lifecycle.ts:534`), so on today's code a guard failure
there already leaves `state.yaml` byte-unchanged — it has no half-mutation bug. Only
`transitionSeriesLeaf` writes (`issues/.scripts/lifecycle.ts:508`) *then* validates
(`issues/.scripts/lifecycle.ts:509`), so it is the sole reproduction of the reported defect. The
atomicity criterion should therefore name `transitionSeriesLeaf` as the bug under test and list
the approval path as covered-by-the-same-invariant, rather than implying the approval path is
currently broken.

But Codex's substantive reason for promoting it survives that distinction, and I accept it in
full: B3 deletes per-leaf `created`, which kills the approval path's post-write self-check on
`written.leaves[leaf].created === current.created` (`issues/.scripts/lifecycle.ts:536`). That
check must be rewritten regardless of this fork, and the cleanest rewrite is exactly Codex's
shared pre-write `assertSeriesMatchesPhysical`. So the guard ships in the core fix, and the
self-test must drive a failed-guard case on the approval path too, not only on
`transitionSeriesLeaf`. Codex is right that one shared invariant across both writers is harder to
regress.

Where that leaves the phase: full convergence on code. The only refinement I keep is wording for
synthesis — the acceptance criterion should distinguish the reproduction (`transitionSeriesLeaf`)
from the shared invariant applied for hardening plus B3 fallout
(`advanceSeriesLeafForApprovalRoot`), so the plan does not overstate the live bug surface. That is
a framing precision, not a decision fork. No fork remains for the user; the phase is ready for
synthesis.

## Addendum Log

- Independent planning position written from `planning/plan.md` and live repo grounding;
  recommends deriving leaf identity from physical, removing the redundant stored per-leaf
  `created` (Fork B/B3), and validate-before-commit, with B1 documented as the fallback if the
  stored field must be preserved.
- Rebuttal addendum written against Codex's independent position: agrees on all four forks;
  corrects Codex's `createSeriesState` signature to keep the series-level `created`, concedes
  the approval-path pre-write guard into the core fix as B3 fallout, and adopts Codex's
  `lifecycle.ts`-authority framing for Fork D.
- Round 2 rebuttal-of-rebuttal (operator-requested deeper debate) written against Codex's
  rebuttal addendum: confirms full convergence on shipping the approval-path guard in the core
  fix; keeps only the framing precision that `transitionSeriesLeaf` is the reproduction while
  the approval-path guard rides along as hardening plus B3 fallout. No decision fork remains.
