# Brief 4 — subject_identity transport (U4)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lookup-tools-webfetch-u4`

## 1. Goal

Batch handoffs carry resolved subject identity facts — `subject_identity` flows into the emitted handoff for both `create` (from the manifest) and `repair` (from the repairs envelope). Plan decision D5 (emit half). Proves done-criterion 4 together with the render unit.

## 2. Acceptance criteria

- AC1: `HandoffFields` in `batch-size-fit.ts` gains `subject_identity?: unknown`; `batchHandoffJson` includes `subject_identity` in the emitted handoff only when present (absent → key absent, never `subject_identity: undefined`/null).
- AC2: `batch-lane.ts create` reads `manifest.subject_identity` (top-level manifest key) and passes it into `emitHandoffs`; `repair` reads `raw.subject_identity` from `parseRepairsEnvelope` the same way. `EmitOpts` carries the field.
- AC3: A hand-written manifest with `subject_identity` produces handoffs containing it verbatim (create); a repairs envelope with `subject_identity` produces handoffs containing it verbatim (repair). Proven by extending existing tests in `batch-scripts.test.ts` or `batch-size-fit.test.ts` — pick the file with the smallest existing create+repair fixture pattern and extend it; no new test file.
- AC4: `fit` behaves the same (fit renders via `batchHandoffJson` — field flows through `HandoffFields` automatically).
- AC5: `dev-build-astro/subroutines/prep/compute-batch-assignments.md` gains one short note: prep resolves `subject_identity` per lookup subject (name, installed|planned, version|api_revision, links, unavailable) and writes it top-level in the manifest.

## 3. Read-first

- `.claude/skills/_shared/scripts/batch-size-fit.ts` (whole file — `HandoffFields` :35, `batchHandoffJson` :51, `probeFit` :115)
- `.claude/skills/_shared/scripts/batch-lane.ts` (`EmitOpts` :142, `emitHandoffs` :151, `loadDeclaredBatches` :216, `create` :247, `repair` :347)
- `.claude/skills/_shared/scripts/repairs-envelope.ts` (`parseRepairsEnvelope` returns `{envelope, raw}`; extra keys pass through `raw` unchanged — do not add validation)
- `.claude/hooks/tests/batch-scripts.test.ts` and `batch-size-fit.test.ts` (fixture patterns)
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`
- This skill folder's `ponytail.md`

## 4. Change list and interfaces

Owned paths:

- `.claude/skills/_shared/scripts/batch-size-fit.ts` — `HandoffFields.subject_identity?: unknown`; in `batchHandoffJson`, add the key to the emitted handoff object only when `f.subject_identity !== undefined`.
- `.claude/skills/_shared/scripts/batch-lane.ts` — `EmitOpts` inherits it via `HandoffFields`; in `create`, read `loadYaml(mAbs)`'s `subject_identity` (the manifest is already loaded inside `loadDeclaredBatches` — return it from there or re-read; pick the smaller diff) and pass into `emitHandoffs`; in `repair`, pass `raw.subject_identity`.
- `.claude/hooks/tests/batch-scripts.test.ts` or `batch-size-fit.test.ts` — one extended fixture asserting the field lands in the emitted handoff for create and for repair.
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` — the prep note (AC5).

Interface (fixed by plan D5):

```yaml
# top-level handoff field, optional
subject_identity:
  - name: <package or publisher+product>
    resolution: installed | planned
    version: <exact version> | api_revision: <revision>
    links: [<urls>]
    unavailable: [<unresolvable fact keys>]
```

No shape validation in batch-lane/size-fit — upstream boundary (manifest/envelope authors) owns the shape; scripts pass it through verbatim.

## 5. Do-not

- Do not validate `subject_identity` contents — function check is "present or absent", shape is the caller's contract (missing facts return to the owner by design).
- Do not touch `context-build.ts`, `inject-context.ts`, or any SKILL.md — wave-1 owns render and worker text.
- Do not change `validatePartition`, `createBatchItems`, `fitSlot` semantics or CLI signatures — the field rides existing structures.
- Do not modify `parseRepairsEnvelope`'s validation — `raw` pass-through already carries the field.
- Conflicting requirement → return a mismatch with evidence; exception: revised brief from A.

## 6. Ordered steps

1. Extend the test fixture first (red): hand-written manifest + envelope carrying `subject_identity`, assert emitted handoff JSON contains it (AC3).
2. `HandoffFields.subject_identity` + `batchHandoffJson` conditional emit (AC1).
3. Wire `create` (manifest) and `repair` (envelope `raw`) (AC2).
4. Prep doc note (AC5).
5. Run targeted tests + changed-test command.

Advisory size: ~4 files, under ~25 turns.

## 7. Commands

Changed-test command (run inside your worktree):

```bash
AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 && bun run hooks:parity && bun run contracts:verify
```

Plus: `bun test ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/batch-size-fit.test.ts` (whichever you extended).

## 8. Done-when / report

All ACs green, diff confined to owned paths, one commit. Report commit id and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Commit trailer rule: this diff changes an existing file under `tests/` — end the commit message with `Test-Change: <exact path> <added subject_identity emit case; no existing expectation changed>` (brief outcome = criterion 4).
