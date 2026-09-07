# Position

Interview scan: five surfaces scanned (scope, decision triggers, acceptance criteria, non-goals, risk/rollout posture); material fuzz: none. The brief's two soft spots — the enumerable/count wording and the named acceptance command — are resolved on live evidence in C2 and C6 rather than asked, because the host codebase already answers both.

### C1 — The wire contract carries no asset field; `target_json` is the only carrier
Recommendation: Do not add or expect a top-level asset field on the API response.
Evidence: `integrations/lens/shared.ts:LensAnnotationResponse` declares exactly seven fields and no asset; `integrations/lens/README.md` `## v1 Migration` enumerates the same `/v1` snake_case set (`page_url`, `page_title`, `target_type`, `target_json`, `created_at`, `updated_at`, `resolved_at`). `grep -rn "asset" integrations/lens/` returns zero annotation hits.
Smallest safe change: Read assets out of the already-parsed `target` bag in `integrations/lens/shared.ts:parseLensAnnotation`.
Verify: `bun test integrations/tests/lens.test.ts` — the pull case's fixture annotations carry no asset field and still parse.

### C2 — The observed asset is singular `target.replacement_image`, not an enumerable set
Recommendation: Type one optional replacement image, not an `assets[]` array.
Evidence: `integrations/tests/lens.test.ts:replacementImageAnnotations` is the repo's only observed asset payload: `target.replacement_image = {url, format, width, height, size_bytes, uploaded_at}`, one object under an `element` target.
Smallest safe change: `LensReplacementImage` interface plus `replacementImage: LensReplacementImage | null` on `LensAnnotation`.
Verify: an array-shaped field has no producer to populate it; `SERIES.md` `## Series Context` forbids inventing producer data to satisfy a consumer.

### C3 — The markdown artifact already emits every asset field; the defect is labeling, not loss
Recommendation: Treat this leaf as a discoverability fix, not a data-recovery fix.
Evidence: `integrations/lens/shared.ts:buildLensMarkdown` emits `- Target payload:` followed by `JSON.stringify(annotation.target, null, 2)` in full; `integrations/tests/lens.test.ts` line 639-644 already asserts `"url"`, `"format"`, `"width"`, `"height"`, `"size_bytes"`, and `"uploaded_at"` all reach the markdown.
Smallest safe change: Add one labeled line beside the existing dump; delete nothing.
Verify: that existing test keeps passing unchanged after the edit.

### C4 — `formatTargetSummary` is the lossy one-liner, and it should not be the fix site
Recommendation: Add a sibling `- Replacement image:` line in `buildLensMarkdown`; leave `formatTargetSummary` alone.
Evidence: `integrations/lens/shared.ts:formatTargetSummary` returns `#hero` for the asset-bearing fixture — correct as a *target* summary, and it is asserted verbatim by five `- Target: ...` expectations in `integrations/tests/lens.test.ts` lines 575-579.
Smallest safe change: New line emitted only when the image is present, so asset-free annotations render byte-identical.
Verify: `bun test integrations/tests/lens.test.ts` with the five `- Target:` assertions untouched.

### C5 — Assets must stay inside `target`; the typed field is a projection, never a move
Recommendation: Keep `target` byte-identical and derive the typed field from it.
Evidence: `integrations/lens/commands/resolve.ts` lines 14 and 55-57 rebuild `{comment, targetType, target}` from the snapshot and recompute `annotationFingerprint`, refusing the PATCH on mismatch (line 93-96); `integrations/tests/lens.test.ts:expectedSnapshotBytes` asserts the snapshot serializes `annotations` whole.
Smallest safe change: `parseLensAnnotation` adds a field and mutates nothing it already returns.
Verify: recompute the fingerprint over a snapshot written before and after the change — identical, because the fingerprint reads only `comment`, `targetType`, and `target`.

### C6 — The brief's named acceptance command does not touch this surface
Recommendation: Move acceptance to `integrations/tests/lens.test.ts` and keep `test:lens-connector` only as a no-regression run.
Evidence: `bun run test:lens-connector` ran green here at 43/43 cases, all handoff, gallery, review-state, partner-identity, and halt-code cases in `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`; none of them import `integrations/lens/shared.ts`. The pull and artifact surface is covered by `describe('lens pull')` in `integrations/tests/lens.test.ts`, reached by `bun run test:integrations`.
Smallest safe change: Extend the existing `describe('lens pull')` block; add no new test file.
Verify: `bun test integrations/tests/lens.test.ts` and `bun run test:lens-connector`, both green.

### C7 — A real-annotation acceptance is satisfiable in-repo; a live pull is not
Recommendation: Satisfy "one with attachments, one without" with the existing fixture pair rather than a credentialed live pull.
Evidence: `integrations/tests/lens.test.ts:replacementImageAnnotations` is a captured real payload shape; the asset-free case already exists in the same file's five-annotation pull fixture. `integrations/lens/README.md` shows the API is an external Workers deployment reached with a minted key, so a live pull is neither deterministic nor CI-reachable.
Smallest safe change: Add one asserting case for the labeled line and the typed field; reuse both existing fixtures.
Verify: `bun test integrations/tests/lens.test.ts` passes with no network access.

# Recommended Direction

Type `target.replacement_image` as an optional projection on `LensAnnotation`, leaving `target` untouched, and emit one labeled `- Replacement image:` line in `buildLensMarkdown` beside the payload dump it already prints. Acceptance moves to `integrations/tests/lens.test.ts`.

# Simpler Alternative

Markdown line only, no typed field. Rejected: the parsed object is what `design-create-mockup` `whole-skill-mockup-refine` and `dev-build-astro` `apply-site-annotations` consume, and leaving the image inside an untyped `Record<string, unknown>` keeps it undiscoverable to exactly the consumers this series exists to reconnect. The reverse-only alternative — typed field, no markdown line — is rejected because the markdown is what an operator reads.

# Checklist

- Ground first: `integrations/lens/shared.ts` (`LensAnnotation`, `parseLensAnnotation`, `formatTargetSummary`, `buildLensMarkdown`, `writeLensArtifacts`), `integrations/tests/lens.test.ts` (`replacementImageAnnotations`, `describe('lens pull')`), `integrations/lens/commands/resolve.ts` lines 14-96.
- Add `LensReplacementImage` and the nullable projection field. Basis: C1, C2.
- Derive it in `parseLensAnnotation` without touching `target`. Basis: C5.
- Emit the labeled markdown line only when present. Basis: C3, C4.
- Extend `describe('lens pull')` with the asset and no-asset assertions. Basis: C6, C7.

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
| --- | --- | --- | --- | --- | --- |
| F1 | Where the typed asset data lives | A projection on `LensAnnotation` derived from `target`, with `target` byte-identical | The fingerprint contract reads `target` directly | If assets are moved out of `target`, every recorded `applied-annotations` fingerprint stops matching and `resolve` refuses the PATCH | C5 |
| F2 | Shape of the typed field | One optional `replacementImage`, not an `assets[]` array | The only observed producer payload carries a single `replacement_image` object | If typed as an array, the field is populated by invented producer data and violates the series constraint | C1, C2 |
| F3 | Which surface gets the summary signal | A new labeled line in `buildLensMarkdown`, not a change to `formatTargetSummary` | `formatTargetSummary` is the target one-liner and is asserted verbatim five times | If `formatTargetSummary` is changed, the five `- Target:` assertions break and asset-free annotations stop rendering unchanged | C3, C4 |
| F4 | Which suite proves acceptance | `integrations/tests/lens.test.ts` via `bun run test:integrations` | `test:lens-connector` covers the skill, not the integration module | If acceptance stays on `test:lens-connector`, the leaf merges green with zero coverage of the changed code | C6 |
| F5 | How the real-annotation acceptance is met | The captured fixture pair already in `lens.test.ts` | The API is an external credentialed Workers deployment | If a live pull is required, acceptance is unreproducible in CI and the leaf parks on credentials | C7 |

## Outside Frame

`bunx tsc -p tsconfig.fingerprint.json --noEmit` fails with four `TS2307` errors: `shared/annotation-fingerprint` and `shared/html-entities` are imported by `integrations/lens/commands/resolve.ts`, `integrations/lens/closure-proof.ts`, `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts`, and `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts`, but `shared/` is absent from disk and untracked in git. This is pre-existing and outside this leaf's scope; it is recorded because it means the fingerprint-stability claim in C5 and F1 is proved by reading `resolve.ts` and by snapshot-byte comparison, not by running that typecheck. It is not a decision and no row holds it.

## Rebuttal Addendum

### Rebuttal Round 1

**A2 (b-F1 vs my F2) — conceded.** My C2 typed one optional `replacementImage` on the evidence that `integrations/tests/lens.test.ts:replacementImageAnnotations` is the repo's only observed asset payload. That was a one-source read. `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` line 116 names both `target.replacement_image` and `target.replacement_images` as the keys the refine consumer normalizes, and its Step 2 internal record field is plural. Under the grounding truth split, key names are vocabulary and the configured doc wins; the plural key is documented producer contract, not invented producer data, so my C2's stated risk does not fire. C2 is amended: the typed field is b's required `assets: LensAnnotationAssetReference[]`, empty when absent. b-F1's own risk — plural payloads unrepresentable without lossy branching — is the live one.

**A1 (b-F2 vs my F1) — adopted, with one grounding confirmation.** Once A2 concedes plural, my F1 and b-F2 decide the same thing and agree: derive the typed field from `target` and leave `target` byte-identical. My C5 stands unchanged as the reason (`integrations/lens/commands/resolve.ts` rebuilds `{comment, targetType, target}` and recomputes the fingerprint), and `whole-skill-mockup-refine.md`'s pinned fingerprint recipe states the same contract in prose, including that `replacement_image(s)` live inside `target` so image swaps need no special case. b's C2 names `parseAnnotationTarget` as the projection site; that symbol is live at `integrations/lens/shared.ts:67` and is already the single parse of `target_json`, so the projection reuses an existing seam rather than adding one. Adopted as written, including url-only projection with metadata left in `target` — that is the smaller change and still satisfies the brief's "count and asset references".

**A7 (b `## Outside Frame`) — adopt.** OF3 is my F5/C7 reached independently: fixtures prove connector handling, a live credentialed pull is not CI-reachable. OF1's bound is now closed rather than open — `whole-skill-mockup-refine.md` line 116 is the authoritative documented key list, and it is exactly the two keys, so "broader attachment keys require producer evidence" holds as a scope fence. OF2 records a doc absence that bears on no fork here and changes nothing I contest.

**Not contested.** My F3/F4/F5 and b-F3/b-F4 were matched `agree` or left unmatched by the matcher and are outside this round's scope.

## Grounding Anchors

- `integrations/lens/shared.ts` - the parsed annotation type, target summary formatter, markdown builder, and artifact writer.
- `integrations/lens/commands/pull.ts` - the pull path that maps responses and writes both artifacts.
- `integrations/lens/commands/resolve.ts` - the fingerprint recomputation that constrains any change to `target`.
- `integrations/tests/lens.test.ts` - the observed asset payload fixture and the existing pull coverage.
- `integrations/lens/README.md` - the documented `/v1` annotation field list and artifact contract.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` - the suite `test:lens-connector` actually runs.
- `.claude/docs/reference-index.md` - index rows for the lens integration, connector skill, and shared fingerprint module.
- `.claude/docs/framework-overview.md` - the integrations-layer contract at `integrations/`.
- `.claude/docs/llm-context.md` - the `integrations/` placement statement.

## Doc/Code Tensions

- `.claude/docs/reference-index.md` indexes `shared/annotation-fingerprint/index.ts` and `shared/html-entities/index.ts`, and `tsconfig.fingerprint.json` includes `shared/**/*.ts`, but `shared/` does not exist on disk and `git ls-files shared` is empty. Four live imports break; `bunx tsc -p tsconfig.fingerprint.json --noEmit` reports them as `TS2307`.
- The brief's `## Deliverables` and `## Acceptance Criteria` name `bun run test:lens-connector` and describe an enumerable asset set with a count. Live code carries one `replacement_image` object, and that command exercises none of the changed surface. Resolved in favor of live code per C2 and C6.
- The brief states the summary "omits" assets. `buildLensMarkdown` already prints the whole `target` payload including every asset field. Resolved to: the artifact carries the data unlabeled, and the one-line summary carries no signal.

## Addendum Log

- 2026-08-24: slot A unified position written from the live `integrations/lens/` scan; interview scan clean.
