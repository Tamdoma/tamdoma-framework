# Worker brief 2 — render coverage role projection (plan U2)

Worktree: /home/ivan/.akrogon/worktrees/framework/coverage-roles-u2

## 1. Goal

Rebuild render coverage's expected-copy projection so it is driven by the field-role registry and the composition the build consumed — not a scalar skip list. Plan decisions D1, D2, D4, D5, D7. The vocabulary `field_roles`/`SectionFieldRole` (worker 1's output) is already on this HEAD.

## 2. Acceptance criteria

1. `data-extractor.ts` classifies every scalar leaf of each data file by coverage path (`entry.leaf`, repeaters collapsed to `[]`) as copy / link / asset / structure / unclassified per the D1 order below; `TYPED_SKIP_KEYS` and the collect-everything skip walk are gone.
2. `CoverageContext` carries `composition_maps_path` resolved from the test-verify handoff's `inputs.composition_maps_path`, then producer handoff `inputs`/`outputs` (first existing, like `project_path`); absent → `RenderCoverageHalt('MISSING_INPUT', ...)` naming `composition_maps_path`.
3. `RouteReport` and `RenderCoverageReport` carry `unclassified: string[]` (coverage paths); a route fails on `missing_count > 0 || unclassified.length > 0`.
4. `WriterSentence.pair?: [string, string]`; `matchSentence` checks `pair` only after the normalized substring match fails, requiring both re-normalized parts as corpus substrings; `toTypedParagraph` sets `pair` when a value has exactly one `": "` with non-empty sides and a label side ≤ 80 chars containing no `.!?`.
5. Prose paragraphs still come only from `content`-keyed copy strings (incl. content-reference dereferencing); every other copy leaf is a typed paragraph, still matched below `MIN_PROSE_CHARS`.

## 3. Read-first

- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` (rewrite of the collection half)
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/{handoff.ts,types.ts,coverage-core.ts,route-pairing.ts}`
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/{types.ts,matcher.ts,normalizer.ts}`
- `.claude/skills/_shared/schemas/section-shape-contract.ts` (`field_roles`, `SectionFieldRole`, `SECTION_SHAPE_BY_ROLE`)
- `.claude/skills/dev-build-astro/kit/contracts.md` `### SectionImage normalization` (:295-322) and entry shape (:13-44)
- `.claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/composition.json` (template-composition-v1: `contentArea.sections[].{consumer,shape,binding:{consumer_id,sources,props,shown}}`, `pages[]`)
- `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/extraction/composition-maps/custom/homepage.json` (composition-v1: `sections[]` no binding)
- `.claude/skills/implement-issue/ponytail.md` — read before editing

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `render-paragraph-coverage/scripts/lib/handoff.ts`
- `render-paragraph-coverage/scripts/lib/types.ts`
- `render-paragraph-coverage/scripts/lib/data-extractor.ts`
- `render-paragraph-coverage/scripts/lib/coverage-core.ts`
- `mockup-paragraph-coverage/scripts/lib/types.ts`
- `mockup-paragraph-coverage/scripts/lib/matcher.ts`

Consumes (already on HEAD): `SECTION_SHAPE_BY_ROLE`, `SECTION_SHAPE_VOCABULARY`, `SectionFieldRole`, `entry.field_roles`.

Changes, verbatim from plan D1/D2/D4/D5/D7:

- `types.ts` (render lib): `CoverageContext.composition_maps_path: string`; `RouteReport.unclassified: string[]`; `RenderCoverageReport.unclassified: string[]`.
- `mockup lib/types.ts`: `WriterSentence.pair?: [string, string]`.
- `matcher.ts`: after the exact `corpus.normalized_text.includes(sentence.normalized)` miss, when `sentence.pair` is set, normalize each side with `normalizeText` and require both as corpus substrings → MATCHED; else MISSING.
- `handoff.ts`: resolve `composition_maps_path` from `testVerifyHandoff.inputs.composition_maps_path` → `producerHandoff.inputs` → `producerHandoff.outputs`, resolved+`existsSync` like `project_path`; absent → `RenderCoverageHalt('MISSING_INPUT', 'no composition_maps_path resolved from test-verify or producer handoff')`.
- `data-extractor.ts`: `extractDataFiles(projectPath: string, compositionMapsPath: string)`. Walk each json data file once, producing `paragraphs: WriterParagraph[]` and `unclassified: string[]` — extend `DataFile` with `unclassified: string[]`.

Classification per scalar leaf (path = dot path, array members collapse to `[]`, e.g. `service-body.images[].treatment.objectFit`):
  0. Page envelope first: the file-root `meta` record's entire subtree, plus file-root scalar keys `slug`, `route`, `pageType`, `id` → `structure`. Every fixture and real page carries `meta`; without this rule `meta.title` reads as unclassified/copy and every run fails.
  1. Entry detection: a record with a string `sectionId` anywhere inside a file's `sections` record or at file root is a section entry; `sectionId`, `parseStatus`, `component`, and every `blocks[].shape` → `structure`.
  2. `SectionImage` member: a record with string `src` AND string `alt` is a SectionImage (canonical members `slot, src, alt, source, treatment.*`; also `caption` falls through to rule 4); its `slot/src/alt/source/treatment.*` leaves → `asset`.
  3. Vocabulary role: leaf path looked up in `field_roles` — first the entry's declared role(s) (composition `shape` or `content_atoms[].role`, else `entry.component` unknown-role → treat as no declared role), then union over every other role (covers storage keys like `items[].service` under a `body-prose` entry). `link`/`asset`/`structure` classify; `copy` continues.
  4. Composition binding: the data file's map (per D2 resolution) binds an entry when `binding.consumer_id` or section `consumer` equals the entry key. Every leaf scalar under a bound entry is copy unless rules 1–3 said otherwise; literal `binding.props` values for keys in `binding.shown` also join the expected set (flatten object literals to leaf scalars) even when absent from the entry.
  5. Archetype prose: file stem in archetype set (`nonindexable-archetypes.json` segments + `404`, already loaded by `loadArchetypeStems`) → leaf scalars under `eyebrow/title/lead/heading/body` anywhere in the file are copy.
  6. Remainder → `unclassified`, path reported.

  Copy strings: `content`-keyed strings keep the existing prose path (content-reference dereference preserved — keep `collectContentStrings`/`isContentReference` semantics for copy-classed `content` values: split lines → `extractParagraphsFromLines`). Every other copy leaf → `toTypedParagraph` (kept as-is, plus the `pair` computation). `link`/`asset`/`structure`/`unclassified` leaves produce no paragraph.

- Map loading in `data-extractor.ts` (new helper, same file): read `custom/<stem>.json` if present else scan `templates/*.json` for one whose `pages[]` contains the stem; first hit wins; unreadable/absent map → entries unbound (rule 4 fails, leaves drop to 6). Composition sections may be `contentArea.sections` (template-composition-v1) or `sections` (composition-v1); roles from `shape` or `content_atoms[].role`; `binding.props` values shaped `{ref: ...}` or `{literal: ...}` — only `literal` contributes expected copy directly.
- `coverage-core.ts`: per-route report gains `unclassified` from the data file's; `status`/`failed_routes` include unclassified non-empty; top-level `unclassified` aggregates.

Non-owned constraint: `pair` and `unclassified` flow through existing types only — no new report files, no new entry points.

Must land first: nothing besides worker-1's contract (on HEAD). Feeds: worker 4's stage-12 variants.

## 5. Do-not, reasons and exceptions

- Do not edit `verify-fixtures.ts`, fixtures, `composition-spine.test.ts` or `run-coverage.ts` — worker 3 owns fixtures/runner wiring; `run-coverage.ts` already calls `runCoverage` which you keep signature-compatible internally.
- Do not change `extractDataFiles`' export name or remove `skippedFiles`; make the second parameter `compositionMapsPath: string` required and pass `context.composition_maps_path` at the `coverage-core.ts` call site. `approved-render-coverage.test.ts` calls `extractDataFiles(projectPath)` — a required second arg leaves that call a type error, which A reconciles after your wave lands; do not touch the test and do not weaken the signature to an optional param (a silent no-composition fallback is exactly what the design forbids).
- Restated exception: if the type error on `approved-render-coverage.test.ts` is your only blocker, commit anyway and note it — A owns that file's call-site update.
- Do not grow a new skip list keyed by names — classification is by role/path/structure only (design lock).
- Do not match `pair` on every typed value unconditionally — `pair` is set at extraction only under the stated shape.
- Do not write or edit tests; a red planned test is a mismatch.
- Do not touch `paragraph-splitter.ts`, `html-files.ts`, `route-pairing.ts`, `normalizer.ts`, `mockup-extractor.ts`.
- Restated: runner/fixture/test files are out; skip-list revival is out; signature weakening is out; conflicts return as mismatch.

## 6. Ordered steps

1. Read owned files + read-first list (acceptance 1–5).
2. `types.ts` (both libs) + `matcher.ts` pair logic (acceptance 4).
3. `handoff.ts` composition_maps_path (acceptance 2).
4. `data-extractor.ts` classified walk + map loading (acceptance 1, 3a, 5).
5. `coverage-core.ts` unclassified aggregation (acceptance 3).
6. `bun run hooks:typecheck` for type errors (expect the one `approved-render-coverage.test.ts` call-site error — see 5; if there are others, fix yours).
7. Run section 7 commands.
8. Commit on detached HEAD: `feat(coverage-roles): role-driven expected-copy projection`.

Advisory size: 6 files, under ~28 turns.

## 7. Commands

From worktree root (deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` if needed):

- `akrogon run-check --name extractor-unit -- bun test ./.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/collect-all.test.ts ./.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/halt-log.test.ts` — existing lib tests; unclassified-related failures are expected until worker 3's fixture maps land — report which fail and why.
- `bun run hooks:typecheck` — paste output; expected one error on `approved-render-coverage.test.ts` (missing second arg), none elsewhere.
- DO NOT run `verify-fixtures.ts` or `composition-spine.test.ts` — they need worker 3's maps; A runs them after both land.

## 8. Done-when, evidence and report

- Code committed; typecheck output pasted; run-check lines cited; the expected `approved-render-coverage.test.ts`/fixture reds named explicitly.
- Report file + return, four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
