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
  - The series-state write functions (`createSeriesState`, `transitionSeriesLeaf`), the
    validator (`assertSeriesMatchesPhysical`, `markerSlugToLeaf`, `createdFor`), and the
    write/validate ordering.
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

## Deliverables

- Corrected `lifecycle.ts` in both `init-issues` payload mirrors, byte-identical, with:
  - leaf identity made canonical by construction in the series write path,
  - per-leaf `created` no longer set from a caller value the validator recomputes differently,
  - series transition reordered to validate before the durable write,
  - a self-test fixture that materializes a series and drives one leaf transition end-to-end.
- Corrected `consult-issue` SKILL.md in both mirrors, kept in lockstep, with the
  materialization sub-flow stating the canonical contract and the materialization ordering
  the script now requires.

## Inputs Reviewed

- Seed report `issues/open/series-state-integrity.md`.
- Live lifecycle script `issues/.scripts/lifecycle.ts` (project copy; behaviourally identical
  to the payloads per the seed).
- `issues/config.yaml`.
- Live `extension-system` series state (`issues/open/extension-system/state.yaml`,
  `SERIES.md`) — the reproduction case.
- The only other series-state consumer, `issues/.scripts/classify-merged-issue-roots.ts`.
- `consult-issue` `### Complex Series Issue Materialization Sub-Flow` (in context).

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
   `transition series` path (lines 922-933) calls `transitionSeriesLeaf` then `commitCheckpoint`,
   so a guard failure produces a phantom phase advance with no commit. Repeated failed commands
   silently walk a leaf forward.

4. **Materialization ordering.** The `consult-issue` materialization sub-flow calls
   `createSeriesState` (step 5) **before** the leaf folders/files exist (step 6). Any fix that
   has the write path derive leaf identity from the physical artifacts requires reordering so
   the artifacts exist when `createSeriesState` runs. `createdFor` additionally requires the
   artifact to be **committed** (git first-add), so deriving per-leaf `created` at write time
   is impossible until after a commit — a structural constraint the fix design must respect.

5. **Sibling write path.** `advanceSeriesLeafForApprovalRoot` (lines 512-537) runs its guard
   (`resolveSeriesLeafArtifact`, line 519) **before** the write, so it does not have the
   phantom-advance shape; its post-write assert is a benign write-drift self-check. It does
   not run `assertSeriesMatchesPhysical` at all.

## Decision Framing

Inherited operator-locked decisions (settled, not reopened): systemic-only scope; do not
change marker/index formats; do not weaken the validator; keep both mirrors in lockstep.

Open forks for the consultants to resolve:

- **Fork A — Leaf identity source of truth.** Should `createSeriesState` *derive* each leaf
  key from the physical artifacts via the same `markerSlugToLeaf` path the validator uses
  (no caller keys), or *accept* caller keys and reject any that disagree with that derivation?
  Either must make the output satisfy `assertSeriesMatchesPhysical` by construction.

- **Fork B — Per-leaf `created`.** Three candidate shapes:
  - B1: Keep stored per-leaf `created`, derived from `createdFor` per leaf — requires the
    artifacts committed before the state write (materialization commit, then state write),
    so a freshly materialized-but-uncommitted series cannot pass until committed.
  - B2: Keep a uniform `created` made correct by committing all leaves in one materialization
    commit with a fixed author date — simpler but cannot represent the multi-commit case the
    acceptance criteria require.
  - B3: Stop storing per-leaf `created`; make git the single source and let
    `assertSeriesMatchesPhysical` stop checking a stored value. Removes the drift surface,
    keeps full structural validation, and passes a freshly materialized series with no git
    dependency at materialization time, including the multi-commit case.

- **Fork C — Validate-before-commit.** Reorder `transitionSeriesLeaf` to validate the
  prospective in-memory `nextState` before the durable write; on failure leave `state.yaml`
  byte-unchanged and exit non-zero. (Low controversy.) Decide whether
  `advanceSeriesLeafForApprovalRoot` also needs a full `assertSeriesMatchesPhysical` pre-write
  guard for symmetry.

- **Fork D — Where the guarantee lives.** Make the script own canonical-by-construction so the
  prompt contract stops being load-bearing, versus splitting the guarantee between the script
  and tightened instructions. The seed's stated intent favors script-owned.

## Detailed Checklist

### Workstream 1 — Series write path: canonical leaf identity

- [ ] In `createSeriesState`, stop trusting caller-supplied leaf keys; derive the canonical
      bare-slug leaf set from the physical artifacts under the series root using the same
      `collectPhysicalArtifacts` + `markerSlugToLeaf` path the validator uses.
- [ ] Have `createSeriesState` self-validate its built state via `assertSeriesMatchesPhysical`
      before writing `state.yaml`, replacing the round-trip-only self-assert (line 485).
- [ ] Update the `createSeriesState` signature and all in-script callers (the self-test) to the
      reduced input set (no caller leaf-key array).

### Workstream 2 — Series write path: per-leaf `created`

- [ ] Resolve Fork B, then make the write path and validator share exactly one derivation (or
      one absence) for per-leaf `created`. If B3, drop per-leaf `created` from
      `SeriesLeafState`, `parseSeriesLeaf`, `seriesStateToYamlMap`, `createSeriesState`,
      `transitionSeriesLeaf`, `advanceSeriesLeafForApprovalRoot`, and the `created` check in
      `assertSeriesMatchesPhysical`; keep the parser tolerant of a legacy `created` key so
      existing `state.yaml` files still parse.
- [ ] Confirm the series-level and issue-level `created` fields are untouched (unvalidated
      metadata, out of scope).

### Workstream 3 — Validate before commit

- [ ] Reorder `transitionSeriesLeaf` so `assertSeriesMatchesPhysical(execRoot, config,
      nextState)` runs against the prospective in-memory state **before** `writeYaml`; on
      failure, `state.yaml` is left byte-unchanged and the process exits non-zero.
- [ ] Confirm the CLI `transition series` path no longer commits on a failed guard (no phantom
      advance).
- [ ] Decide and, if chosen, add an `assertSeriesMatchesPhysical` pre-write guard to
      `advanceSeriesLeafForApprovalRoot`.

### Workstream 4 — Materialization instructions (both mirrors)

- [ ] Reorder the `### Complex Series Issue Materialization Sub-Flow` so `SERIES.md` and all
      leaf folders/files are written **before** `createSeriesState` is called.
- [ ] State the canonical contract the script now enforces (leaf keys derived from physical;
      per-leaf `created` per the Fork B decision) so the prompt and script agree.
- [ ] Apply the identical change to both mirrors, differing only by agent-role swaps.

### Workstream 5 — Self-test fixture (payload)

- [ ] Add a `runSelfTest` fixture that materializes a small series through the corrected write
      path and drives at least one leaf transition end-to-end without error.
- [ ] Add a negative case: a transition whose guard fails leaves `state.yaml` byte-unchanged.
- [ ] Add a multi-commit case proving a freshly materialized series passes
      `assertSeriesMatchesPhysical` when leaves are added across more than one commit.

### Workstream 6 — Mirror parity and verification

- [ ] Apply the `lifecycle.ts` change to both payload mirrors and confirm they remain
      byte-identical (57449-byte baseline will change; re-confirm equality after edit).
- [ ] Run the payload self-test (`bun <payload>/issues/.scripts/lifecycle.ts --self-test`) in
      each mirror.
- [ ] Confirm `bun run hooks:typecheck` passes for the script change.
- [ ] Preservation: existing single-issue transitions, the approval-advance path, worktree
      control-root resolution, and `findSeriesLeavesByPhase` discovery must not regress.

## Acceptance Criteria

- A freshly materialized series passes `assertSeriesMatchesPhysical` with no manual
  reconciliation, including when leaves are added across more than one commit.
- A series-leaf transition whose consistency guard fails leaves `state.yaml` byte-unchanged
  and exits non-zero (no half-mutation, no phantom advance).
- The write path and validator share one derivation for leaf identity and one derivation (or
  one deliberate absence) for per-leaf `created`; neither field is set from a caller value the
  validator then recomputes differently.
- The fix is applied to the `init-issues` lifecycle payload in both `.claude` and `.codex`,
  the two payloads remain byte-identical, and the `consult-issue` materialization instructions
  in both mirrors state the canonical contract.
- A lifecycle self-test materializes a series and drives at least one leaf transition
  end-to-end without error.

## Done Means

The shipped `init-issues` payload makes every newly materialized series canonical by
construction and refuses a bad transition atomically, both mirrors are byte-identical, the
`consult-issue` instructions match the new contract, and the script's own self-test proves it.

## Grounding Anchors

- `issues/.scripts/lifecycle.ts` (`createSeriesState`, `transitionSeriesLeaf`,
  `assertSeriesMatchesPhysical`, `markerSlugToLeaf`, `createdFor`, `findSeriesLeavesByPhase`,
  `advanceSeriesLeafForApprovalRoot`, `runSelfTest`)
- `issues/.scripts/classify-merged-issue-roots.ts` (sole other series-state consumer)
- `issues/config.yaml`
- `issues/open/extension-system/state.yaml` and `issues/open/extension-system/SERIES.md`
  (reproduction case)
- `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`
- `C:/Users/ijura/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`
- `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

## Doc/Code Tensions

- Seed recommended direction says "have the write path derive each leaf's `created` per leaf
  from `createdFor`." Live code shows `createdFor` (lifecycle.ts:107-115) reads
  `git log --diff-filter=A`, which requires the artifact to be **committed**, while the
  materialization sub-flow calls the write path before the artifacts exist or are committed.
  The literal recommendation is therefore infeasible at the current call site without
  reordering plus a materialization commit — surfaced as Fork B.
- Seed treats per-leaf `created` as a field to preserve and re-derive. Live consumer scan
  (`classify-merged-issue-roots.ts:274-328`) reads only `leafState.phase`; no code reads
  per-leaf `created`. The stored value is a redundant denormalization of git history — the
  basis for Fork B option B3.
- Confirmed: `assertSeriesMatchesPhysical` keys on the bare slug via `markerSlugToLeaf`, and
  the live `extension-system` keys are bare slugs (hand-reconciled), matching the seed's
  canonical-form claim.

## Addendum Log

- Imported from seed `issues/open/series-state-integrity.md`; translated to canonical planning
  brief, grounded against the live lifecycle script and live `extension-system` state, and
  framed the per-leaf `created` infeasibility and redundancy as Fork B.
