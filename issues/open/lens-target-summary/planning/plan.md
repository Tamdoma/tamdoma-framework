# Planning Brief

Seed: `issues/open/lens-target-summary.md`

## User Intent Snapshot

Requested change: Make the Lens `pull` Markdown artifact render a useful human-readable target summary for current live Lens target payload shapes (notably element targets carrying `css_selector`) instead of falling through to `No target summary available`.

Outcome sought: An operator or agent reading `annotations.latest.md` can locate an annotation's target without opening the raw JSON artifact.

Why this matters now: Production integration smoke testing showed valid live annotations render non-informative target lines even though the full target object is preserved in `annotations.latest.json`. The formatter's supported field set has drifted narrower than the live payload shapes.

Constraints and exclusions: No live Lens API changes, no JSON artifact schema migration, no catch-all target guessing that hides malformed data, no credential-requiring tests for formatter regressions.

Decision trigger: Planning proceeds now; the `lens-api-docs` merge gate is satisfied (merged to `main` at `e1785570`), so nothing external blocks implementation once planning is approved.

## Observed Symptom

`bun run integration lens pull` against production produced valid artifacts, and `annotations.latest.json` preserved the full target object, but `annotations.latest.md` rendered:

```text
- Target: No target summary available
```

Live Lens `target_json` payloads carry fields such as `kind` and `css_selector`. The formatter (`formatTargetSummary` in `integrations/lens/shared.ts`) recognizes only `target.quote` (text), `target.selector` (element), and `target.text` (fallback), so live element targets using `css_selector` fall through to the generic fallback.

## Expected Behavior

For valid live Lens target payloads, the Markdown target line renders the most useful stable target clue:

- Old text targets with `quote` summarize exactly as before.
- Old element targets with `selector` summarize exactly as before.
- Live element targets with `css_selector` render the bare selector value, in the same unlabeled form as the existing `selector` rendering.
- Page-level targets render a clear page-level summary (the `lens-api-docs` branch already renders `Whole page`).
- Genuinely unknown target shapes still fall back deliberately to a non-crashing fallback line.

The JSON artifact contract is unchanged: the full parsed target object stays preserved in `annotations.latest.json`.

## Scope

The Lens integration artifact summary layer only:

- `formatTargetSummary` (and only as much of `buildLensMarkdown` as the summary line requires) in `integrations/lens/shared.ts` as it exists on `main` after the `lens-api-docs` merge (`e1785570`).
- Fixture/test coverage in `integrations/tests/lens.test.ts` for the live `kind` / `css_selector` target shape.
- Documentation or artifact notes only if needed to explain supported target summaries (`integrations/lens/README.md`).

## Non-Goals

- No changes to the production Lens API or its response shapes.
- No JSON artifact schema migration; `annotations.latest.json` continues to preserve the full parsed target object.
- No changes to project pull semantics, pagination, credential handling, or annotation resolution behavior.
- No broad catch-all target guessing (for example rendering arbitrary first-string-field values) that hides malformed external data.
- No re-implementation of what the `lens-api-docs` branch already delivers (`target_json` boundary parsing, `page` target type, `Whole page` summary).

## Deliverables

- Updated `formatTargetSummary` recognizing live element targets carrying `css_selector`.
- Test fixtures in `integrations/tests/lens.test.ts` covering: old `quote`, old `selector`, live `kind`/`css_selector`, page-level, and deliberate unknown-shape fallback.
- README note only if the supported-summary surface needs operator-facing explanation.

## Inputs Reviewed

- Seed report `issues/open/lens-target-summary.md` (imported; source of this brief).
- `integrations/lens/shared.ts` and `integrations/lens/commands/pull.ts` on `main`.
- `integrations/lens/shared.ts` and `integrations/tests/lens.test.ts` on branch `worktree-lens-api-docs` (issue `lens-api-docs`, lifecycle phase `C-ready` at planning time).
- `issues/open/lens-api-docs/implementation/plan.md` (records this exact symptom as a cosmetic observation left out of that issue's scope).
- `integrations/lens/README.md`, `.claude/docs/reference-index.md` (partial), `.claude/docs/llm-context.md` (targeted).

## Findings

- The `lens-api-docs` work is now merged to `main` (`e1785570`). Current `integrations/lens/shared.ts` performs `parseAnnotationTarget(raw.id, raw.target_json)` boundary parsing, carries the target-type union widened with `page`, and renders `Whole page` for page targets.
- Element targets on merged `main` still check only `selector` — `css_selector` remains unrecognized, so `formatTargetSummary` (around `integrations/lens/shared.ts:163-176`) falls through to `No target summary available` for live element payloads carrying `kind` / `css_selector`.
- `integrations/tests/lens.test.ts` covers `quote`, `selector`, empty-target `page` (`Whole page`), and invalid `target_json`, but has no `css_selector` fixture.
- This issue's residual scope is therefore narrow: recognize `css_selector` for element targets and add live-shape fixtures. The page-level summary criterion from the seed is already satisfied on `main`.
- The `lens-api-docs` implementation plan explicitly recorded this symptom as an out-of-scope cosmetic observation, confirming the two issues were deliberately split (its issue folder was removed at merge; the record lives in that issue's git history).

## Decision Framing

All three planning forks are operator-settled (grill pass, 2026-07-02) and are not re-opened by consultant positions:

- Element summary rendering: render the bare `css_selector` value, exactly as the old `selector` field renders today (`- Target: #hero .cta-button`). No label, no `kind` prefix.
- Dependency posture: implementation waits for the `lens-api-docs` merge and targets the post-merge `shared.ts` and `lens.test.ts`; this issue stays separate. That gate is now satisfied — `lens-api-docs` merged to `main` at `e1785570`.
- Page-level criterion: the branch's `Whole page` summary satisfies the seed's page-level acceptance criterion; this issue's page-level obligation is a regression fixture only, with no page-target formatter change.

## Dependencies

- Issue `lens-api-docs` rewrote the same `integrations/lens/shared.ts` and `integrations/tests/lens.test.ts` this issue targets. Satisfied: merged to `main` at `e1785570`, and its worktree and issue folder are cleaned up. No open dependencies remain.

## Detailed Checklist

- [ ] Formatter workstream (`integrations/lens/shared.ts` on merged `main`)
  - [ ] Recognize element targets carrying `css_selector` (string, non-empty after trim) and render the bare selector value, matching the existing unlabeled `selector` rendering.
  - [ ] Preserve existing `quote`, `selector`, `text`, and `page` branches byte-for-byte in behavior.
  - [ ] Keep the deliberate `No target summary available` fallback for genuinely unknown shapes; no generic field guessing.
- [ ] Test workstream (`integrations/tests/lens.test.ts`)
  - [ ] Fixture: old text target `{ quote: ... }` still summarizes as before (regression).
  - [ ] Fixture: old element target `{ selector: ... }` still summarizes as before (regression).
  - [ ] Fixture: live element target matching the observed `{ kind: ..., css_selector: ... }` shape renders the selector summary.
  - [ ] Fixture: page-level target renders the page-level summary (regression against the dependency's behavior).
  - [ ] Fixture: unknown target shape still renders the deliberate fallback.
  - [ ] All fixtures run credential-free at unit level (mocked fetch, no live API).
- [ ] Verification workstream
  - [ ] `bun run integration` test suite (or the repo's equivalent test command for `integrations/tests/`) passes.
  - [ ] JSON artifact assertions confirm the full parsed target object is still preserved unchanged.
- [ ] Preservation constraints
  - [ ] No changes to pull pagination, filters, credential handling, exchange payloads, or project routes.
  - [ ] No `README.md` change unless the supported-summary surface genuinely needs operator-facing explanation.

## Acceptance Criteria

- `annotations.latest.md` no longer renders `No target summary available` for valid live Lens element targets containing `css_selector`.
- Existing `quote`, `selector`, and `text` summary behavior remains covered by tests.
- The JSON artifact continues to preserve the full parsed target object.
- Tests include at least one fixture matching the live `kind` / `css_selector` target shape.
- Page-level targets remain covered by a passing fixture (behavior inherited from `lens-api-docs`).
- Unknown or genuinely unsupported target shapes still use a deliberate fallback.
- The change remains limited to framework integration artifact rendering and does not alter Lens production API behavior.

## Done Means

An operator running `bun run integration lens pull` against production sees a useful `- Target:` line for live `css_selector` element annotations in `annotations.latest.md`, with regression tests locking every supported target shape and the JSON artifact untouched.

## Grounding Anchors

- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `integrations/lens/shared.ts`
- `integrations/lens/commands/pull.ts`
- `integrations/lens/README.md`
- `integrations/tests/lens.test.ts`

## Doc/Code Tensions

- The seed says "once the integration parses live `target_json`" — at import time, `main` did not parse `target_json` at all; the response boundary mapper the seed refers to lived only on the then-unmerged `worktree-lens-api-docs` branch. Resolved since the `e1785570` merge: "response boundary mapper" = `parseAnnotationTarget` in `integrations/lens/shared.ts` on `main`.
- The seed asks for a useful page-level summary; merged `main` already renders `Whole page` for `targetType === 'page'`. That seed criterion is satisfied; the operator confirmed this issue's residual page-level obligation is a regression fixture only.
- `integrations/lens/README.md:44` claims the Markdown artifact is human-readable, but the live formatter can emit `Target: No target summary available` for valid targets carrying `css_selector` — the tension motivating this issue. Confirmed against `formatTargetSummary` in `integrations/lens/shared.ts` on merged `main`.
- At import time `main`'s `targetType` union was `'text' | 'element'`; merged `main` now carries the union widened with `page`. This brief uses the merged vocabulary.

## Addendum Log

- 2026-07-02: Issue imported from seed `issues/open/lens-target-summary.md`; brief translated with grounding against `main` and `worktree-lens-api-docs`.
- 2026-07-02: Planning grill round 1 — operator settled element summary form (bare value), dependency posture (block on lens-api-docs D-merge, stay separate), and page-level criterion (fixture only); answers integrated into Decision Framing, Expected Behavior, and Detailed Checklist.
- 2026-07-02: Operator reported `lens-api-docs` merged; verified on `main` (`e1785570`: `parseAnnotationTarget` and `Whole page` present, `css_selector` still unrecognized). Dependency marked satisfied; brief re-grounded against merged `main`.
