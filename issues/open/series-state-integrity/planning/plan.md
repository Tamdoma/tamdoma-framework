# Planning Brief

Seed: `issues/open/series-state-integrity.md`
Issue root: `issues/open/series-state-integrity/`

## User Intent Snapshot

Requested change: Fix, once and globally, the series lifecycle state contract so a
materialized series is canonical by construction and a guarded transition never
half-mutates durable state. Correct the shared `init-issues` lifecycle payload (both
`.claude` and `.codex` mirrors) and the `consult-issue` materialization instructions (both
mirrors) so every project and both agent runtimes inherit the fix.

Outcome sought: One canonical contract for how series lifecycle state is written and
validated, with the write path raised to the validator's bar, so no future series is
materialized into a permanently-inconsistent state and no failed guard can corrupt durable
state.

Why this matters now: A live series (`extension-system`) could not advance any leaf through
its guarded transition, and the live-series audit failed. The same defective script and
instructions ship to every initialized project via `init-issues`, so the defect reproduces
everywhere series are used.

Constraints and exclusions: Systemic only — fix the global payloads and the materialization
instructions, not any one project's already-materialized data. Do not change the
execution-marker folder naming or the stateless series-index format. Do not weaken the
validator to accept non-canonical state; raise the write path to the validator's bar. Keep
the `.claude` and `.codex` copies differing only by agent-role swaps.

Decision trigger: A freshly materialized series passes `assertSeriesMatchesPhysical`
immediately and on every later operation, and a series-leaf transition whose guard fails
leaves `state.yaml` byte-unchanged and exits non-zero.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse,
reshape, or remove existing code when safe instead of layering parallel paths.

## Scope

Systemic surfaces (global, mirrored):

- The lifecycle script payload shipped by `init-issues`, both mirrors:
  - `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`
  - `C:/Users/ijura/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`
  - The series-state write functions (`createSeriesState`, `transitionSeriesLeaf`,
    `advanceSeriesLeafForApprovalRoot`), the leaf schema (`SeriesLeafState`,
    `parseSeriesLeaf`, `seriesStateToYamlMap`), the validator (`assertSeriesMatchesPhysical`,
    `markerSlugToLeaf`, `createdFor`), and the write/validate ordering.
  - The script's own self-test lane (`runSelfTest`) for the regression fixture.
- The `consult-issue` materialization instructions, both mirrors:
  - `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`
  - `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`
  - The `### Complex Series Issue Materialization Sub-Flow` step that calls the series-state
    write path.

## Non-Goals

- Re-syncing this project's already-copied `issues/.scripts/lifecycle.ts` to the corrected
  payload (local remediation, excluded).
- Reconciling any already-materialized `state.yaml` whose leaf keys or `created` values are
  non-canonical — the `extension-system` series here was already hand-reconciled; others may
  exist (local remediation, excluded).
- Cleaning up the empty leftover leaf directory left after a prior merge removed its tracked
  files (local cleanup, excluded).
- Changing the execution-marker folder naming convention or the stateless series-index
  (`SERIES.md`) format.
- The single-issue write path (`createIssueState`): single issues have no
  `assertSeriesMatchesPhysical`-equivalent validator, so their caller-supplied `created` is
  never recomputed and cannot drift. Out of this contract.
- The series-level and issue-level `created` fields: unvalidated metadata, never recomputed
  by the validator. B3 removes only the per-leaf copy; both top-level fields stay.

## Deliverables

- Corrected `lifecycle.ts` in both `init-issues` payload mirrors, byte-identical, with:
  - leaf identity derived from the physical artifacts in the series write path (no caller
    leaf-key array),
  - stored per-leaf `created` removed from the schema, writer output, and validator, with the
    parser loosened to tolerate legacy `created` keys,
  - `createSeriesState` self-validating via `assertSeriesMatchesPhysical` before the durable
    write,
  - `transitionSeriesLeaf` validating the prospective state before the durable write,
  - `advanceSeriesLeafForApprovalRoot`'s now-dead post-write `created` self-check replaced by
    the same shared pre-write `assertSeriesMatchesPhysical` guard,
  - a self-test fixture that materializes a series and drives leaf transitions end-to-end,
    including a failed-guard atomicity case and a multi-commit case.
- Corrected `consult-issue` SKILL.md in both mirrors, kept in lockstep, with the
  materialization sub-flow writing `SERIES.md` and every leaf artifact before calling
  `createSeriesState`, and stating the canonical contract the script now enforces.

## Inputs Reviewed

- Seed report `issues/open/series-state-integrity.md`.
- Live lifecycle script `issues/.scripts/lifecycle.ts` (project copy; behaviourally identical
  to the payloads per the seed).
- `issues/config.yaml`.
- Live `extension-system` series state (`issues/open/extension-system/state.yaml`,
  `SERIES.md`) — the reproduction case.
- The only other series-state consumer, `issues/.scripts/classify-merged-issue-roots.ts`.
- `consult-issue` `### Complex Series Issue Materialization Sub-Flow` (in context).
- Framework docs naming the lifecycle authority: `.claude/docs/framework-overview.md`,
  `.claude/docs/reference-index.md`.

## Findings

Grounded against the live script and live state:

1. **Leaf identity.** `assertSeriesMatchesPhysical` (lifecycle.ts:389-411) compares the
   sorted keys of `seriesState.leaves` to the sorted physical artifact leaves, where each
   physical leaf is the **bare slug** produced by `markerSlugToLeaf` (lines 308-312, strips
   the `NNp-`/`NNs-` prefix). `createSeriesState` (lines 472-486) persists **whatever leaf
   keys the caller passes** and self-asserts only that the written keys round-trip the given
   keys (line 485). It never validates against `assertSeriesMatchesPhysical`. A caller that
   passes marker-prefixed names stores keys that can never equal the validator's bare-slug
   keys → `Series materialized leaves mismatch`.

2. **Per-leaf `created`.** The validator requires each leaf's `created` to equal
   `createdFor(artifact.repoPath, execRoot)` (line 409), a git first-add timestamp derived per
   leaf (lines 107-115). `createSeriesState` stamps **one uniform caller `created` onto the
   series and every leaf identically** (line 482). The live `extension-system/state.yaml`
   shows exactly this: five leaves all stamped `2026-06-10T08:25:33+02:00`. It passes today
   only because all five were added in one commit; any leaf re-added in a later commit
   structurally cannot match. **No code reads per-leaf `created`** — the sole other consumer,
   `classify-merged-issue-roots.ts`, reads only `leafState.phase` (lines 274-328). Per-leaf
   `created` exists only to be validated against git, which makes it a redundant
   denormalization of git history whose only effect is to create a drift surface.

3. **Write-before-validate.** `transitionSeriesLeaf` (lines 488-510) builds `nextState`,
   `writeYaml`s it to disk (line 508), and *then* runs `assertSeriesMatchesPhysical` (line
   509). A failing assertion leaves a mutated, uncommitted, inconsistent `state.yaml`; the CLI
   `transition series` path (lines 922-933) calls `transitionSeriesLeaf` then
   `commitCheckpoint` (line 931), so a guard failure produces a phantom phase advance with no
   commit. Repeated failed commands silently walk a leaf forward. This is the sole reproduction
   of the reported defect.

4. **Materialization ordering.** The `consult-issue` materialization sub-flow calls
   `createSeriesState` (step 5) **before** the leaf folders/files exist (step 6). Once the
   write path derives leaf identity from the physical artifacts and self-validates, the
   artifacts **and** `SERIES.md` must exist first, because `assertSeriesMatchesPhysical` reads
   `SERIES.md` (lines 391-392) and collects physical leaves (line 395). The reorder must move
   `SERIES.md` ahead of the call too, not just the leaf folders. `createdFor` additionally
   requires the artifact to be **committed** (git first-add), which is why deriving per-leaf
   `created` at write time is infeasible at this call site and motivates removing the field
   rather than re-deriving it.

5. **Sibling write path.** `advanceSeriesLeafForApprovalRoot` (lines 512-537) runs its target
   guard (`resolveSeriesLeafArtifact`, line 519) **before** the write (line 534), so it does
   not have the phantom-advance shape today. But its post-write self-check asserts
   `written.leaves[leaf].created === current.created` (line 536) — a clause B3 makes dead and
   invalid, so this function must be touched regardless of the fork. It does not run
   `assertSeriesMatchesPhysical` at all today.

6. **Parser strictness.** `parseSeriesLeaf` (lines 158-164) currently **requires** per-leaf
   `created` via `asString(record.created, ...)` (line 162). It is not yet tolerant. B3 must
   therefore make `created` optional in the parser so (a) legacy `state.yaml` files still parse
   and (b) `createSeriesState`'s own read-back self-validate succeeds against a `created`-less
   file it just wrote.

## Judge Synthesis

Both consultants reached the same diagnosis and the same four-part fix, independently and then
across two rebuttal rounds. There is one root cause: **`createSeriesState` trusts caller inputs
the validator independently recomputes from physical/git truth, and `transitionSeriesLeaf`
commits before it checks.** The robust repair is not "make the caller pass better inputs" —
that keeps the prompt load-bearing, which is exactly what broke — but "make the script derive
what it can derive, drop the field it cannot derive without a commit, and validate before every
durable write." Weighed through the six planning lenses, this is also the lowest-net-complexity
path: it removes a field, removes a caller-controlled duplicate state, and keeps lifecycle law
in the executable module the framework docs already name as the authoritative control-root state
writer (`.claude/docs/framework-overview.md`, `.claude/docs/reference-index.md`).

The two rounds of debate settled four refinements, all now folded in:

- **`createSeriesState` signature keeps `created`.** B3 removes only the per-leaf copy. The
  series-level `created` (lifecycle.ts:480, emitted at 292) is unvalidated metadata exactly
  parallel to the issue-level `created` that `createIssueState` deliberately keeps (line 462).
  Dropping it would either silently lose the timestamp (scope creep) or force re-deriving it via
  `createdFor` on the series root — reintroducing the commit-ordering dependency B3 exists to
  remove. The correct change drops **only** `leaves`:
  `createSeriesState(execRoot, series, created, seedPath?)`.

- **Approval-path guard is in the core fix, as B3 fallout — not optional polish.** B3 deletes
  the per-leaf `created` that `advanceSeriesLeafForApprovalRoot`'s post-write self-check reads
  (line 536), so that clause must be rewritten anyway. The clean rewrite is the same pre-write
  `assertSeriesMatchesPhysical` the transition path uses, giving both durable series writers one
  shared structural invariant. This is the natural replacement for a check the fork already
  forces us to touch, not added architecture.

- **Reproduction vs. covered-by-invariant.** The atomicity acceptance criterion and the
  must-pass regression center on `transitionSeriesLeaf` (lines 508-509) — the only path proven
  to half-mutate `state.yaml` today. The approval-path change ships in the same fix and gets its
  own failed-guard test because it is B3 fallout and a durable series phase write, but the plan
  does not claim it is the original bug trigger.

- **`SERIES.md` is part of the ordering precondition.** Self-validation reads `SERIES.md`, so
  materialization must write the series root, `SERIES.md`, and all leaf roots/files **before**
  calling `createSeriesState`.

## Decision

Ship a four-part fix to the `lifecycle.ts` payload (both mirrors) plus the `consult-issue`
materialization instructions (both mirrors). No decision fork remains; the phase awaits approval
to begin implementation planning.

- **Fork A — Leaf identity: DERIVE.** `createSeriesState` discovers its leaf set from the
  physical artifacts under the series root via the same `collectPhysicalArtifacts` +
  `markerSlugToLeaf` path the validator uses, initializes each derived leaf to `P-draft`, and
  drops the `leaves: string[]` parameter. The round-trip-only self-assert (line 485) is replaced
  by a real `assertSeriesMatchesPhysical` against the built state before writing.

- **Fork B — Per-leaf `created`: B3 (remove).** Drop `created` from `SeriesLeafState`
  (lines 35-39), stop emitting it in `seriesStateToYamlMap` (line 295), stop setting it in both
  transition writers (lines 505, 531), and remove the per-leaf `created` comparison in
  `assertSeriesMatchesPhysical` (line 409). Loosen `parseSeriesLeaf` (line 162) to make `created`
  optional so legacy files parse and the self-validate read-back works. The series-level and
  issue-level `created` fields are untouched.

- **Fork C — Validate before commit.** Reorder `transitionSeriesLeaf` so
  `assertSeriesMatchesPhysical(execRoot, config, nextState)` runs against the prospective
  in-memory state **before** `writeYaml`. On failure the throw propagates with `state.yaml`
  byte-unchanged, the CLI exits non-zero, and `commitCheckpoint` (line 931) is never reached.
  Apply the same pre-write `assertSeriesMatchesPhysical` to `advanceSeriesLeafForApprovalRoot`,
  replacing its dead post-write `created` self-check (line 536).

- **Fork D — Where the guarantee lives: script-owned.** The script is canonical by
  construction; the `consult-issue` instructions are reduced to materialization ordering and
  vocabulary that match the executable contract. This matches the framework's designation of the
  lifecycle module as the authoritative control-root state writer
  (`.claude/docs/framework-overview.md`, `.claude/docs/reference-index.md`).

## Dependencies

- Workstream 4 (materialization reorder) depends on Workstream 1/3 (the write path now requires
  `SERIES.md` + leaf artifacts to exist before `createSeriesState` runs).
- Workstream 5 (self-test) depends on Workstreams 1-3 (it exercises the corrected write and
  validate paths).
- Workstream 6 (mirror parity) gates final acceptance for every code edit.

## Detailed Checklist

### Workstream 1 — Series write path: canonical leaf identity

- [ ] In `createSeriesState`, drop the `leaves: string[]` parameter; derive the canonical
      bare-slug leaf set from the physical artifacts under the series root via the same
      `collectPhysicalArtifacts` + `markerSlugToLeaf` path the validator uses, initializing each
      derived leaf to `P-draft`.
- [ ] Replace the round-trip-only self-assert (line 485) with a real
      `assertSeriesMatchesPhysical` call against the built state before `writeYaml`.
- [ ] New signature: `createSeriesState(execRoot, series, created, seedPath?)` — keep the
      series-level `created`; update the in-script caller (`runSelfTest`) in lockstep.

### Workstream 2 — Series write path: per-leaf `created` (B3)

- [ ] Remove `created` from `SeriesLeafState` (lines 35-39).
- [ ] Stop emitting per-leaf `created` in `seriesStateToYamlMap` (line 295; emit `{ phase }`).
- [ ] Stop setting per-leaf `created` in `transitionSeriesLeaf` (line 505) and
      `advanceSeriesLeafForApprovalRoot` (line 531).
- [ ] Remove the per-leaf `created` comparison from `assertSeriesMatchesPhysical` (line 409),
      keeping the leaf-key, SERIES.md-row, artifact-path, and marker-slug checks intact.
- [ ] Loosen `parseSeriesLeaf` (line 162) so `created` is optional/ignored — legacy files parse,
      and the `created`-less read-back self-validate succeeds.
- [ ] Confirm the series-level (`SeriesState.created`) and issue-level (`IssueState.created`)
      fields are untouched.

### Workstream 3 — Validate before commit

- [ ] Reorder `transitionSeriesLeaf` so `assertSeriesMatchesPhysical(execRoot, config,
      nextState)` runs against the prospective in-memory state **before** `writeYaml`; on
      failure `state.yaml` is byte-unchanged and the process exits non-zero.
- [ ] Confirm the CLI `transition series` path (lines 922-933) cannot reach `commitCheckpoint`
      (line 931) on a failed guard (no phantom advance).
- [ ] In `advanceSeriesLeafForApprovalRoot`, add a pre-write `assertSeriesMatchesPhysical` guard
      and remove the now-dead post-write `created` self-check (line 536), so both durable series
      writers share one structural invariant.

### Workstream 4 — Materialization instructions (both mirrors)

- [ ] Reorder the `### Complex Series Issue Materialization Sub-Flow` so the series root,
      `SERIES.md`, and all leaf folders/files are written **before** `createSeriesState` is
      called.
- [ ] Update the call site to `createSeriesState(execRoot, series, <resolved-report-path>)` form
      (no leaf-key array) and state the canonical contract: leaf identity is derived from the
      physical artifacts and per-leaf `created` is no longer stored.
- [ ] Apply the identical change to both mirrors, differing only by agent-role swaps.

### Workstream 5 — Self-test fixture (payload)

- [ ] Add a `runSelfTest` fixture that materializes a small series through the corrected write
      path and drives at least one leaf transition end-to-end without error.
- [ ] Negative case: a `transitionSeriesLeaf` whose guard fails leaves `state.yaml`
      byte-unchanged and exits non-zero.
- [ ] Negative case: an `advanceSeriesLeafForApprovalRoot` whose pre-write guard fails leaves
      `state.yaml` byte-unchanged.
- [ ] Multi-commit case: a freshly materialized series passes `assertSeriesMatchesPhysical` when
      leaves are added across more than one commit (pin `GIT_AUTHOR_DATE` per the existing
      `createFixtureRepo` pattern, lines 682-690).
- [ ] Legacy-parse case: a `state.yaml` carrying per-leaf `created` still parses under the
      loosened `parseSeriesLeaf`.

### Workstream 6 — Mirror parity and verification

- [ ] Apply the `lifecycle.ts` change to both payload mirrors and confirm they remain
      byte-identical (57449-byte baseline will change; re-confirm equality after edit).
- [ ] Run the payload self-test (`bun <payload>/issues/.scripts/lifecycle.ts --self-test`) in
      each mirror.
- [ ] Confirm `bun run hooks:typecheck` passes for the script change.
- [ ] Apply the `consult-issue` SKILL.md edit to both mirrors; confirm they differ only by
      agent-role swaps.
- [ ] Preservation: existing single-issue transitions, the approval-advance path, worktree
      control-root resolution, and `findSeriesLeavesByPhase` discovery must not regress.

## Acceptance Criteria

- A freshly materialized series passes `assertSeriesMatchesPhysical` with no manual
  reconciliation, including when leaves are added across more than one commit.
- A `transitionSeriesLeaf` whose consistency guard fails leaves `state.yaml` byte-unchanged and
  exits non-zero (no half-mutation, no phantom advance). This is the reproduction under test.
- `advanceSeriesLeafForApprovalRoot` carries the same pre-write structural guard and leaves
  `state.yaml` byte-unchanged on guard failure (covered-by-same-invariant + B3 fallout).
- The write path and validator share one derivation for leaf identity and store no per-leaf
  `created`; neither field is set from a caller value the validator then recomputes differently.
- Legacy `state.yaml` files carrying per-leaf `created` still parse under the loosened parser.
- The fix is applied to the `init-issues` lifecycle payload in both `.claude` and `.codex`, the
  two payloads remain byte-identical, and the `consult-issue` materialization instructions in
  both mirrors state the canonical contract and the reordered materialization.
- A lifecycle self-test materializes a series and drives at least one leaf transition end-to-end
  without error, with negative atomicity and multi-commit cases.

## Done Means

The shipped `init-issues` payload makes every newly materialized series canonical by
construction and refuses a bad transition atomically on both durable series write paths, both
mirrors are byte-identical, the `consult-issue` instructions match the new contract and ordering,
and the script's own self-test proves it.

## Grounding Anchors

- `issues/.scripts/lifecycle.ts` (`SeriesLeafState`, `parseSeriesLeaf`, `seriesStateToYamlMap`,
  `markerSlugToLeaf`, `collectPhysicalArtifacts`, `createdFor`, `assertSeriesMatchesPhysical`,
  `createIssueState`, `createSeriesState`, `transitionSeriesLeaf`,
  `advanceSeriesLeafForApprovalRoot`, `findSeriesLeavesByPhase`, `runSelfTest`, CLI
  `transition series` path)
- `issues/.scripts/classify-merged-issue-roots.ts` (sole other series-state consumer)
- `issues/config.yaml`
- `issues/open/extension-system/state.yaml` and `issues/open/extension-system/SERIES.md`
  (reproduction case)
- `.claude/docs/framework-overview.md` (control-root authoritative state-writer designation)
- `.claude/docs/reference-index.md` (payload byte-identity + self-test contract)
- `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`
- `C:/Users/ijura/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`
- `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

## Doc/Code Tensions

- Seed recommended direction says "have the write path derive each leaf's `created` per leaf
  from `createdFor`." Live code shows `createdFor` (lifecycle.ts:107-115) reads
  `git log --diff-filter=A`, which requires the artifact to be **committed**, while the
  materialization sub-flow calls the write path before the artifacts exist or are committed. The
  literal recommendation is infeasible at the call site without reordering plus a materialization
  commit — resolved by B3 (remove the stored field), confirmed against the live consumer scan.
- Seed treats per-leaf `created` as a field to preserve and re-derive. Live consumer scan
  (`classify-merged-issue-roots.ts:274-328`) reads only `leafState.phase`; no code reads per-leaf
  `created`. The stored value is a redundant denormalization of git history — the basis for B3.
- `parseSeriesLeaf` (lifecycle.ts:162) currently **requires** per-leaf `created`
  (`asString(record.created, ...)`); it is not yet tolerant. B3 requires loosening it so legacy
  files parse and the `created`-less read-back self-validate succeeds. Confirmed this turn.
- Confirmed: `assertSeriesMatchesPhysical` keys on the bare slug via `markerSlugToLeaf`, and the
  live `extension-system` keys are bare slugs (hand-reconciled), matching the canonical-form
  claim.
- Confirmed: `.claude/docs/framework-overview.md` names the primary checkout as the lifecycle
  control root for authoritative `issues/open/**` writes, and `.claude/docs/reference-index.md`
  records the `init-issues` payload byte-identity + self-test contract — grounding the
  script-owned (Fork D) decision and the byte-identical mirror requirement.

## Addendum Log

- Imported from seed `issues/open/series-state-integrity.md`; translated to canonical planning
  brief, grounded against the live lifecycle script and live `extension-system` state, and framed
  the per-leaf `created` infeasibility and redundancy as Fork B.
- Planning synthesis: merged both consultant independent positions and both rebuttal rounds into
  one decision brief. All four forks resolved (A derive, B/B3 remove, C validate-before-write on
  both writers, D script-owned). Folded in Claude's `createSeriesState` signature correction
  (keep series-level `created`), the approval-path guard as B3 fallout, the reproduction-vs-
  invariant framing for the atomicity criterion, the `SERIES.md`-before-write ordering, and the
  newly grounded parser-strictness finding (line 162 currently requires `created`). No decision
  fork remains; phase awaits approval to begin implementation planning.
