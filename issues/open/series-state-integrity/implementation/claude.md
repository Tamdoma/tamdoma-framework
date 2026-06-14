# Position

The planning decision is settled (Forks A derive, B3 remove per-leaf `created`, C
validate-before-write on both series writers, D script-owned). This implementation position is
about *execution order and concrete edit mechanics*, because the four forks are not
independent edits — there is a hard dependency between them that, if ignored, produces a fix
that throws at the very call site it is meant to repair.

The load-bearing execution fact: inside `assertSeriesMatchesPhysical`, the **only** git-dependent
operation is the per-leaf `created` comparison `leafState.created === createdFor(artifact.repoPath, execRoot)` (issues/.scripts/lifecycle.ts:409). Everything else in that
validator — `parseSeriesRows` reading `SERIES.md`, `collectPhysicalArtifacts` walking the tree,
the leaf-key set comparison, the per-row artifact-path and marker-slug checks — is pure
filesystem work (issues/.scripts/lifecycle.ts:389-411). `createdFor` runs
`git log --diff-filter=A` and **requires the artifact to be committed**
(issues/.scripts/lifecycle.ts:107-115).

That single line is why the seed's literal "derive each leaf's `created`" is infeasible and why
B3 exists. But it has a second, under-stated consequence that governs this implementation:
**once B3 deletes line 409, `assertSeriesMatchesPhysical` becomes a pure filesystem check that
can run against freshly written, uncommitted artifacts.** That is precisely the property Fork A
(self-validate inside `createSeriesState` at materialization time) and the Fork C approval-path
guard both depend on. So B3 is not a peer edit — it is the *precondition* that makes A's
self-validate and C's approval-path guard safe. Sequence the work B3 → A → C, not in fork order.

This is also why the existing approval-path tests pass with an untracked sibling leaf today: the
approval path deliberately does **not** call `assertSeriesMatchesPhysical`
(issues/.scripts/lifecycle.ts:512-537), it only resolves the single target artifact via
`resolveSeriesLeafArtifact` (issues/.scripts/lifecycle.ts:519), because the validator's
`createdFor` would choke on the untracked sibling that `addUntrackedSeriesSibling` plants
(issues/.scripts/lifecycle.ts:621-638, exercised at 810 and 829). Adding the structural guard
to the approval path is only non-regressing **after** B3 removes line 409. If C is applied to
the approval path before B3, the untracked-sibling approval scenario regresses.

Second execution fact the planning brief understates: `createSeriesState` is currently **never
exercised by the self-test**. The fixture writes `state.yaml` directly with `writeFixtureFile`
(issues/.scripts/lifecycle.ts:666), so the series write path under repair has zero coverage
today. Workstream 5 is therefore net-new test construction, not an extension of an existing
case — and two existing assertions read per-leaf `.created`
(issues/.scripts/lifecycle.ts:800, 802) and will fail to compile/run the moment `created` leaves
`SeriesLeafState`. Those two are mandatory edits, not optional.

# Recommended Direction

Execute in five ordered steps, smallest blast radius first, self-test green after each.

1. **B3 — schema + validator + parser (the enabling step).**
   - Reduce `SeriesLeafState` to `{ phase }` (issues/.scripts/lifecycle.ts:35-39).
   - `seriesStateToYamlMap`: emit `{ phase: leafState.phase }` per leaf, drop `created`
     (issues/.scripts/lifecycle.ts:295).
   - `parseSeriesLeaf`: parse only `phase`; ignore any `created` key if present so legacy
     `state.yaml` files still parse (issues/.scripts/lifecycle.ts:158-164). Do not read it into
     the type.
   - `assertSeriesMatchesPhysical`: delete the line-409 `created` comparison; keep the
     leaf-key-set assert (398), the `SERIES.md`-row presence check (402), the artifact-path
     equality (405), and the marker-slug check (408).
   - Drop `created: current.created` from the `nextState` leaf literals in both
     `transitionSeriesLeaf` (issues/.scripts/lifecycle.ts:505) and
     `advanceSeriesLeafForApprovalRoot` (issues/.scripts/lifecycle.ts:531).
   - Confirm `createdFor` itself stays (still exported, still self-tested at 771-772, just no
     longer called by the series validator) and that `SeriesState.created` /
     `IssueState.created` are untouched (issues/.scripts/lifecycle.ts:43, 31).

2. **A — canonical leaf identity in `createSeriesState`.**
   - Change the signature to `createSeriesState(execRoot, series, created, seedPath?)` — drop
     only `leaves: string[]` (issues/.scripts/lifecycle.ts:472).
   - Derive the leaf set inside the function: `collectPhysicalArtifacts(execRoot, seriesRoot,
     artifacts)` then build `leaves` as `Object.fromEntries(artifacts.map(a => [a.leaf, { phase:
     'P-draft' }]))`, reusing the exact path the validator uses
     (issues/.scripts/lifecycle.ts:345-361).
   - Replace the round-trip-only self-assert (issues/.scripts/lifecycle.ts:485) with
     `assertSeriesMatchesPhysical(execRoot, config, builtState)` before `writeYaml`. `config` is
     already in scope via `readConfig` at the top of the function
     (issues/.scripts/lifecycle.ts:473).

3. **C — validate-before-write on `transitionSeriesLeaf`.**
   - Move `assertSeriesMatchesPhysical(execRoot, config, nextState)` to run against the in-memory
     `nextState` **before** `writeYaml` (issues/.scripts/lifecycle.ts:508-509). On a throw,
     `state.yaml` is byte-unchanged and the CLI `transition series` path never reaches
     `commitCheckpoint` (issues/.scripts/lifecycle.ts:928-931), killing the phantom advance.

4. **C — same guard on the approval path.**
   - In `advanceSeriesLeafForApprovalRoot`, insert
     `assertSeriesMatchesPhysical(execRoot, config, nextState)` after building `nextState` and
     before `writeYaml`, and delete the now-dead post-write `created` self-check
     (issues/.scripts/lifecycle.ts:534-536). Keep the existing `resolveSeriesLeafArtifact` target
     guard (519) and the idempotent `current.phase === to` early return (523).

5. **Self-test + materialization instructions + mirror parity.**
   - Self-test: add a fixture that writes `SERIES.md` + leaf artifacts, **calls
     `createSeriesState`** through the corrected path, and drives one `transitionSeriesLeaf`
     end-to-end. Rewrite the two `.created`-reading assertions (800, 802). Add the negative,
     multi-commit, and legacy-parse cases below.
   - `consult-issue` materialization sub-flow (both SKILL.md mirrors): reorder so the series
     root, `SERIES.md`, and every leaf folder/file are written **before** `createSeriesState`,
     and update the call site to the new no-leaf-array signature.
   - Apply every code edit to both `init-issues` payload mirrors and re-confirm byte-identity.

## Concrete test mechanics (Workstream 5)

- **Positive materialization:** in a fixture repo, lay down `SERIES.md` + two leaf artifacts,
  call `createSeriesState(root, series, created)` (no leaf array), then
  `transitionSeriesLeaf(... 'P-draft' → 'P-synth')`; assert the written phase and that the leaf
  keys equal the derived bare slugs.
- **Atomicity negative (the reproduction under test):** snapshot `state.yaml` bytes, then plant a
  physical leaf artifact that is absent from `state.yaml`'s leaves so `stateKeys !== artifactKeys`
  (issues/.scripts/lifecycle.ts:396-398); `assertThrows(() => transitionSeriesLeaf(...), 'Series
  materialized leaves mismatch')` and assert the post-throw bytes equal the snapshot.
- **Approval negative:** same byte-snapshot technique against `advanceSeriesLeafForApprovalRoot`
  with an induced structural mismatch; assert throw + byte-unchanged.
- **Multi-commit:** materialize, commit, then add a second leaf artifact in a *separate* commit
  (pin `GIT_AUTHOR_DATE`/`GIT_COMMITTER_DATE` exactly as `createFixtureRepo` does,
  issues/.scripts/lifecycle.ts:682-690) and assert `assertSeriesMatchesPhysical` passes — this is
  the original drift reproduction and must not be dropped.
- **Legacy parse:** feed `parseSeriesState` a `state.yaml` that still carries per-leaf `created`
  and assert it parses to `{ phase }` leaves without throwing. The current fixture string at
  issues/.scripts/lifecycle.ts:666 is exactly such input — keep one copy as this case.

# Risks

- **Verification surface for the payload mirror.** `bun run hooks:typecheck` runs against this
  project's tsconfig, not the standalone `init-issues` payload file, so it will not type-check the
  thing we actually ship. The real proof for the payload is `bun <payload>/issues/.scripts/lifecycle.ts --self-test` (Bun type-checks at run via the self-test) plus a standalone
  `bunx tsc --noEmit --skipLibCheck` on the payload file. This needs confirming before we claim
  "typecheck passes" — naming the project hooks alone would be a false green. (Open item for the
  implementation synthesis.)
- **Editing the wrong copy.** Scope excludes re-syncing this project's
  `issues/.scripts/lifecycle.ts`. The edits land in the two payload mirrors and the two SKILL.md
  mirrors only. Using the project copy as a scratch harness and reverting is acceptable; shipping
  a changed project copy is not.
- **Byte-identity drift between mirrors.** Hand-editing both copies invites divergence. Edit one,
  copy the file wholesale to the other, then verify equality with a hash/`Compare-Object`, not by
  eye. The 57449-byte baseline will change; re-establish the new baseline after the edit.
- **`createSeriesState` re-reading what it just derived.** The self-validate re-reads `SERIES.md`
  and re-collects artifacts it already used to derive leaves — mild redundancy, but it is what
  catches a `SERIES.md` whose rows disagree with the physical tree at birth, so it earns its cost.
- **CRLF on Windows.** `formatYaml` normalizes to `\n` (issues/.scripts/lifecycle.ts:282), so the
  byte-unchanged assertions compare LF content; reading with `'utf8'` preserves what was written.
  Snapshot and compare the exact bytes `writeYaml` produced to avoid a CRLF false-negative.

# Simpler Alternative

A genuinely cheaper variant: have `createSeriesState` derive leaves and **trust** them, skipping
the internal `assertSeriesMatchesPhysical` self-validate (keep the round-trip self-assert instead).
It is less code and still fixes the leaf-identity mismatch because the keys now come from the same
`markerSlugToLeaf` source the validator uses. I recommend **against** it: the real assert is the
only thing that cross-checks `SERIES.md` rows against the physical tree at materialization, so a
malformed `SERIES.md` would otherwise produce a series that is born inconsistent and only fails on
the *next* operation — which is the exact failure shape this issue exists to end. The cost is one
filesystem re-read; keep the real assert.

A second, legitimate scope-trim: ship only the positive + atomicity-negative self-test cases and
defer multi-commit and legacy-parse. Reject this too — multi-commit *is* the original drift
reproduction and legacy-parse is the only guard that the loosened parser stays backward
compatible; dropping either removes the proof that the headline defect is fixed.

# Checklist

- [ ] B3 first: `SeriesLeafState` → `{ phase }` (35-39); `seriesStateToYamlMap` emits `{ phase }`
      (295); `parseSeriesLeaf` ignores `created` (158-164); delete validator line 409; drop
      `created` from both `nextState` leaf literals (505, 531).
- [ ] Confirm `SeriesState.created` / `IssueState.created` and `createdFor` itself untouched.
- [ ] A: new `createSeriesState(execRoot, series, created, seedPath?)`; derive leaves via
      `collectPhysicalArtifacts` + `markerSlugToLeaf`; replace round-trip assert (485) with
      `assertSeriesMatchesPhysical` before write.
- [ ] C: reorder `transitionSeriesLeaf` to validate `nextState` before `writeYaml` (508-509).
- [ ] C: add pre-write `assertSeriesMatchesPhysical` to `advanceSeriesLeafForApprovalRoot`;
      delete dead post-write `created` self-check (534-536).
- [ ] Rewrite the two per-leaf `.created` self-test assertions (800, 802).
- [ ] Add self-test: positive materialization through `createSeriesState`; atomicity negative
      (byte-unchanged); approval negative (byte-unchanged); multi-commit; legacy-parse.
- [ ] Reorder both `consult-issue` SKILL.md materialization sub-flows (SERIES.md + leaves before
      `createSeriesState`); update call site to no-leaf-array signature; state the canonical
      contract; keep mirrors role-swap-only.
- [ ] Apply all code edits to both `init-issues` payload mirrors; verify byte-identity by hash.
- [ ] Verify: run the payload self-test in each mirror; resolve the payload typecheck surface
      (not `hooks:typecheck`); confirm `findSeriesLeavesByPhase`, single-issue transitions, the
      approval path, and worktree control-root resolution do not regress.

## Rebuttal Addendum

Codex and I converge on the same execution: payload-first contract fix in both `init-issues`
mirrors plus both `consult-issue` SKILL.md mirrors, project copy out of scope; the four-part fix
(derive leaves, remove per-leaf `created` via B3, validate-before-write on both series writers,
script-owned); and the same protected signature `createSeriesState(execRoot, series, created,
seedPath?)`. No fork flips. What follows is one concession where Codex's grounding beats mine, one
ordering correction against Codex's written recipe, and two reinforcements — all measured against
the same live script.

**1. Concession — Codex is right that `createSeriesState` is already self-tested; my independent
position was factually wrong.** I wrote that `createSeriesState` "is currently never exercised by
the self-test" with "zero coverage today." Grounding refutes me: `runSelfTest` calls it four times
(issues/.scripts/lifecycle.ts:874, 878, 879) and asserts against the written state (876, 877, 881).
Authorship is not evidence, so I withdraw that claim. Codex's framing is the correct one: Workstream
5 is not net-new construction against an empty surface, it is **migration of existing coverage that
the fix breaks**. Concretely, two existing assertions break and must be rewritten, not added to:
 - The current positive call `createSeriesState(fixture.root, 'new-series', ['alpha', 'beta'],
   fixture.created)` (issues/.scripts/lifecycle.ts:874) passes **no** `SERIES.md` or marker
   artifacts. The moment Fork A makes `createSeriesState` self-validate via
   `assertSeriesMatchesPhysical`, that call reads a missing `SERIES.md`
   (issues/.scripts/lifecycle.ts:392) and throws. This lane must be replaced with a real series
   root + `SERIES.md` + marker artifacts before the call — exactly Codex's step 4.
 - The assertion `createdSeries.leaves.beta.created === fixture.created`
   (issues/.scripts/lifecycle.ts:876) reads a per-leaf `.created` that B3 deletes from
   `SeriesLeafState`; it stops compiling. This is the real breakage line — my independent
   position cited 800/802, which is wrong; the live read is 876.
 This correction lives here in the rebuttal, not as a rewrite of my `# Position`, so the rebuttal
 round is not reset; synthesis should carry Codex's "migrate existing coverage" framing and the
 corrected line number.

**2. Ordering correction against Codex's written recipe — the validator-409 deletion is missing
from Codex's numbered steps, and that is the one sequencing hazard that matters.** Codex's checklist
contains "Remove the per-leaf `createdFor` comparison from `assertSeriesMatchesPhysical`," so we
agree on the edit set. But Codex's **ordered** Recommended Direction scatters it out of the steps:
step 1 is "change `SeriesLeafState` to carry only `phase`, make `parseSeriesLeaf` ignore legacy
`created`, change `seriesStateToYamlMap` to emit `{phase}`" — with no mention of validator line 409
— and step 2 immediately makes `createSeriesState` call `assertSeriesMatchesPhysical` before write.
Executed literally, step 1 removes `created` from the type while line 409 still reads
`leafState.created === createdFor(artifact.repoPath, execRoot)`
(issues/.scripts/lifecycle.ts:409), which (a) no longer type-checks against the reduced
`SeriesLeafState` and (b) if forced through, calls `createdFor` — a `git log --diff-filter=A`
lookup that requires a committed artifact (issues/.scripts/lifecycle.ts:107-115) — against the
uncommitted artifacts step 2 just laid down. So step 1 does not compile and step 2 throws. The
load-bearing fact from my `# Position` is the correction: line 409 is the **only** git-dependent op
in `assertSeriesMatchesPhysical`, so its deletion is not a free-floating checklist item, it is the
enabling half of B3 that must land **in the same step that reduces the type and before any
self-validate**. Synthesis should make the order explicit — B3 (type + parser + writer + **line
409**) → A (self-validate) → C (approval-path guard) — rather than leave a numbered recipe whose
step 1 breaks the build.

**3. Reinforcement — the approval-path guard is non-regressing only after line 409 is gone, for a
reason Codex's position does not state.** Codex's step 3 reorders both durable writers and gives
`advanceSeriesLeafForApprovalRoot` the pre-write `assertSeriesMatchesPhysical`. Correct, and I agree
it ships in the core fix as B3 fallout (it kills the dead post-write `created` self-check at
issues/.scripts/lifecycle.ts:536). But Codex does not note **why** the approval path deliberately
avoids the full validator today: the existing self-test plants an untracked sibling leaf via
`addUntrackedSeriesSibling`, and the approval path validates only the single target artifact through
`resolveSeriesLeafArtifact` (issues/.scripts/lifecycle.ts:519) precisely because the full validator's
`createdFor` would choke on that untracked sibling. Add the full guard to the approval path **before**
line 409 is removed and that untracked-sibling approval scenario regresses. So the regression is real
but order-gated — which is the same ordering point as #2, now with a concrete failing test attached.
This is reinforcement, not disagreement: Codex's edit is right, its ordering needs the same fix as #2.

**4. Reinforcement — Codex's catch on the inherited planning checklist is valid and I adopt it.**
Codex flags that one Workstream 4 line shortens the call too far. Grounding the inherited brief
confirms it: `planning/plan.md:280` writes the SKILL.md call form as `createSeriesState(execRoot,
series, <resolved-report-path>)`, which positionally passes the report path as `created` and drops
the real `created` argument. That is the exact over-prune both of us guard against. The SKILL.md
mirrors must use `createSeriesState(execRoot, series, created, <resolved-report-path>)`; synthesis
should fix the inherited checklist line so the defect does not propagate into the mirrors.

**5. Minor concession — keep Codex's post-write read-back in addition to the pre-write validate.**
My step 2 said "replace the round-trip self-assert (485) with `assertSeriesMatchesPhysical`." Codex
keeps a small read-back assertion (series identity, phase shape, top-level `created`, `seed_path`)
**and** adds the pre-write structural validate. That is mildly more robust than my replace: the
pre-write `assertSeriesMatchesPhysical` catches a `SERIES.md`/physical mismatch at birth, while the
post-write parse-and-assert still catches serialization/write drift the in-memory check cannot see.
I adopt Codex's "both," not my "replace."

Convergence with no remaining gap: we independently raised the same payload-typecheck open item
(`bun run hooks:typecheck` is repo-rooted, not the standalone payload — the real proof is the
payload `--self-test` plus a standalone `tsc --noEmit`), the same byte-identity rule for the payload
mirrors and role-swap-only rule for the SKILL.md mirrors, and the same rejection of the
move-the-assert-and-stop simpler alternative. No fork remains for the user; the only items for
synthesis are framing precision — make the B3→A→C order explicit (including line 409 in the enabling
step), carry Codex's "migrate existing self-test coverage" framing with the corrected line 876, and
fix the inherited Workstream 4 call form to keep `created`.

## Addendum Log

- Initial independent implementation position. Grounded against the live lifecycle script:
  established that validator line 409 is the sole git-dependent check, making B3 the precondition
  that unlocks Fork A's self-validate and Fork C's approval-path guard against uncommitted
  materialization artifacts; flagged that `createSeriesState` has no current self-test coverage
  and that self-test lines 800/802 must be rewritten under B3; raised the payload-mirror
  typecheck surface as an open verification item.
- Rebuttal addendum against Codex's independent implementation position. Re-grounded the
  self-test region: conceded my "zero coverage" claim was wrong — `createSeriesState` is
  exercised at lifecycle.ts:874-881 and the breaking per-leaf `.created` read is line 876, not
  800/802; adopted Codex's "migrate existing coverage" framing. Corrected Codex's ordered recipe:
  the validator line-409 deletion is in Codex's checklist but missing from its numbered steps,
  so step 1 fails to compile and step 2 self-validates against a still-git-dependent validator —
  the deletion must land in the enabling B3 step, fixing the order to B3→A→C. Reinforced the
  approval-path guard as non-regressing only after line 409 is removed (untracked-sibling
  scenario) and adopted Codex's catch that planning/plan.md:280 drops the `created` argument.
  No fork remains.
