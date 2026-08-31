# Implementation Brief

Series: `issues/open/satellite-producer-contracts/SERIES.md`
Phase: `01-producer-contracts`
Issue root: `issues/open/satellite-producer-contracts/01-producer-contracts/04p-lossy-annotation-summary/`

## Inherited Intent Snapshot

- Requested change: The Lens review connector preserves client-uploaded image assets in the raw pulled payload but omits them from the summary it renders and from the parsed annotation type, so image annotations read as text-only and attachments are silently skipped.
- Execution outcome sought: `LensAnnotation` carries a typed asset collection projected from `target`, and the pulled markdown artifact names attached assets with a count and their URLs.
- Why this implementation matters now: see `SERIES.md` `## Series Context`
- Constraints and exclusions: see `## Constraints` below and `planning/plan.md` `## Constraints And Exclusions`
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Decision trigger: Whether attached assets become a typed field on the parsed annotation or are surfaced only in the rendered summary.
- Execution trigger: This combined synthesis. The unified lane has no separate planning approval.

## Scope

- `integrations/lens/shared.ts` — `LensAnnotation`, `parseLensAnnotation`, `buildLensMarkdown`. The only production edit surface.
- `integrations/tests/lens-annotation-assets.test.ts` — the authored acceptance suite for this leaf.
- `integrations/tests/lens.test.ts` — `replacementImageAnnotations` only, which constructs a `LensAnnotation` literal and must satisfy the new required field.

## Non-Goals

Authentication, the upload path, the review API, `integrations/lens/commands/pull.ts`, `integrations/lens/commands/resolve.ts`, and every consumer repository stay untouched. No previously-missed image is placed into any consumer repo.

## Inputs Reviewed

`planning/plan.md`; `planning/a.md` and `planning/b.md` with both round-1 rebuttal addenda; `planning/alignment.yaml` (7 rows, escalation `none`); the live surfaces in `## Grounding Anchors`.

## Decisions

### D1 — Which surface gets the summary signal

| Source | Decision | Choice | Why | Risk |
| --- | --- | --- | --- | --- |
| a-F3 | Which surface gets the summary signal | A new labeled line in `buildLensMarkdown`, not a change to `formatTargetSummary` | `formatTargetSummary` is the target one-liner and is asserted verbatim five times | If `formatTargetSummary` is changed, the five `- Target:` assertions break and asset-free annotations stop rendering unchanged |
| b-F3 | Where the Markdown indicator belongs | Conditional count and URL block after `- Target:` and before `- Target payload:` | Assets become visible without changing the established target summary | If decided by rewriting `- Target:`, existing asset-free summary assertions regress |

### D2 — Which suite proves acceptance

| Source | Decision | Choice | Why | Risk |
| --- | --- | --- | --- | --- |
| a-F4 | Which suite proves acceptance | `integrations/tests/lens.test.ts` via `bun run test:integrations` | `test:lens-connector` covers the skill, not the integration module | If acceptance stays on `test:lens-connector`, the leaf merges green with zero coverage of the changed code |
| b-F4 | Which test command proves the change | `bun run test:integrations` with mocked pull payloads containing assets and no assets | That suite executes the changed integration parser and artifact writer | If decided as only `bun run test:lens-connector`, the changed module can remain unexecuted while verification passes |

### D3 — Asset data is a projection from `target`, never a move (alignment A1: a-F1 vs b-F2)

Ruling: derive the typed field inside `parseLensAnnotation` from the already-parsed `target`, and leave `target` byte-identical. Evidence: `a-C5` and `b-C2`/`b-C5` reached this independently, and `b`'s rebuttal conceded it outright. `integrations/lens/commands/resolve.ts:readAnnotationsSnapshot` rebuilds `{comment, targetType, target}` from the snapshot and the fingerprint recipe pinned in `whole-skill-mockup-refine.md` reads exactly those three fields, so a moved asset breaks every recorded `applied-annotations` fingerprint. Losing option: adding a top-level asset field to the wire response, rejected because `LensAnnotationResponse` declares no such field and no producer evidence supports one.

Consequence: `parseAnnotationTarget` stays the single parse of `target_json`; the projection reads its output and adds a field beside `target`.

### D4 — The typed field is a required collection (alignment A2: a-F2 vs b-F1)

Ruling: `assets: LensAnnotationAssetReference[]`, required, empty array when no asset is present, carrying `url: string` only. Losing option: slot A's optional singular `replacementImage`, withdrawn by A's own rebuttal. Evidence: `b-C1` names the required-collection shape; `a`'s rebuttal conceded on `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` line 116, which names both `target.replacement_image` and `target.replacement_images` as the keys its consumer normalizes, and whose Step 2 internal record field is plural. A required array makes the empty case unrepresentable as `undefined`, which is what stops a consumer silently skipping assets — the defect this leaf exists to fix.

Consequence: producer metadata (`format`, `width`, `height`, `size_bytes`, `uploaded_at`) stays in `target` and is not promoted. `integrations/tests/lens.test.ts:replacementImageAnnotations` builds a `LensAnnotation` literal and must gain the field.

### D5 — Both documented keys are parsed from the first commit

Ruling: `parseLensAnnotation` reads `target.replacement_image` and `target.replacement_images` in the same change. Slot B's rebuttal proposed narrowing to the observed singular key until a plural producer fixture exists; that narrowing is rejected. `whole-skill-mockup-refine.md` line 116 is a repository consumer contract naming both keys, so reading the plural key tolerates a documented shape rather than inventing producer data, and the grill-locked `decline_new_stores` and smallest-safe-change posture are both satisfied — the plural branch is one `Array.isArray` check. Shipping the singular key alone reproduces this leaf's own defect for a payload the repository already documents. Losing option: singular-only now, plural later, which costs a second change to the same three symbols. The plural acceptance case is constructed from that documented key, and `## Risks And Open Questions` records that no captured plural payload exists.

### D6 — Real-annotation acceptance is met by fixtures, not a live pull (alignment A5, adopted by B)

Ruling: the brief's "one real annotation with attachments and one without" is satisfied by the captured payload shape in `integrations/tests/lens.test.ts:replacementImageAnnotations` and an asset-free counterpart, both driven through `parseLensAnnotation`. Evidence: `a-C7`, adopted by B, and `b`'s OF3. The Lens API is an external credentialed Workers deployment, so a live pull is neither deterministic nor CI-reachable. Consequence: no acceptance clause in this plan depends on network access or credentials.

## Ground First

- [x] `integrations/lens/shared.ts:LensAnnotation` (line 11 snapshot-relative) — the interface gaining the field. Live reality wins over these line numbers; report any difference.
- [x] `integrations/lens/shared.ts:parseAnnotationTarget` (line 67) — the single parse of `target_json`; the projection reads its return value.
- [x] `integrations/lens/shared.ts:parseLensAnnotation` (line 82) — the mapping the field is added to.
- [x] `integrations/lens/shared.ts:buildLensMarkdown` (line 925) — specifically the `- Target:` / `- Target payload:` push pair, which is where the new block goes.
- [x] `integrations/lens/shared.ts:formatTargetSummary` (line 888) — read to confirm it is NOT edited (D1).
- [x] `integrations/tests/lens.test.ts:replacementImageAnnotations` (line 321) — the `LensAnnotation` literal that must gain `assets`.
- [x] `integrations/tests/lens-annotation-assets.test.ts` — the authored acceptance suite; read it before editing production code, because it fixes the field name, the block wording, and the block position.

## Execution Packets

### Packet P1 — Project attached assets onto the parsed annotation and into the markdown artifact

grade: contract
Basis: D1, D2, D3, D4, D5, D6
acceptance: llm-reviewed

#### Context

`parseLensAnnotation` already parses `target_json` exactly once through `parseAnnotationTarget` and returns a `LensAnnotation` whose `target` is the raw bag. `buildLensMarkdown` prints a `- Target:` one-liner and then dumps the whole target payload, so the asset URLs already reach the artifact — unlabeled and buried. This packet adds a typed projection beside `target` and one labeled block above the dump. It changes no behavior in `pull.ts` or `resolve.ts`.

#### Ground first

- [x] Read `## Ground First` above in full before the first edit.

#### Checklist

- [x] `integrations/lens/shared.ts` — add an exported `LensAnnotationAssetReference` interface with a single `url: string` field, declared beside `LensAnnotation` and following the existing `Lens<Thing>` naming used throughout the module.
- [x] `integrations/lens/shared.ts` — add a required `assets: LensAnnotationAssetReference[]` field to `LensAnnotation`, positioned immediately after `target`.
- [x] `integrations/lens/shared.ts` — add a module-private helper that takes the parsed target bag and returns `LensAnnotationAssetReference[]`. Shape: read `target.replacement_image`; when it is a non-null object with a non-empty string `url`, emit one reference. Read `target.replacement_images`; when it is an array, emit one reference per element that is a non-null object with a non-empty string `url`, in payload order. Singular results come before plural results. Neither key present, or present in any other shape, yields `[]`. Do not deduplicate, do not read any other key, and do not throw.
- [x] `integrations/lens/shared.ts:parseLensAnnotation` — parse the target once into a local, pass that local to both the existing `target:` field and the new helper, and set `assets:` from the helper. Before shape: `target: parseAnnotationTarget(raw.id, raw.target_json)`. After shape: a `const target = parseAnnotationTarget(raw.id, raw.target_json)` above the returned object literal, with `target,` and `assets: <helper>(target),` inside it. The returned `target` reference must be the same object the helper read; do not clone, copy, or re-serialize it.
- [x] `integrations/lens/shared.ts:buildLensMarkdown` — in the per-annotation loop, between the existing `- Target:` push and the existing `- Target payload:` push, add a conditional block. When `annotation.assets.length > 0`, push `- Attached assets: <count>` and then one line per asset of the form `    - <url>` (four leading spaces, matching the indentation the target payload dump already uses). When the collection is empty, push nothing, so an asset-free annotation renders byte-identical to today.
- [x] `integrations/lens/shared.ts:formatTargetSummary` — leave unchanged. Confirm by diff.
- [x] `integrations/tests/lens.test.ts` — in `replacementImageAnnotations`, add `assets: [{ url: 'https://cdn.example.com/hero.webp' }]` to the returned `LensAnnotation` literal so it satisfies the required field. Change nothing else in this file.
- [x] `integrations/tests/lens-annotation-assets.test.ts` — do not edit. It is the authored acceptance suite and the Gate below refuses any drift in it.

#### Constraints

- Do not edit `integrations/lens/commands/pull.ts`, `integrations/lens/commands/resolve.ts`, `integrations/lens/closure-proof.ts`, authentication, the upload path, or any consumer repository.
- Do not promote `format`, `width`, `height`, `size_bytes`, or `uploaded_at` onto the typed collection. They stay in `target` (D4).
- Do not remove, reorder, or rewrite any key inside `target`; the fingerprint in `resolve.ts` reads it directly (D3).
- Do not change `formatTargetSummary` or any existing `- Target:` output (D1).
- Advisory quality standards applying to this surface, as execution constraints: the asset helper stays at cyclomatic complexity ≤ 10 and nesting depth ≤ 4 (it is two guarded reads, so this is met by writing it flat rather than nesting the array branch inside the singular branch); the helper takes one parameter; no new unused export — `LensAnnotationAssetReference` is consumed by `LensAnnotation` and by the acceptance suite; no clone of the existing target-parsing logic, which is why the packet reuses `parseAnnotationTarget` rather than parsing `target_json` a second time.
- `bunx tsc -p tsconfig.fingerprint.json --noEmit` is outside this leaf's acceptance scope. The live flattened `shared/annotation-fingerprint.ts` and `shared/html-entities.ts` modules type-check successfully; no fingerprint module changes belong to P1.

#### Acceptance

Every clause below is decided by `integrations/tests/lens-annotation-assets.test.ts`, whose verbatim source is already in the worktree at that path:

1. Singular `target.replacement_image` projects to a one-element `assets` array carrying only the url.
2. Plural `target.replacement_images` projects to one reference per element, in payload order.
3. Neither key present projects to `[]`.
4. The parsed `target` serializes byte-identically to the producer payload.
5. The markdown block renders as `- Attached assets: <count>` immediately after `- Target:`, one `    - <url>` line per asset, and `- Target payload:` immediately after the last url line.
6. An asset-free annotation renders `- Target payload:` immediately after `- Target:` and emits no `- Attached assets:` line.

Synthesis probe (executed at authoring time; 7 tests loaded and ran, 5 red against unimplemented code, 2 already green):
`bun test ./integrations/tests/lens-annotation-assets.test.ts`

Gate (refuses authored-test drift, then runs the suite):
`sha256sum -c <<< "137f69cccede1fc2f2e5b2d742c0bf1279880b41ce90500a7a0059c1143d451c *integrations/tests/lens-annotation-assets.test.ts" && bun run test:integrations`

This packet is `llm-reviewed`, not `machine-covered`: the authored tests fix the field name `assets` and every rendered string, but they do not decide the exported interface name `LensAnnotationAssetReference` or its placement beside `LensAnnotation`. A reader judges that clause.

#### Done

`bun run test:integrations` is green, the Gate's byte-identity check passes, and `git --no-pager diff --stat` shows exactly `integrations/lens/shared.ts`, `integrations/tests/lens-annotation-assets.test.ts`, and `integrations/tests/lens.test.ts` changed.

## Constraints

- Edit authority is the paths named in P1's Checklist and nothing else.
- Deferred, owned elsewhere: fingerprint-module changes remain outside this leaf. The live flattened `shared/annotation-fingerprint.ts` and `shared/html-entities.ts` modules already type-check, and no changes to them belong here.
- `integrations/tests/lens-annotation-assets.test.ts` is authored judgment, not executor work product. Any change to it invalidates the Gate.

## Verification

1. `bun test ./integrations/tests/lens-annotation-assets.test.ts` — the authored acceptance suite, all 7 green.
2. `bun run test:integrations` — the whole integration surface, proving `describe('lens pull')` and the existing snapshot-bytes and `- Target:` assertions in `integrations/tests/lens.test.ts` did not regress.
3. `bun run test:lens-connector` — no-regression only; it does not import the changed module (`a-C6`).
4. `bun run quality:maintainer:diff` — the diff-scoped advisory gate, mid-cycle. The changed surfaces are one integration module and its tests, so repository-wide `quality:maintainer` is not owed at merge for this leaf.
5. Walk-through: run the existing `lens pull` test path and read the produced `annotations.latest.md`. Expected observable result — the `ann_image` block reads `- Target: #hero`, then `- Attached assets: 1`, then `    - https://cdn.example.com/hero.webp`, then the unchanged `- Target payload:` dump; the four asset-free annotations in the same artifact are byte-identical to their pre-change rendering.

## Acceptance Criteria

An annotation carrying client-uploaded images exposes them as a typed enumerable `assets` collection on the parsed object and names them in the markdown artifact with a count and their URLs; an annotation without assets parses to an empty collection and renders exactly as before; `target` is byte-identical through the projection so `resolve` fingerprints keep matching; and both the asset-bearing and asset-free cases are proved by `bun run test:integrations` without network access.

## Done Means

`integrations/lens/shared.ts`, `integrations/tests/lens-annotation-assets.test.ts`, and `integrations/tests/lens.test.ts` are the only changed files, the six acceptance clauses in P1 hold, and every command in `## Verification` has been run with its result recorded.

## Risks And Open Questions

- No captured plural `replacement_images` payload exists in this repository. D5 parses the key on the strength of the consumer contract at `whole-skill-mockup-refine.md` line 116, and the plural acceptance case is constructed from that documented key rather than from an observed producer response. If a live plural payload later proves a different element shape, the helper's plural branch is the single place that changes.
- Adding a required field to `LensAnnotation` changes the bytes of `annotations.latest.json` for every future pull. `resolve.ts:readAnnotationsSnapshot` reads only `comment`, `targetType`, and `target` from that file, so fingerprints are unaffected, and `expectedSnapshotBytes` derives from the same object it asserts against, so it stays self-consistent. Any external consumer parsing that snapshot with a closed schema would see a new key.

## Grounding Anchors

- `integrations/lens/shared.ts` - the parsed annotation type, the single `target_json` parse, the target summary formatter, and the markdown builder.
- `integrations/lens/commands/resolve.ts` - `readAnnotationsSnapshot`, which constrains any change to `target`.
- `integrations/lens/commands/pull.ts` - the pull path, confirmed unchanged by this plan.
- `integrations/tests/lens.test.ts` - the captured asset payload fixture, the snapshot-bytes assertion, and the five `- Target:` assertions.
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` - the consumer contract naming both replacement-image keys and the pinned fingerprint recipe.
- `package.json` - `test:integrations`, `test:lens-connector`, and `quality:maintainer:diff` script definitions.
- `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/docs/reference-index.md` - the `integrations/` placement and vocabulary source.

## Doc/Code Tensions

- `.claude/docs/reference-index.md` names `shared/annotation-fingerprint/index.ts` and `shared/html-entities/index.ts` in directory form at lines 348 and 349 (also cited at 94, 104, and 744), while disk carries the tracked flat modules `shared/annotation-fingerprint.ts` and `shared/html-entities.ts`; `bunx tsc -p tsconfig.fingerprint.json --noEmit` passes. This documentation path-shape drift is outside this leaf, so the index remains untouched.
- `planning/plan.md` `## Deliverables` names `bun run test:lens-connector` as the acceptance command, but that suite imports none of the changed module. Resolved in favor of live code by D2.
- `planning/plan.md` states the summary "omits" assets. `buildLensMarkdown` already prints the whole target payload including every asset field. Resolved to: the artifact carries the data unlabeled, and the one-line summary carries no signal. This is a discoverability fix (`a-C3`), which is why no data-recovery work appears in P1.

### Quality Self-Check

Assessed `integrations/lens/shared.ts` and `integrations/tests/lens.test.ts` as Tier 1 changed surfaces. `bun run quality:maintainer:diff` completed with exit 0 as V-07. The changed integration paths were reported as ignored by that diff gate, so the changed helper was hand-measured against the advisory standards.

- AQ-COMPLEXITY-01 — Complexity — `projectAnnotationAssets` measures 8 cyclomatic points against the plan's maximum of 10 after the ordered candidate-list projection. It has 21 body lines, one parameter, and maximum nesting depth 3, within the 50-line, three-parameter, and four-level limits. `LensAnnotationAssetReference` is consumed by `LensAnnotation` and the authored acceptance suite. No measured Tier 1 threshold is exceeded.

## Review Addendum

### Review - A

- Checked by slot: A
- Last review date: 2026-08-25
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Delta-scoped recheck (inspector 1) at `C-ready`; no broad-re-review trigger fired. The `recordedPlanHash` mismatch was opened live: the repair is confined to the two findings and amends no non-review contract, and `git --no-pager diff --stat d6aedbaf..HEAD` still shows exactly the three integration files, so no overreach. Both required fixes verified closed — `bunx tsc -p tsconfig.fingerprint.json --noEmit` exits 0 in the worktree and no sentence now claims `shared/` absent or that typecheck red, while the reference-index directory-form drift the rewritten bullet records is confirmed live at `.claude/docs/reference-index.md:348-349` against flat `shared/annotation-fingerprint.ts` and `shared/html-entities.ts`; both Done clauses now name the authored acceptance suite. Production surface unchanged since the first check and re-read against D1/D3/D4/D5: same `target` object reference, `formatTargetSummary` untouched, block placed between `- Target:` and `- Target payload:`. Evidence reused: R-00 (V-16, full merge gate, `mergeGate.kind: satisfied`; memo-adopted legitimately because the maintainer gate's analyzed scope is `issues/.scripts`, which this change does not touch), R-05 (V-14, diff-scoped gate over the cycle delta). Evidence reproduced in this pass: the fingerprint typecheck (exit 0), R-02 (7 pass / 0 fail) and R-03 (225 pass / 0 fail).

#### Fix Checklist

- [x] `## Doc/Code Tensions` bullet 1 asserts a codebase contract that is false at the reviewed revision: `shared/` is neither absent nor untracked, and the typecheck it declares red is green.
  - [x] `shared/annotation-fingerprint.ts` and `shared/html-entities.ts` are tracked and present, added by `c07ee1f2` which is an ancestor of the review base `d6aedbaf`. `bunx tsc -p tsconfig.fingerprint.json --noEmit` exits 0 in the worktree.
  - [x] Rewrite the bullet to record the drift that is actually live: `.claude/docs/reference-index.md` lines 348 and 349 (cited again at 94, 104, 744) name `shared/annotation-fingerprint/index.ts` and `shared/html-entities/index.ts` in directory form, while disk carries flat `shared/annotation-fingerprint.ts` and `shared/html-entities.ts`. Do not edit the index; it is outside this leaf's edit authority under `## Constraints`.
  - [x] Remove the derived claims the false bullet supports: the P1 `#### Constraints` line beginning "The failing `bunx tsc -p tsconfig.fingerprint.json --noEmit` run recorded in `## Doc/Code Tensions` is pre-existing and out of scope", and the `## Constraints` bullet "Deferred, owned elsewhere: the missing `shared/` directory that breaks `tsconfig.fingerprint.json`". That typecheck is the one gate covering `resolve.ts`, the file D3's fingerprint-stability ruling rests on, and retiring it on a false premise is a verification gap.
  - [x] Acceptance check: `bunx tsc -p tsconfig.fingerprint.json --noEmit` in the worktree exits 0, and no sentence in `implementation/plan.md` claims `shared/` is absent or that this typecheck is red.
- [x] P1 `#### Done` and `## Done Means` name a two-file change set that the reviewed diff cannot satisfy.
  - [x] Both clauses say `git --no-pager diff --stat` shows exactly `integrations/lens/shared.ts` and `integrations/tests/lens.test.ts`. Against base `d6aedbaf` the range shows three files; `integrations/tests/lens-annotation-assets.test.ts` is new in it. This is a stale clause, not overscope: the suite is pre-authorized by `## Scope` and by P1's own do-not-edit checklist row.
  - [x] Add `integrations/tests/lens-annotation-assets.test.ts` to both clauses so the stated Done criterion is checkable.
  - [x] Acceptance check: `git --no-pager diff --stat d6aedbaf..HEAD -- integrations/` lists exactly the three files the Done clauses name.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-01 — low — Complexity — the implementation pass's own measurement of `projectAnnotationAssets` is confirmed: 8 cyclomatic points, one parameter, nesting depth 3, all inside the plan's declared limits. No threshold is exceeded. One line of the helper is effect-free: the `!Array.isArray(entry)` guard at `integrations/lens/shared.ts:93` rejects nothing the following `typeof url === 'string'` check does not already reject, since an array carries no string `url`. Verified against all nine payload shapes probed in this pass.

### Review - B

- Checked by slot: B
- Last review date: 2026-08-25
- Merge readiness: merge-ready, advanced to D-merge
- Summary: Delta-scoped inspector-2 verification at `C-ready`; `verification.changedSinceRecorded` is empty and the plan-hash change is confined to inspector A's two repaired assertions. Both required fixes are verified closed: the live flattened shared modules and passing fingerprint typecheck are recorded accurately, and both Done clauses name the three-file implementation diff. No new finding, regression, or overreach was found. Reproduced R-02 (7 pass / 0 fail), R-03 (225 pass / 0 fail), the 43-case connector fixtures, the diff quality gate, and the fingerprint typecheck; reused R-00/V-16.

#### Fix Checklist

No required fixes.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

No threshold exceeded for this delta.

## Addendum Log

- 2026-08-24: scaffolded at series materialization; awaiting planning approval.
- 2026-08-24: unified synthesis. Alignment `contested` with 7 rows, escalation `none`. Forks preserved: A1 (a-F1 vs b-F2, asset data source and retention) ruled by D3 with both sides converged and B conceding in rebuttal; A2 (a-F2 vs b-F1, typed shape) ruled by D4 for B's required collection, A having withdrawn its optional singular shape on the `whole-skill-mockup-refine.md` line 116 evidence. Unmatched rows A5, A6, A7 all recorded `adopt`; A5 carried into D6, A6 and A7 carried into `## Risks And Open Questions` and `## Doc/Code Tensions` rather than into a decision. No `agree` row was vetoed.
- 2026-08-24: cross-row interaction found by the judge and ruled as D5. B's round-1 rebuttal narrowed its own F1/F2 to the singular key only, after A had conceded the plural key on doc evidence — a divergence introduced after the alignment was taken, so no row holds it. Ruled for parsing both keys from the first commit.
- 2026-08-24: tiebreak trail. Grill-locked answers applied first (`smallest_safe_change_bias`, `decline_new_stores`, `park_on_doubt`, recorded in `planning/plan.md` `## Addendum Log`) and they settled D5's scope objection. `issues/precedents.md` is absent, so it records as `absent` and carried no obligation; D3 through D6 rest on the seed posture and own judgment, in that order.
- 2026-08-24: `integrations/tests/lens-annotation-assets.test.ts` authored as P1's acceptance and probed in-tree before the packet was accepted: 7 tests loaded and executed, 5 red against unimplemented code, 2 already green.
- 2026-08-24: implementation pass resumed after fresh V-05 evidence; P1 is present, V-09 and V-10 are green, and the active Quality Self-Check records AQ-COMPLEXITY-01 for QA review.
- 2026-08-24: QA repair consolidated singular and plural asset projection into one ordered loop; the focused acceptance suite and a delta QA review remain required before finalization.
- 2026-08-25: slot A inspector-1 broad first check at `C-ready`. Two required fixes, both stale plan assertions; no production defect found. All nine risk claims in `planning/alignment.yaml` answered: eight refuted, one refuted with the residual already recorded in `## Risks And Open Questions`. Both `house-rule-debt` blocks (`09ed3282`, `8f09589f`) re-priced at zero residual cost — the wall they deferred is gone and the gates they blocked are green. Advisory: 1 item, low severity; measurement gap is that both quality gates are vacuous for this change because `integrations/` sits outside the maintainer gate's analyzed scope, which the Quality Self-Check already discloses and hand-compensates. Composed `C-ready -> C-fix`.
- 2026-08-25: repair pass corrected the stale shared-module/typecheck tension and updated both Done clauses to include the authored acceptance suite; the two required plan fixes are checked off.
- 2026-08-25: slot A inspector-1 delta-scoped recheck at `C-ready`. Both required fixes verified closed against their own acceptance checks; no new finding, no regression, no overreach. Advisory: 1 item carried forward, low severity; measurement gap unchanged — `integrations/` sits outside the maintainer gate's analyzed scope, which the Quality Self-Check discloses and hand-compensates. Verdict merge-ready; composed target equals current phase, so no `transition` written.
- 2026-08-25: slot B inspector-2 delta verification at `C-ready`. The changed-since-recorded slice was empty; both slot A required fixes were verified closed, with no new finding, regression, or overreach. Reproduced R-02, R-03, R-04, R-05, and the fingerprint typecheck; reused R-00/V-16. Verdict merge-ready; the second verdict advanced the issue to `D-merge`.
