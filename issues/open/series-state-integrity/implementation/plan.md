# Implementation Brief

Seed: `issues/open/series-state-integrity.md`
Issue root: `issues/open/series-state-integrity/`

## Inherited Intent Snapshot

Requested change: Implement the planning decision for the series lifecycle state contract —
canonical-by-construction series state and validate-before-commit transitions — in the shared
`init-issues` lifecycle payload (both mirrors) and the `consult-issue` materialization
instructions (both mirrors).

Execution outcome sought: Newly materialized series are canonical by construction; a failed
guard never half-mutates `state.yaml`; both payload mirrors stay byte-identical; the
materialization instructions match the new contract; the script self-test proves it.

Why this implementation matters now: The defect ships to every initialized project via
`init-issues`; until the payload is corrected, every new series can be born inconsistent and
every failed transition can phantom-advance a leaf.

Constraints and exclusions: Systemic only. Do not re-sync this project's copy, do not
reconcile already-materialized state, do not change marker/index formats, do not weaken the
validator. Keep `.claude` and `.codex` copies differing only by agent-role swaps.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse,
reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Implementation begins only after this brief is approved execution-ready
(`I-synth` → `I-ready`).

## Implementation Scope

The four-part fix lands on two systemic surfaces, both mirrored:

- The `init-issues` lifecycle payload, both mirrors (byte-identical):
  - `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`
  - `C:/Users/ijura/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`
  - Functions touched: `SeriesLeafState` / `parseSeriesLeaf` / `seriesStateToYamlMap`
    (schema + serialization), `assertSeriesMatchesPhysical` (validator), `createSeriesState`
    (series write path), `transitionSeriesLeaf` and `advanceSeriesLeafForApprovalRoot`
    (durable phase writers), and `runSelfTest` (regression lane).
- The `consult-issue` materialization instructions, both mirrors (role-swap-only):
  - `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`
  - `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`
  - The `### Complex Series Issue Materialization Sub-Flow` ordering and `createSeriesState`
    call site.

The project-local `issues/.scripts/lifecycle.ts` is the live reference surface (byte-identical
to the payloads today) and may be used as a scratch harness, but a changed project copy must not
ship.

## Non-Goals

Inherited from planning: project-copy resync, already-materialized `state.yaml` reconciliation,
empty-leftover-dir cleanup, marker/index (`SERIES.md`) format changes, and the single-issue
write path (`createIssueState`). The series-level and issue-level `created` fields stay; only the
per-leaf copy is removed.

## Deliverables

- Corrected `lifecycle.ts` in both `init-issues` payload mirrors, byte-identical, implementing
  Forks A (derive leaf identity), B3 (remove per-leaf `created`), and C (validate-before-write on
  both durable series writers).
- A migrated `runSelfTest` lane proving the new contract: positive materialization through
  `createSeriesState`, atomicity-negative for both writers (byte-unchanged on failed guard),
  multi-commit (the original drift reproduction), and legacy-parse.
- Corrected `consult-issue` SKILL.md in both mirrors: materialization writes `SERIES.md` and all
  leaf artifacts before `createSeriesState`, calls it with the new no-leaf-array signature that
  keeps `created`, and states the canonical contract the script now enforces.

## Complexity Posture

Net reduction, not addition. B3 removes a field, its serialization, its parse requirement, and a
caller-controlled duplicate of git history. Fork A removes a caller parameter. Fork C reorders
existing calls. The only new code is test coverage and one shared pre-write guard call on the
approval path that replaces a now-dead post-write check.

## Risks

- **Payload typecheck surface.** `bun run hooks:typecheck` runs against this project's tsconfig,
  not the standalone payload file, so it does not type-check the artifact we ship. Primary proof
  is `bun <payload>/issues/.scripts/lifecycle.ts --self-test` (Bun type-checks at run) in each
  mirror, plus a standalone `bunx tsc --noEmit --skipLibCheck` on the payload file. Naming the
  project hooks alone is a false green.
- **Editing the wrong copy.** Scope excludes re-syncing the project copy. Edits land only in the
  two payload mirrors and the two SKILL.md mirrors.
- **Mirror byte-drift.** Hand-editing both payload copies invites divergence. Edit one, copy the
  whole file to the other, then verify equality by hash / `Compare-Object`, not by eye. The
  57449-byte baseline changes; re-establish the new baseline after the edit.
- **Validate-against-nonexistent-files.** Once `createSeriesState` self-validates,
  `assertSeriesMatchesPhysical` reads `SERIES.md` (`issues/.scripts/lifecycle.ts:392`) and scans
  artifacts (`:395`), so both must exist before the call — in the materialization sub-flow and in
  the self-test fixture.
- **CRLF on Windows.** `formatYaml` normalizes to `\n` (`issues/.scripts/lifecycle.ts:282`);
  byte-unchanged assertions must snapshot and compare the exact bytes `writeYaml` produced, read
  with `'utf8'`, to avoid a CRLF false-negative.

## Ordered Execution Structure

The four forks are not independent edits. The validator's per-leaf `created` comparison
(`issues/.scripts/lifecycle.ts:409`) is the **sole** git-dependent operation in
`assertSeriesMatchesPhysical`; every other check is pure filesystem work. Removing line 409 is
therefore the precondition that turns the validator into a filesystem-and-`SERIES.md` check that
can safely run against freshly written, uncommitted artifacts — which is exactly what Fork A's
self-validate and Fork C's approval-path guard require. **The line-409 deletion belongs inside
the enabling B3 step, before any self-validate is introduced.** Execute B3 → A → C.

### Step 1 — B3: schema + serializer + parser + validator (the enabling step)

- Reduce `SeriesLeafState` to `{ phase }` (`issues/.scripts/lifecycle.ts:35-39`).
- `seriesStateToYamlMap`: emit each leaf as `{ phase: leafState.phase }`, drop `created`
  (`:295`).
- `parseSeriesLeaf`: parse only `phase`; make `created` optional/ignored so legacy `state.yaml`
  files still parse and the `created`-less read-back self-validate succeeds (`:158-164`,
  currently `asString(record.created, ...)` at `:162`).
- **Delete the line-409 per-leaf `created` comparison** in `assertSeriesMatchesPhysical`; keep
  the leaf-key-set assert (`:398`), the `SERIES.md`-row presence check (`:402`), the
  artifact-path equality (`:405`), and the marker-slug check (`:408`).
- Drop `created: current.created` from the `nextState` leaf literals in both
  `transitionSeriesLeaf` (`:505`) and `advanceSeriesLeafForApprovalRoot` (`:531`).
- Confirm `SeriesState.created` (`:43`), `IssueState.created` (`:31`), and `createdFor`
  (`:107-115`, still exported and self-tested) are untouched.

### Step 2 — A: canonical leaf identity in `createSeriesState`

- Change the signature to `createSeriesState(execRoot, series, created, seedPath?)` — drop only
  the `leaves: string[]` parameter (`issues/.scripts/lifecycle.ts:472`); keep series-level
  `created`.
- Derive the leaf set inside the function from the physical artifacts via the same
  `collectPhysicalArtifacts` + `markerSlugToLeaf` path the validator uses, initializing each
  derived leaf to `{ phase: 'P-draft' }`.
- Add a pre-write `assertSeriesMatchesPhysical(execRoot, config, builtState)` before `writeYaml`
  (`config` is already in scope via `readConfig`, `:473`), **and keep** a small post-write
  read-back assert (series identity, phase shape, top-level `created`, `seed_path`). The pre-write
  validate catches a `SERIES.md`/physical mismatch at birth; the post-write read-back catches
  serialization/write drift the in-memory check cannot see. Keep both — do not replace one with
  the other.

### Step 3 — C: validate-before-write on `transitionSeriesLeaf`

- Move `assertSeriesMatchesPhysical(execRoot, config, nextState)` to run against the in-memory
  `nextState` **before** `writeYaml` (`issues/.scripts/lifecycle.ts:508-509`). On a throw,
  `state.yaml` is byte-unchanged and the CLI `transition series` path never reaches
  `commitCheckpoint` (`:931`) — killing the phantom advance. This is the reproduction under test.

### Step 4 — C: same guard on the approval path

- In `advanceSeriesLeafForApprovalRoot`, insert
  `assertSeriesMatchesPhysical(execRoot, config, nextState)` after building `nextState` and
  before `writeYaml`, and delete the now-dead post-write `created` self-check (`:534-536`). Keep
  the existing `resolveSeriesLeafArtifact` target guard (`:519`) and the idempotent
  `current.phase === to` early return. This change is non-regressing **only after** Step 1 removes
  line 409: the existing approval self-test plants an untracked sibling via
  `addUntrackedSeriesSibling`, and the full validator's `createdFor` would choke on that untracked
  sibling if line 409 were still present.

### Step 5 — Self-test migration + materialization instructions + mirror parity

- **Self-test is migration, not net-new.** `createSeriesState` is already exercised at
  `issues/.scripts/lifecycle.ts:874-881`. Two existing lanes break under the fix and must be
  rewritten:
  - The positive call `createSeriesState(fixture.root, 'new-series', ['alpha', 'beta'],
    fixture.created)` (`:874`) passes no `SERIES.md` or marker artifacts; once Fork A
    self-validates it reads a missing `SERIES.md` (`:392`) and throws. Replace this lane with a
    real series root + `SERIES.md` + marker artifacts laid down before the call.
  - The assertion `createdSeries.leaves.beta.created === fixture.created` (`:876`) reads a
    per-leaf `.created` that B3 deletes from `SeriesLeafState`; it stops compiling. Rewrite to
    assert phase shape and derived leaf keys instead. (The `seeded-series` lane at `:879-881`
    similarly needs artifacts before the call but keeps its `seed_path` assertion.)
- Add the new cases: atomicity-negative for `transitionSeriesLeaf` (byte-snapshot, induced
  `stateKeys !== artifactKeys` mismatch, assert throw + bytes unchanged), atomicity-negative for
  `advanceSeriesLeafForApprovalRoot`, multi-commit (add a second leaf in a separate commit,
  pinning `GIT_AUTHOR_DATE`/`GIT_COMMITTER_DATE` per `createFixtureRepo`, `:682-690`, and assert
  the validator passes — the original drift reproduction), and legacy-parse (feed a `state.yaml`
  carrying per-leaf `created` and assert it parses to `{ phase }` leaves without throwing).
- **Materialization sub-flow (both SKILL.md mirrors):** reorder so the series root, `SERIES.md`,
  and every leaf folder/file are written **before** `createSeriesState`. Update the call site to
  `createSeriesState(execRoot, series, created, <resolved-report-path>)` — keeping the `created`
  argument. **The inherited planning checklist line (`planning/plan.md:280`) writes this as
  `createSeriesState(execRoot, series, <resolved-report-path>)`, which positionally passes the
  report path as `created` and drops the real argument; do not propagate that form into the
  mirrors.** State that leaf identity is derived from the artifacts and no per-leaf `created` is
  stored.
- Apply every code edit to both payload mirrors and re-confirm byte-identity by hash.

## Review Addendum

None active. Both implementation consultants converged across one rebuttal round with no
surviving fork; the synthesis folded in three framing corrections (explicit B3→A→C with line 409
inside B3; "migrate existing self-test coverage" with the corrected breaking line 876; the kept
`created` argument in the SKILL.md call form). This section is the repair-checklist source of
truth once checking begins.

## Regression Checklist

- [ ] B3: `SeriesLeafState` → `{ phase }` (`:35-39`); `seriesStateToYamlMap` emits `{ phase }`
      (`:295`); `parseSeriesLeaf` ignores `created` (`:158-164`); delete validator line 409; drop
      `created` from both `nextState` leaf literals (`:505`, `:531`).
- [ ] Confirm `SeriesState.created`, `IssueState.created`, and `createdFor` untouched.
- [ ] A: `createSeriesState(execRoot, series, created, seedPath?)`; derive leaves via
      `collectPhysicalArtifacts` + `markerSlugToLeaf`; pre-write `assertSeriesMatchesPhysical`
      plus a kept post-write read-back assert.
- [ ] C: `transitionSeriesLeaf` validates `nextState` before `writeYaml` (`:508-509`).
- [ ] C: `advanceSeriesLeafForApprovalRoot` gets the pre-write guard; dead post-write `created`
      self-check removed (`:534-536`); target guard (`:519`) and idempotent early return kept.
- [ ] Self-test migrated: rewrite the broken `:874` call and `:876` assertion; add positive
      materialization, both atomicity-negatives, multi-commit, and legacy-parse cases.
- [ ] Both SKILL.md mirrors: `SERIES.md` + leaves written before `createSeriesState`; call site
      uses `createSeriesState(execRoot, series, created, <resolved-report-path>)`; canonical
      contract stated; mirrors differ only by role swaps.
- [ ] Both payload mirrors edited and byte-identical by hash.
- [ ] Preservation: `findSeriesLeavesByPhase` discovery, single-issue transitions, the
      approval-advance path, and worktree control-root resolution do not regress.

## Rollout Notes

The corrected payload affects only future `init-issues` runs and future series; already-copied
project scripts and already-materialized series are out of scope. Verification order: run each
payload's `--self-test`, run the standalone payload typecheck (`bunx tsc --noEmit
--skipLibCheck`, not `hooks:typecheck`), confirm payload byte-identity, then diff the two SKILL.md
mirrors for role-swap-only differences.

## Done Means

The shipped `init-issues` payload makes every newly materialized series canonical by
construction and refuses a bad transition atomically on both durable series write paths, both
payload mirrors are byte-identical, the `consult-issue` instructions in both mirrors state the
canonical contract and the reordered materialization (with `created` kept in the call), and the
migrated script self-test proves it.

## Grounding Anchors

- `issues/.scripts/lifecycle.ts` (`SeriesLeafState`, `parseSeriesLeaf`, `seriesStateToYamlMap`,
  `markerSlugToLeaf`, `collectPhysicalArtifacts`, `createdFor`, `assertSeriesMatchesPhysical`,
  `createIssueState`, `createSeriesState`, `transitionSeriesLeaf`,
  `advanceSeriesLeafForApprovalRoot`, `findSeriesLeavesByPhase`, `runSelfTest`)
- `issues/config.yaml`
- `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`
- `C:/Users/ijura/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`
- `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

## Doc/Code Tensions

- Inherited `planning/plan.md:280` writes the SKILL.md call form as
  `createSeriesState(execRoot, series, <resolved-report-path>)`, which positionally drops the
  `created` argument. The corrected form is `createSeriesState(execRoot, series, created,
  <resolved-report-path>)`; the implementation must use the corrected form and not propagate the
  inherited typo. Confirmed against the live signature (`issues/.scripts/lifecycle.ts:472`).
- Both implementation independent positions diverged on whether `createSeriesState` has self-test
  coverage. Confirmed against the live self-test: it is exercised at
  `issues/.scripts/lifecycle.ts:874-881`, and the breaking per-leaf `.created` read is line 876.
  Workstream 5 is migration of existing coverage, not net-new construction.

## Addendum Log

- Placeholder implementation brief created during issue import from
  `issues/open/series-state-integrity.md`.
- Implementation synthesis: merged both implementation independent positions and both rebuttal
  addendums into one execution brief. No fork remained. Locked the B3→A→C execution order with
  the validator line-409 deletion inside the enabling B3 step; carried the "migrate existing
  self-test coverage" framing with the corrected breaking line 876 (not 800/802); kept both the
  pre-write structural validate and the post-write read-back in `createSeriesState`; and fixed the
  inherited Workstream 4 call form so the SKILL.md mirrors keep the `created` argument. Grounded
  against the live lifecycle script (`assertSeriesMatchesPhysical`, `createSeriesState`, both
  durable writers, and `runSelfTest`).
