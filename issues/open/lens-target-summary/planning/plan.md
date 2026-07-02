# Planning Brief

Seed: `issues/open/lens-target-summary.md`

## User Intent Snapshot

Requested change: Make the Lens `pull` Markdown artifact render a useful human-readable target summary for current live Lens target payload shapes (notably element targets carrying `css_selector`) instead of falling through to `No target summary available`.

Outcome sought: An operator or agent reading `annotations.latest.md` can locate an annotation's target without opening the raw JSON artifact.

Why this matters now: Production integration smoke testing showed valid live annotations render non-informative target lines even though the full target object is preserved in `annotations.latest.json`. The formatter's supported field set has drifted narrower than the live payload shapes.

Constraints and exclusions: No live Lens API changes, no JSON artifact schema migration, no catch-all target guessing that hides malformed data, no credential-requiring tests for formatter regressions.

Decision trigger: Planning is synthesized and every fork is resolved; the phase awaits operator approval to advance to implementation planning.

## Observed Symptom

`bun run integration lens pull` against production produced valid artifacts, and `annotations.latest.json` preserved the full target object, but `annotations.latest.md` rendered:

```text
- Target: No target summary available
```

Live Lens `target_json` payloads carry fields such as `kind` and `css_selector`. The formatter (`formatTargetSummary` in `integrations/lens/shared.ts:163-177`) recognizes only `target.quote` (text), `target.selector` (element), `page` targets, and a type-independent `target.text` fallback, so live element targets using `css_selector` fall through to the generic fallback.

## Expected Behavior

For valid live Lens target payloads, the Markdown target line renders the most useful stable target clue:

- Old text targets with `quote` summarize exactly as before.
- Old element targets with `selector` summarize exactly as before; when a payload carries both `selector` and `css_selector`, `selector` wins because its branch stays first.
- Live element targets with `css_selector` render the bare trimmed selector value, in the same unlabeled form as the existing `selector` rendering (`- Target: #hero .cta-button`).
- Page-level targets render `Whole page` (already delivered by `lens-api-docs`).
- Genuinely unknown target shapes still fall back deliberately to `No target summary available`.

The JSON artifact contract is unchanged: the full parsed target object stays preserved in `annotations.latest.json`.

## Scope

The Lens integration artifact summary layer only:

- `formatTargetSummary` in `integrations/lens/shared.ts` as it exists on `main` after the `lens-api-docs` merge (`e1785570`): one new element-target branch, nothing else.
- Fixture/test coverage in `integrations/tests/lens.test.ts` for the live `kind` / `css_selector` target shape, an unknown-shape fallback, and exact `- Target:` line assertions for the existing shapes.

## Non-Goals

- No changes to the production Lens API or its response shapes.
- No JSON artifact schema migration; `annotations.latest.json` continues to preserve the full parsed target object.
- No changes to project pull semantics, pagination, credential handling, or annotation resolution behavior.
- No broad catch-all target guessing (for example rendering arbitrary first-string-field values) that hides malformed external data.
- No branching on the target payload's `kind` field: `targetType` (from API `target_type`) is the only discriminator, and `kind` stays an unread part of the opaque preserved target object.
- No `integrations/lens/README.md` edit: once the formatter recognizes `css_selector`, the README's human-readable claim is restored with no documentation delta.
- No exporting of `formatTargetSummary`; tests assert through the `pull` artifact path.
- No re-implementation of what `lens-api-docs` already delivers (`target_json` boundary parsing, `page` target type, `Whole page` summary).

## Deliverables

- Updated `formatTargetSummary` recognizing live element targets carrying `css_selector`.
- Test fixtures and tightened assertions in `integrations/tests/lens.test.ts` covering: old `quote`, old `selector`, live `kind`/`css_selector`, page-level, and deliberate unknown-shape fallback — each with an exact `- Target:` line assertion.
- JSON artifact preservation assertion for the live-shape fixture.

## Inputs Reviewed

- Seed report `issues/open/lens-target-summary.md` (imported; source of this brief).
- `integrations/lens/shared.ts`, `integrations/lens/commands/pull.ts`, `integrations/tests/lens.test.ts`, `integrations/lens/README.md`, `integrations/docs/integration-contract.md`, `package.json` on merged `main`.
- `.claude/docs/reference-index.md` (partial), `.claude/docs/llm-context.md` (targeted).
- Both planning consultant positions and both rebuttal addendums (`planning/claude.md`, `planning/codex.md`), including the operator-requested round-2 exchange.

## Findings

- `formatTargetSummary` (`integrations/lens/shared.ts:163-177`) branches in order: `text`+`quote`, `element`+`selector`, `page`, type-independent `text`, then the deliberate `No target summary available` fallback. `css_selector` appears nowhere, confirming the symptom on merged `main`.
- `writeLensArtifacts` (`integrations/lens/shared.ts:240-278`) serializes the full parsed annotation objects into `annotations.latest.json` untouched; the defect is Markdown-only.
- The current pull test's Markdown assertions are weaker than the brief previously assumed: they check a page heading, a comment string, and `Whole page` (`integrations/tests/lens.test.ts:252-254`) but assert no `- Target:` line for the existing `quote` or `selector` fixtures. The regression net needs tightening, not just extending.
- The type-independent `text` fallback (`integrations/lens/shared.ts:173-175`) can silently absorb a badly built "unknown shape" fixture; the fallback fixture must exclude `quote`, `selector`, `css_selector`, and `text`.
- Verification commands are registered in `package.json:19-20`: `integration` and `integrations:verify`. The targeted test file runs credential-free via `bun test integrations/tests/lens.test.ts`.
- The `lens-api-docs` dependency is satisfied: merged to `main` at `e1785570` with `parseAnnotationTarget` boundary parsing and the `page`/`Whole page` behavior in place.

## Judge Synthesis

Both consultants independently arrived at the same core fix and, across one full rebuttal round plus an operator-requested round 2, ended with zero open disagreement. The synthesis adopts:

- From both (identical): one guarded branch in `formatTargetSummary` — `targetType === 'element'` with a non-empty trimmed `css_selector` string returning the bare trimmed value — placed immediately after the existing `selector` branch so legacy payloads carrying both fields render byte-identically to today; all existing branches and the deliberate fallback untouched.
- From Codex: exact `- Target:` line assertions for all five shapes (Codex identified, and Claude verified, that the current test locks only the `Whole page` summary); pinned verification commands; testing through the `pull` path without exporting the private helper.
- From Claude: the fixture-hygiene rule that the unknown-shape fixture must exclude `quote`, `selector`, `css_selector`, and `text`; the closed README lane; `integrations:verify` staying conditional (this change adds no export, config, or registration, so `bun test integrations/tests/lens.test.ts` is the only required gate).
- From Codex's rebuttal (accepted by Claude): the live-shape fixture carries "any observed `kind` field" without asserting its value — `kind` is opaque payload data, not a behavior contract.

No consultant recommendation clashed with host-codebase conventions; the change reuses the formatter's existing idiom and the test file's existing mocked-pull pattern.

## Decision

Add exactly one element-target `css_selector` branch to `formatTargetSummary` in `integrations/lens/shared.ts`, positioned after the existing `selector` branch, rendering the bare trimmed selector value. Lock the whole summary surface with exact `- Target:` assertions in `integrations/tests/lens.test.ts` across all five target shapes plus a JSON preservation assertion. Required verification: `bun test integrations/tests/lens.test.ts`. No README change, no export change, no parser change.

All planning forks are resolved (three operator-settled at the grill round, the rest consultant-settled during rebuttals). Nothing requires a further user choice; the phase awaits approval to begin implementation planning.

## Dependencies

- Issue `lens-api-docs`: satisfied — merged to `main` at `e1785570`; worktree and issue folder cleaned up. No open dependencies remain.

## Detailed Checklist

- [ ] Formatter workstream (`integrations/lens/shared.ts`)
  - [ ] Add one branch after the existing `element`/`selector` branch: `targetType === 'element'` and `typeof target.css_selector === 'string'` and non-empty after trim → return the trimmed bare value.
  - [ ] Preserve existing `quote`, `selector`, `page`, and `text` branches and the `No target summary available` fallback byte-for-byte in behavior.
  - [ ] Do not read or branch on the target payload's `kind` field.
  - [ ] Keep `formatTargetSummary` unexported.
- [ ] Test workstream (`integrations/tests/lens.test.ts`, all via the mocked credential-free `pull` path)
  - [ ] Fixture: old text target `{ quote: ... }` — exact `- Target:` line assertion (regression; assertion is new even though the fixture exists).
  - [ ] Fixture: old element target `{ selector: ... }` — exact `- Target:` line assertion (regression; assertion is new even though the fixture exists).
  - [ ] New fixture: live element target carrying `css_selector` plus any observed `kind` field (value unasserted) — exact `- Target:` line assertion for the bare selector.
  - [ ] Fixture: page-level target — keep the `Whole page` assertion passing (regression against `lens-api-docs` behavior).
  - [ ] New fixture: unknown element shape excluding `quote`, `selector`, `css_selector`, and `text` — exact `- Target: No target summary available` assertion proving the deliberate fallback.
  - [ ] JSON assertion: the live-shape annotation's full parsed `target` object is preserved unchanged in `annotations.latest.json`.
- [ ] Verification workstream
  - [ ] Required: `bun test integrations/tests/lens.test.ts` passes credential-free.
  - [ ] Conditional only: `bun run integrations:verify` if module exports, config, or command registration change (not expected for this fix).
- [ ] Preservation constraints
  - [ ] No changes to pull pagination, filters, credential handling, exchange payloads, or project routes.
  - [ ] No `integrations/lens/README.md` change.
  - [ ] No change to `parseAnnotationTarget` or any boundary parsing.

## Acceptance Criteria

- `annotations.latest.md` no longer renders `No target summary available` for valid live Lens element targets containing `css_selector`; it renders the bare trimmed selector value.
- A payload carrying both `selector` and `css_selector` renders the `selector` value, matching pre-change behavior.
- Exact `- Target:` line assertions cover all five shapes: `quote`, `selector`, live `css_selector`, page-level, and unknown-shape fallback.
- The unknown-shape fixture contains none of `quote`, `selector`, `css_selector`, or `text`, and still renders the deliberate fallback.
- The JSON artifact continues to preserve the full parsed target object, asserted for the live-shape fixture.
- `bun test integrations/tests/lens.test.ts` passes credential-free.
- The change remains limited to `formatTargetSummary` plus tests and does not alter Lens production API behavior, exports, or docs.

## Done Means

An operator running `bun run integration lens pull` against production sees a useful `- Target:` line for live `css_selector` element annotations in `annotations.latest.md`, with exact-assertion regression tests locking every supported target shape and the JSON artifact untouched.

## Grounding Anchors

- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `integrations/lens/shared.ts`
- `integrations/lens/commands/pull.ts`
- `integrations/lens/README.md`
- `integrations/docs/integration-contract.md`
- `integrations/tests/lens.test.ts`
- `package.json`

## Doc/Code Tensions

- The seed says "once the integration parses live `target_json`" — at import time, `main` did not parse `target_json` at all; the response boundary mapper the seed refers to lived only on the then-unmerged `worktree-lens-api-docs` branch. Resolved since the `e1785570` merge: "response boundary mapper" = `parseAnnotationTarget` in `integrations/lens/shared.ts` on `main`.
- The seed asks for a useful page-level summary; merged `main` already renders `Whole page` for `targetType === 'page'`. That seed criterion is satisfied; this issue's residual page-level obligation is a regression assertion only.
- `integrations/lens/README.md:44` claims the Markdown artifact is human-readable, but the live formatter can emit `Target: No target summary available` for valid targets carrying `css_selector` — the tension motivating this issue. Confirmed against `formatTargetSummary` in `integrations/lens/shared.ts` on merged `main`; resolved by this plan with no README edit.
- The brief previously stated existing tests "cover" the `quote` and `selector` summaries; the live test file asserts no `- Target:` lines for them (`integrations/tests/lens.test.ts:252-254`). Resolved in this synthesis: those assertions are added as part of the test workstream.
- At import time `main`'s `targetType` union was `'text' | 'element'`; merged `main` now carries the union widened with `page`. This brief uses the merged vocabulary.

## Addendum Log

- 2026-07-02: Issue imported from seed `issues/open/lens-target-summary.md`; brief translated with grounding against `main` and `worktree-lens-api-docs`.
- 2026-07-02: Planning grill round 1 — operator settled element summary form (bare value), dependency posture (block on lens-api-docs D-merge, stay separate), and page-level criterion (fixture only); answers integrated into Decision Framing, Expected Behavior, and Detailed Checklist.
- 2026-07-02: Operator reported `lens-api-docs` merged; verified on `main` (`e1785570`: `parseAnnotationTarget` and `Whole page` present, `css_selector` still unrecognized). Dependency marked satisfied; brief re-grounded against merged `main`.
- 2026-07-02: Planning synthesis — merged both consultant positions and both rebuttal addendums (including the operator-requested round-2 exchange) into this decision brief; all forks resolved, awaiting approval.
