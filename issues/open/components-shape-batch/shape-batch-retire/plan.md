# Plan: shape-batch-retire (synthesis, slot A, debate off)

Direct synthesis from brief + locked design (`debate: "no"`); no positions or rebuttals exist.

Brief vs design: one note for review. The design's model stage says "a Sonnet 5.5 child", but `design-create-components` frontmatter pins `model: claude-opus-5-5` / `effort: medium` and the effort guard reads the skill pin (`skill-registry.getSkillEffortPin`). The trace records the observed child tier verbatim through `checkChildTier` against the frontmatter pin rather than asserting a launch-side model; if the recorded child is opus-5-5/medium, that is the fact the design asked for evidence of, not a deviation. No scope reopening.

Credentials: none. `readiness.yaml` is empty; `akrogon status` shows no `Missing:` lines; the live run uses the operator's claude subscription through the trusted consumer (no env value).

## Read-first

- `.claude/skills/design-create-components/SKILL.md` — frontmatter `routes:` (:138-144), `context_loading.targets.subroutines` (:61-62), parallel block (:77-100), `## Subroutines` catalog row (:177).
- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` — Step 4a-4f, the locked `verifier-contract: stem-sampling` block (:154-193).
- `.claude/skills/design-create-components/subroutines/prep/content-shape-extraction.md` and `analysis/shape-merge.md` — prose naming the batch path.
- `.claude/skills/design-create-components/subroutines/prep/compute-batch-assignments.md` (deletion target).
- `.claude/skills/design-shape-extraction-batch/SKILL.md` (folder deletion target).
- `.claude/skills/design-create-components/kit/fixtures/stem-sampling/` + `scripts/verify-stem-sampling.ts` — the L04 fixture and its checker.
- `.claude/hooks/validation/validate-parallel-execution.ts` (`parallelizable`/`unit_execution`/`allowed_prep` gates) and `.claude/hooks/validation/validate-handoff-schema.ts:1403` (`phase-route-unknown` on handoff/phase routes).
- `.claude/workflow/scripts/lib/session-trace.ts`, `lib/context-acceptance-consumer.ts`, `check-batch-lane-trace.ts`, `run-context-acceptance.ts` — run/check-pair and trusted-consumer patterns.
- `.claude/hooks/tests/{slot-render,context-paging-walk,batch-size-fit,parallel-execution-mandate,validate-parallel-execution}.test.ts`, `tests/context-loading-coverage.md`, `tests/scan-context-loading.ts`.
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, `.claude/workspaces/website/blueprints/{ecommerce,national-brand}-website.md` (local-business already routes `design-components` to `default`).
- `docs/reference-index.md` (skill count), `.claude/hooks/checksums.json`, `package.json` check scripts.

## Concrete scenario

L04 fixture (`kit/fixtures/stem-sampling/content/`): manifest units homepage(CUSTOM), about(frontmatter `pageType: CUSTOM`, omitted from handoff pages), service-a, service-b, location-a, location-b, product-a, plus a pending draft excluded by `status`. Sampler yields exactly homepage, about, service-a, location-a, product-a — five samples. The retire removes the `prep` route and its `design-shape-extraction-batch` worker; a `design-create-components` handoff carrying `route: "prep"` (or a blueprint phase pinned `route: prep`) fails closed at `validateHandoffSchema` with `phase-route-unknown`, and a live `default`-route child run on the fixture writes 5 per-page shape manifests plus `_sample-list.yaml` with zero `Skill` dispatches to the retired worker — recorded, committed, replayed in `hooks:selftest`.

## Decisions

- D1: `design-create-components` becomes a plain routed skill. Remove `routes.prep`, the `prep/compute-batch-assignments` `context_loading` target and `## Subroutines` row, and the whole parallel block (`parallelizable: true`, `parallel_max`, `parallel_reason`, `unit_execution`, `allowed_prep`, `parallel_dimension`, `output_structure`, `shared_inputs`, `unique_inputs`, `parallel_notes`) — the validator blocks `parallelizable: true` without `unit_execution.batching` (`missing-batch-infrastructure`), so the flag cannot half-survive. No replacement declaration: nothing else consumes these fields.
- D2: The three blueprint direct callers are the only callers. `route: prep` → `route: default` on `design-components` in advertising-landing-page.md, ecommerce-website.md, national-brand-website.md; the landing blueprint's `**Subroutines:**` bullet naming the deleted file is rewritten to name `phases/whole-skill-default` (its `Prep:` labels already describe Step 4b). `local-business-website.md` already carries `route: default`; `design-create-compositions`' own `prep` route is untouched.
- D3: `prep/content-shape-extraction.md` survives but its "parallelizable prep subroutine — one agent processes a batch" prose goes inline-only; `shape-merge.md:9` drops the "batches" phrasing per the design's literal list.
- D4: Tests that only exercised the retired batch surface are deleted as a batch (design): `design-shape-extraction-batch` leaves the `WORKERS` arrays in `slot-render.test.ts:13` and `context-paging-walk.test.ts:215`, `WORKER_UNITS` in `batch-size-fit.test.ts:95` plus the mapping comment at :284, and the `design-shape-extraction-batch` row in generated `context-loading-coverage.md` (regenerated by `hooks:verify-libraries`, not hand-edited).
- D5: The parallel-mandate suites keep their coverage on surviving `unit_execution` skills: `parallel-execution-mandate.test.ts` drops `design-create-components` from `UNIT_EXECUTION_SKILLS`, drops `design-components` from `WEBSITE_UNIT_EXECUTION_PHASE_NAMES`, and `validateDesign*` helpers repoint to `write-content` (`allowed_prep: prep/extract-unit-specs, prep/init-manifest`) so the allowed-prep/batch-refusal/work-items cases keep a live fixture skill; `validate-parallel-execution.test.ts` drops or repoints its two design-skill `allowed_prep` tests. Post-retire `design-create-components` dispatches get a replacement assertion: `phases/whole-skill-default` with `work.items` is now *admitted* (no `unit_execution` → `validateNonParallelizableSkill` allows), recorded as the deliberate consequence.
- D6: The catalog test's hardcoded counts ("7 skills / 88 entries / 16 units / 72 non-units") are recomputed: `design-create-components` contributes 9 subroutine files after deleting `compute-batch-assignments.md` (8+9+6+10+6+20+28=77 entries, 16 units, 61 non-units) but leaves the catalog entirely once `unit_execution` drops, so expectation literals are re-derived at implementation time from `discoverUnitExecutionCatalog()` and named in the diff.
- D7: Criterion 1's unresolved-stem proof: `verify-stem-sampling.ts` is extended with one synthetic case — a completed unit absent from `handoff.pages` whose page has no `pageType` frontmatter — sampling to `own-stem` (its `unit_id`), committed beside the existing expected set. The fixture's `about` unit already proves the frontmatter fallback; the pending `draft` proves status exclusion.
- D8: Criterion 5 follows the established run/check pair (batch-lane-trace precedent). New `run-shape-inline-trace.ts`: refuses a dirty worktree (`DirtyWorktreeError` path), rebuilds the trusted consumer via `createAcceptanceConsumer`, materializes the L04 fixture plus a minimal `chosen_variant.html` and `tokens.yaml` under the consumer's `.spec` site area, seeds one `route: default` handoff, launches `claude -p` through `launchSkillSession` with `skipPermissions: false` (parent pin `claude-sonnet-5-5`), collects the `design-create-components` dispatch and child transcript, and writes a `TraceReceipt<ShapeInlineExtension>` recording argv, `claude --version`, UTC timestamp, `source_revision`, sampled units, output sha256s and observed child tier. New `check-shape-inline-trace.ts --receipt <path>` replays: exactly one Skill dispatch naming `design-create-components`, zero dispatches to `design-shape-extraction-batch`, zero child Read/Write tool-use naming `compute-batch-assignments` or `_batch-assignments.yaml`, `_sample-list.yaml` with exactly the five expected `sampled_unit_ids`, `stem_totals` over all completed units, five `shape-manifests/*.yaml`, exactly one `_section-inventory.yaml` written once (one merge), `checkChildTier` against the frontmatter pin, artifact sha256 match, `source_revision` equal to live HEAD at replay.
- D9: Recording lifecycle: implementation edits commit first (the consumer builder refuses a dirty tree and archives HEAD), the recorded run runs at the final code HEAD writing receipt + child transcript under `.claude/hooks/tests/fixtures/shape-inline-trace/` (committed, transcript `path` fields rewritten to fixture-relative at replay), and a new `check-shape-inline-trace.test.ts` replays it inside `bun run hooks:selftest` (`bun test --isolate ./.claude/hooks/tests` picks it up). Prompt edits to `SKILL.md` or `shape-merge.md` later re-trigger recording per the standing design.
- D10: Doc surface: `docs/reference-index.md` skill count 88→87 is the only doc touched. No orchestrator doc, agent file, or meta-batch slot names the retired skill (verified by grep: `orchestrator/`, `agents/`, `meta-batch-slot-*/` all clean; `batch-slot-pool.json` is generic). No kit doc in `design-create-components` mentions batch execution.

## Needed interfaces

New extension type in `check-shape-inline-trace.ts` (mirroring `BatchLaneTraceExtension`):

```ts
export interface ShapeInlineExtension {
  fixture: 'stem-sampling';            // L04 fixture identity
  capture_command: string[];           // recorded argv verbatim
  claude_version: string;              // recorded at run time
  captured_at: string;                 // ISO UTC
  handoff_path: string;                // consumer-relative handoff
  expected_samples: string[];          // homepage, about, service-a, location-a, product-a
  sampled_unit_ids: string[];          // read from written _sample-list.yaml
  stem_totals: Record<string, number>;
  shape_manifest_paths: string[];      // five files under output_path/shape-manifests/
  section_inventory_path: string;      // one merge output
  section_inventory_write_count: number;
  child_tier: { model: string; effort: string; source: 'frontmatter-pin' };
  artifact_sha256: Record<string, string>; // transcript, sample list, manifests, inventory
}
```

CLIs: `bun .claude/workflow/scripts/run-shape-inline-trace.ts [--out-dir <dir>]` and `bun .claude/workflow/scripts/check-shape-inline-trace.ts --receipt <path>` printing `{pass, failure}` and exiting 0/1 — same contract as `check-batch-lane-trace.ts`. No skill-facing interface changes; the `prep` route name is simply removed.

## Acceptance criteria (checked before tests are derived)

- AC1 (brief 1): `test:stem-sampling` passes on the inline path and includes the unresolved-stem case (D7).
- AC2 (brief 2): no `prep` route / `unit_execution` / parallel declarations in `design-create-components` SKILL.md; a `route: "prep"` handoff errors with `phase-route-unknown`.
- AC3 (brief 3): zero `design-shape-extraction-batch` or `design-create-components` `prep/compute-batch-assignments` references under `.claude/` outside `issues/` history.
- AC4 (brief 4): `bun run hooks:parity`, `bun run contracts:verify`, `bun run skills:scan`, `bun run hooks:verify-libraries`, `bun run hooks:typecheck`, `bun run hooks:selftest` all pass; `checksums.json` regenerated last.
- AC5 (brief 5): committed receipt from one real recorded run; `check-shape-inline-trace.ts --receipt` exits 0 in the selftest; receipt carries model/date/revision/capture-command and the five-sample + one-merge + no-batch-path evidence.

## Ordered checklist (waves)

Wave 1 — retire the path (workers W1, W2, W3 disjoint):

1. W1 `.claude/skills/design-create-components/SKILL.md` — D1 removals: `context_loading.targets.subroutines.prep/compute-batch-assignments` (:61-62), parallel block (:77-100), `routes.prep` (:141-142), catalog row (:177).
2. W2 `.claude/skills/design-shape-extraction-batch/` — delete folder; `.claude/skills/design-create-components/subroutines/prep/compute-batch-assignments.md` — delete file; `.claude/skills/design-create-components/subroutines/prep/content-shape-extraction.md` — drop batch prose (D3).
3. W3 `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (:80 `route: prep`→`default`, :661 bullet), `.claude/workspaces/website/blueprints/ecommerce-website.md` (:100), `.claude/workspaces/website/blueprints/national-brand-website.md` (:101); `.claude/skills/design-create-components/subroutines/analysis/shape-merge.md:9` (D3); `docs/reference-index.md` count (D10).

Wave 2 — repoint the validator suites (after W1 frontmatter lands; workers W4, W5 disjoint):

4. W4 `.claude/hooks/tests/parallel-execution-mandate.test.ts` — D5/D6: `UNIT_EXECUTION_SKILLS`, `WEBSITE_UNIT_EXECUTION_PHASE_NAMES`, `validateDesign*` repoint to `write-content`, catalog count literals, design-skill post-retire assertion.
5. W5 `.claude/hooks/tests/validate-parallel-execution.test.ts` — D5 repoints/removals; `.claude/hooks/tests/slot-render.test.ts`, `context-paging-walk.test.ts`, `batch-size-fit.test.ts` — D4 batch-skill entry removal; rerun `bun run hooks:verify-libraries` to regenerate `context-loading-coverage.md`.

Wave 3 — proof assets (after W1; shares the committed-HEAD constraint with the live run; single worker W6):

6. W6 `.claude/skills/design-create-components/scripts/verify-stem-sampling.ts` — D7 unresolved-stem synthetic case; `kit/fixtures/stem-sampling/` — add `unstemmed` unit (manifest entry + page file, absent from `handoff.pages`, no `pageType` frontmatter) or an inline synthetic unit, and extend `expected.json` if a real unit is added; `.claude/workflow/scripts/run-shape-inline-trace.ts`, `check-shape-inline-trace.ts`, `.claude/hooks/tests/check-shape-inline-trace.test.ts`, fixture receipts dir — D8/D9.

Wave 4 — recorded run and closeout (operator-visible sequence inside implement):

7. Commit W1-W3, run the live trace at that HEAD, commit the receipt/transcript fixtures plus `checksums.json` regenerated last (`bun .claude/hooks/scripts/generate-checksums.ts`), then `akrogon checks` gates.

No unit needs a shared live fixture beyond W6's consumer lock (`acquireConsumerMutex` serializes it). No agent or human doc beyond `docs/reference-index.md` is affected.

## Concrete verification

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 (5 samples, unresolved stem) | `bun run test:stem-sampling` | sampler regression, contract edit | seconds | any `whole-skill-default.md` or fixture change |
| 2 (routes/prep refused) | `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` + `bun test ./.claude/hooks/tests/parallel-execution-mandate.test.ts` + `bun test ./.claude/hooks/tests/validate-parallel-execution.test.ts` | undeclared route admitted, stale catalog counts | minutes | any SKILL.md routes/parallel edit |
| 3 (no name survives) | `git grep -n "design-shape-extraction-batch\|compute-batch-assignments" -- .claude \| grep -v "dev-build-astro\|issues/"` returns empty | leftover registry/blueprint/doc entry | seconds | any deletion edit |
| 4 (repo-wide checks) | `bun run hooks:parity && bun run contracts:verify && bun run skills:scan && bun run hooks:verify-libraries && bun run hooks:typecheck && bun run hooks:selftest` | skill-shape drift, stale coverage doc, broken tests | minutes | every wave |
| 5 (recorded real run) | `bun .claude/workflow/scripts/check-shape-inline-trace.ts --receipt .claude/hooks/tests/fixtures/shape-inline-trace/receipt.json` via `bun run hooks:selftest` | replayed evidence missing a required property | minutes (replay) / unknown minutes-hours (recording) | any edit to `design-create-components` SKILL.md or `analysis/shape-merge.md` after the recording |

Recording boundary: the live run is one bounded `claude -p` session (1800s session timeout inside `launchSkillSession`); if it fails mid-run, rerun the trace script at the same HEAD — no partial state persists outside `.temp` and the consumer rebuild. Restart boundary for implement: `wip:` commits on the leaf branch are the accepted mechanism (batch-lane-trace precedent) so the dirty-tree refusal still proves a committed source revision.

## Open limitation

The recording proves inline shape discovery on the L04 fixture for the `default` route only; the `targeted` route and Direct-mode local planning are unchanged and get no new live run. Receipt paths and `source_revision` bind the recording to the run machine and commit; later prompt edits to the touched files require re-recording per the standing design.
