# Implementation Brief

## Inherited Intent Snapshot

Requested change: Recognize current live Lens target payload shapes (notably `css_selector` element targets) in the `pull` Markdown target summary, with regression fixtures for all supported shapes.

Execution outcome sought: `annotations.latest.md` renders a useful `- Target:` line for valid live annotations instead of `No target summary available`.

Why this implementation matters now: Production smoke testing showed the formatter's supported field set has drifted narrower than live payloads; the Markdown artifact contract is not being honored for valid data.

Constraints and exclusions: No Lens API changes, no JSON artifact schema migration, no catch-all target guessing, no credential-requiring formatter tests, no README edit, no exporting `formatTargetSummary`, no branching on `kind`.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Both implementation consultant positions and rebuttals are synthesized into this brief; execution begins on operator approval (`I-synth` → `I-ready`).

## Implementation Scope

Exactly two files:

- `integrations/lens/shared.ts` — one new branch in `formatTargetSummary`.
- `integrations/tests/lens.test.ts` — extend the existing mocked pull test with two fixtures and exact-line target assertions.

## Non-Goals

Inherited from `planning/plan.md` Non-Goals in full: no API changes, no JSON schema migration, no pull semantics/pagination/credential changes, no catch-all guessing, no `kind` branching, no README edit, no `formatTargetSummary` export, no re-implementation of `lens-api-docs` deliverables. Additionally at execution level: no second pull test with a duplicated fetch mock, no changes to `parseAnnotationTarget`, `buildLensMarkdown`, `writeLensArtifacts`, or `integrations/lens/commands/pull.ts`.

## Deliverables

- The `css_selector` element branch in `formatTargetSummary`.
- Two appended pull-test fixtures (`ann_4` live shape, `ann_5` unknown shape) with exact `- Target:` line assertions for all five shapes and a strict JSON preservation assertion.
- Passing `bun test integrations/tests/lens.test.ts` run.

## Risks

- **Substring-satisfied assertions.** `toContain` on raw markdown is a substring match; a live selector extending `#hero` would satisfy the legacy `- Target: #hero` assertion. Mitigated twice: the live fixture selector is `.cta-button` (not a `#hero` extension), and target-line assertions match complete lines via `markdown.split('\n')` (array `toContain` is exact element equality).
- **Index drift in JSON assertions.** The existing matchers on `snapshot.annotations[0]`/`[2]` are position-based; fixtures must be appended, never inserted mid-array. JSON order is fetch order (`writeLensArtifacts` serializes `params.annotations` untouched); only the Markdown path re-groups and re-sorts, so no Markdown assertion may depend on line sequence.
- **Fallback fixture absorption.** The type-independent `target.text` branch (`integrations/lens/shared.ts:173-175`) silently absorbs any fixture carrying a `text` string; `ann_5` must contain none of `quote`, `selector`, `css_selector`, `text`.
- **Scaffold-driven execution.** This brief replaces the scaffold; implement from this document, not from planning prose.

## Ordered Execution Structure

1. Formatter edit (`integrations/lens/shared.ts`): insert immediately after the existing `element`/`selector` branch (currently ending at line 169):

   ```ts
   if (targetType === 'element' && typeof target.css_selector === 'string' && target.css_selector.trim()) {
     return target.css_selector.trim();
   }
   ```

   No other formatter change; `formatTargetSummary` stays unexported; `kind` stays unread.

2. Fixtures (`integrations/tests/lens.test.ts`, existing mocked pull test): append to the mocked annotations array, after `ann_3`:
   - `ann_4`: `target_type: 'element'`, `target_json: JSON.stringify({ kind: 'css', css_selector: '.cta-button' })`, on a new `page_url` (`https://example.com/c`), ascending timestamps, `kind` value never asserted.
   - `ann_5`: `target_type: 'element'`, `target_json: JSON.stringify({ kind: 'css' })` — no `quote`, `selector`, `css_selector`, or `text` — same or another page, ascending timestamps.

3. Assertion updates in the same test:
   - `expect(result.count).toBe(3)` → `toBe(5)` (count is `annotations.length` in the pull result).
   - Exact-line target assertions against split lines:

     ```ts
     const markdownLines = markdown.split('\n');
     expect(markdownLines).toContain('- Target: First note');
     expect(markdownLines).toContain('- Target: #hero');
     expect(markdownLines).toContain('- Target: .cta-button');
     expect(markdownLines).toContain('- Target: Whole page');
     expect(markdownLines).toContain('- Target: No target summary available');
     ```

   - Keep the existing `## https://example.com/a` and `Fix spacing` substring checks (they lock grouping and comment rendering).
   - Strict JSON preservation for the live fixture: `expect(snapshot.annotations[3].target).toEqual({ kind: 'css', css_selector: '.cta-button' })` — `toEqual`, not `toMatchObject`, because the contract is preserved-verbatim.
   - Leave the existing `annotations[0]`/`annotations[2]` matchers untouched.

4. Run the required gate: `bun test integrations/tests/lens.test.ts` (credential-free; the test mocks `globalThis.fetch`).

## Review Addendum

None yet.

## Regression Checklist

- [x] Existing branches render unchanged: `quote` → `- Target: First note`, `selector` → `- Target: #hero`, page → `- Target: Whole page`.
- [x] A payload carrying both `selector` and `css_selector` would render the `selector` value (branch order preserved; locked by placement after the `selector` branch).
- [x] Unknown shape (`ann_5`) renders `- Target: No target summary available` through the deliberate fallback, not the `text` branch.
- [x] JSON artifact preserves the live fixture's full parsed `target` object verbatim (`toEqual`).
- [x] Existing index-based JSON matchers (`annotations[0]`, `annotations[2]`) pass unmodified.
- [x] Existing invalid-`target_json` failure test still passes (no boundary-parsing change).
- [x] No edits outside `integrations/lens/shared.ts` and `integrations/tests/lens.test.ts`.
- [x] `bun test integrations/tests/lens.test.ts` passes credential-free.
- [x] `bun run integrations:verify` only if exports, config, or command registration unexpectedly change (not expected; skip otherwise) — verified skip condition: diff touches no exports, config, or registration; run skipped.

## Rollout Notes

No rollout risk beyond the artifact rendering itself: the change is formatter-internal, credential-free to verify, and touches no API, config, or registration surface. Post-merge, a production `bun run integration lens pull` should show `- Target:` lines for live `css_selector` annotations; no migration or cleanup residue.

## Done Means

The formatter branch and test changes are merged, `bun test integrations/tests/lens.test.ts` passes, and a live `css_selector` element annotation renders its bare trimmed selector in `annotations.latest.md` while its full target object stays verbatim in `annotations.latest.json`.

## Grounding Anchors

- `integrations/lens/shared.ts`
- `integrations/lens/commands/pull.ts`
- `integrations/tests/lens.test.ts`
- `package.json`
- `issues/config.yaml`

## Doc/Code Tensions

None observed during the implementation grounding pass beyond those already resolved in `planning/plan.md`; both consultants' pipeline claims (mocked response → `parseLensAnnotation` → `writeLensArtifacts`, count from `annotations.length`, JSON order = fetch order) were confirmed against `integrations/lens/commands/pull.ts`.

## Addendum Log

- 2026-07-02: Scaffold created at issue import; awaiting planning approval.
- 2026-07-02: Implementation synthesis — merged both consultant positions and rebuttals into this execution brief; adopted Claude's fixture placement, count/append-only knock-ons, non-colliding `.cta-button` selector, and strict `toEqual` preservation; adopted Codex's split-lines exact-line assertion style on top of the non-colliding selector; no forks remained.
