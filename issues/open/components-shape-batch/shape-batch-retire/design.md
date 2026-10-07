# Design: shape-batch-retire

## Binding decisions, verbatim

### Shape discovery execution (components-shape-batch chart fork batch-or-inline)

Carries:
- Standing lens (operator 2026-10-06, composition-contract chart fork shape-acceptance Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.
- L04: closed issue website-build-contracts/components-stem-sampling brief (lines 4,10).

Taken:

Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 26 Q3: 3a.

Reason (operator, recommended option): one way to run shape discovery, on the L04 sample.

- Inline extraction on the L04 sample (all CUSTOM plus first per stem) with one merge owner stays (whole-skill-default.md:154-193).
- The unused batch path retires (A): route prep, unit_execution.allowed_prep and design-shape-extraction-batch (design-create-components SKILL.md:80-88,138-144, compute-batch-assignments.md), because it uses a different sample set. Any direct caller migrates.
- Done criteria: the L04 fixture (three stems, two CUSTOM) yields exactly five samples. An unresolved stem is its own sample.

Foreclosed: batching the same sample (3b); all-page batch (L04 kept, Stopsol's run kept as evidence only).

L04 lock: closed issue website-build-contracts/components-stem-sampling brief (lines 4,10). Every CUSTOM page plus the first completed page per stem is sampled inline, with one merge owner.

The whole Taken is owned here. No exclusions.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- This is a deletion of an unused path, so no new behavior needs a deliberate-break test.
- The L04 fixture already guards a real past regression and is kept (`bun run test:stem-sampling` is its own test). Criterion 1 is proven by it still passing on the inline path, plus the unresolved-stem case.
- Tests that exist only for the batch skill (its slot-render, batch-size-fit and paging-walk entries) are deleted as a batch with their reason. The path they guarded is gone, and no remaining path needs them.
- Recorded transcripts under `.claude/hooks/tests/fixtures/` that merely list the retired skill stay unchanged. If a replayed check depends on its presence, that recording is re-recorded, never hand-patched.
- Criterion 4 cites repo-wide blocking checks because removing a skill folder is exactly the property they check (contract and parity coverage of every skill). No smaller test proves it.
- Model stage (A,B): this leaf edits model-read prompts (design-create-components `SKILL.md` and `analysis/shape-merge.md:9`). Per the standing design, the changed prompts get one real recorded design-create-components `default` route run on the L04 fixture with `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`), `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a Sonnet 5.5 child. The 2.1.292 launcher proof (verifier-boundaries chart) covered a positional probe only. Property: the run discovers shapes inline on the five L04 samples with one merge, and never reaches a batch path. Replay: the recording is replayed in the blocking selftest. A later change to those prompts triggers re-recording. Recordings are never hand-patched.
- No outside call, auth or secret is involved. No chain stage is owned here.

## Leaf architecture

Owned surfaces:
- `.claude/skills/design-create-components/SKILL.md`:
  - the `prep` route (:138-144);
  - `unit_execution` and `allowed_prep` (:80-88);
  - `parallelizable`, `parallel_*` and `shared_inputs`/`unique_inputs` entries that exist only for the batch prep;
  - the prep subroutine row (:177) and the compute-batch-assignments library entry (:61-62).
- `.claude/skills/design-create-components/subroutines/prep/compute-batch-assignments.md` (deleted).
- `.claude/skills/design-create-components/subroutines/analysis/shape-merge.md:9`, which drops the reference to batches.
- `.claude/skills/design-shape-extraction-batch/` (deleted).
- The tests and coverage lists naming it:
  - `.claude/hooks/tests/slot-render.test.ts:13`;
  - `batch-size-fit.test.ts:95, 284`;
  - `context-paging-walk.test.ts:215`;
  - `context-loading-coverage.md`;
  - `validate-parallel-execution.test.ts` where it refers to this prep.
- Any skill registry or parity list that enumerates skills.

Kept:
- `subroutines/prep/content-shape-extraction.md`, which is the inline logic Step 4b runs.
- `whole-skill-default.md:154-193`.
- `analysis/shape-merge.md`.
- dev-build-astro's own `prep/compute-batch-assignments.md`, which is unrelated.

Literal interfaces: none new. The `prep` route name is removed from design-create-components.

Exclusions: the components inventory format and the shape-acceptance rules (composition-contract).

Dependencies: none. workflow-point-repairs #135 (indented units sync) mattered only to the batch path that retires here.
