# Plan: section-reader-walk-port

## Decisions

- D1 — Port mechanism: copy `.claude/skills/dev-build-astro/test/section-reader/canonical-buffalo-section-content.ts` (the committed verbatim capture of Buffalo `website/src/utils/section-content.ts` at `6159d9942`, last changed `71d43ef278`, committed in the test commit `6a5926772` as the criterion-1 oracle) into `.claude/skills/dev-build-astro/kit/section-content.ts`, applying the single locked change `export type Surface = 'canvas' | 'mist' | 'brand' | 'deep';` → `export type Surface = string;`. Everything else is byte-identical: `toBlock`, `sectionParts`, `sectionBody`, `sectionProse`, `itemText`, `firstLink` keep existing behavior for their callers; the walk API (`normalizePage`, `normalizeBlock`, `normalizeItem`, `unclaimedBlocks`, `remainingBlocks`, `blockMarkdown`, `blocksMarkdown`, `surfaceStyle`, `blockItems`, `bodyMarkdown`, `markdownItemCount`, `paragraphGroups`, `headingUnits`, `isPlainProse`, `leadingIntro`, `proseBody`, `normalizeText`, `isLinkShown`, `withoutLinkTo`, `itemTitle`, `itemBody`, `itemHref`, `Normalized`) is appended untouched.
- D2 — Byte copies: the ported file overwrites `.claude/hooks/tests/fixtures/composition-spine/stage11-site/src/utils/section-content.ts` and `.claude/hooks/tests/fixtures/schema-spine/fixture-site/src/utils/section-content.ts` verbatim. `schema-spine/recordings/worker/output/site/src/utils/section-content.ts` is recorded output and is not touched (design K12, criterion 5).
- D3 — No guidance or caller edits: `kit/README.md`, `kit/contracts.md`, `kit/pattern-page-template.astro`, `page-assembly.md`, `page-assembly-finalize.md` keep their current text. Pages calling `normalizePage` is model-facing guidance owned by page-data-spine-rerecord (design leaf architecture). No agent or human doc is affected in this leaf.
- D4 — Fixture provenance for the criterion data: `test/section-reader/buffalo-kenmore-services-grid.json` is the `services-grid` entry (plus page frame) from Buffalo `27035ebad:website/src/data/home/kenmore.json`, the brief-named commit. `test/section-reader/buffalo-agent-shaped.json` joins `services-grid` and `testimonials` from `ba79aa88e:website/src/data/_approved/home/kaisertown.json` (`{shape:"quote", quote, attribution}` block, the #821 form) with `service-intro` from `27035ebad:website/src/data/service-location/mice.json` (nested `blocks[]` list inside an `h3-unit`, the #821 `/mice` form). Post-walk Buffalo data is already normalized, so pre-walk commits are the only source holding these shapes.
- D5 — The dedupe proof simulates the consumer contract, not a component: typed `items` are the rendered surface (`itemTitle` + `itemBody` per item, the alias chains components read), and `remainingBlocks`/`unclaimedBlocks` must return no `link-list` block while keeping intro and outro. A component render is not a planned boundary: no component exists in the framework kit, and the leaf owns the reader only.
- D6 — Test placement: `.claude/skills/dev-build-astro/test/section-reader.test.ts` with fixtures in `test/section-reader/`, wired into `package.json` as `test:section-reader` and appended to the `framework:verify:rest-c` lane (beside the other dev-build-astro kit tests), so the merge suite re-runs it. The kit directory stays free of `*.test.ts` against the module itself; the file mirrors the `test/*.test.ts` convention.
- D7 — Serial-solo: every wave holds one unit (see checklist), so implement-issue's rule applies — A implements the plan itself, no workers.

## Read-first

- `docs/reference-index.md` (grounding index) → `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`.
- `.claude/skills/dev-build-astro/kit/section-content.ts` — the file being replaced; its top part is byte-identical to the Buffalo source.
- `.claude/skills/dev-build-astro/test/section-reader/canonical-buffalo-section-content.ts` — locked canonical copy; the port target minus `Surface`.
- `.claude/skills/dev-build-astro/test/section-reader.test.ts` — the committed criterion proofs.
- `.claude/skills/dev-build-astro/kit/README.md` § `section-content.ts` and `subroutines/phases/page-assembly.md:187,211,215,310,314` — the reader's documented role; unchanged by D3.
- `.claude/hooks/tests/composition-spine.test.ts` (stage 11 `STAGE11_SCAFFOLD`, `spineBuild`) and `.claude/hooks/tests/schema-spine.test.ts` (stage 8 `fixture-site` build) — the two spines criterion 5 names; both import `sectionParts` through their page/component sources.
- `learnings/LESSONS.md` — no active lesson names this leaf's mechanism (the kit reader is not a recorded model output; 2026-10-28 live-tool lesson irrelevant here: both spine recordings are replayed as committed).

## Interfaces

- `normalizePage(page)` — exported pure function on the kit reader; normalizes every entry (top-level keys and `sections` map) once: `quote` → `content`, nested `blocks[]` flattened, item forms unified.
- `unclaimedBlocks(blocks, rendered)` / `remainingBlocks(blocks, rendered)` — exported; `rendered` is the array of text strings the typed props already show.
- `blocksMarkdown(blocks)` — exported; serializes remaining blocks to markdown.
- `Surface` — exported type, widened to `string`; `surfaceStyle` already builds `--surface-<name>` variables for any name.
- No new interfaces are introduced; all names come from the canonical Buffalo file.

## Checklist (serial-solo)

### Wave 1

- U1 `port-reader` — owns `.claude/skills/dev-build-astro/kit/section-content.ts`, `.claude/hooks/tests/fixtures/composition-spine/stage11-site/src/utils/section-content.ts`, `.claude/hooks/tests/fixtures/schema-spine/fixture-site/src/utils/section-content.ts`.
  - Apply D1 to the kit file; copy it byte-for-byte to the two fixture paths (D2).
  - Criteria: 1, 5 (byte parts).

### Wave 2

- U2 `verify` — owns nothing new; runs the proofs against the landed diff and records `implementation/report.md`.
  - Runs: `bun test --isolate ./.claude/skills/dev-build-astro/test/section-reader.test.ts` (criteria 1–5 byte+behavior; `bun run test:section-reader` is the same invocation added by the test commit for suite membership), `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts`, `bun test --isolate ./.claude/hooks/tests/schema-spine.test.ts` (criterion 5 spine pass, criterion 4 caller compile).
  - Prerequisite: U1 (the tests are written against the ported API; they fail at HEAD, committed `6a5926772`).

## Verification map

| Criterion | Observable result | Test / command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | Kit file bytes equal canonical Buffalo bytes except the `Surface` widening | `byte port > kit file equals…` in `test/section-reader.test.ts`: reads `canonical-buffalo-section-content.ts`, applies `Surface`→`string`, `toBe` against the kit file. Command: `bun test --isolate ./.claude/skills/dev-build-astro/test/section-reader.test.ts` | seconds | any edit to `kit/section-content.ts` or the canonical fixture |
| 2 | On `kenmore.json` `services-grid` (12 pests in `items` + `link-list` block), a consumer rendering `items` gets no link-list block back; each pest text appears once | `services-grid dedupe` tests: `remainingBlocks(grid.blocks, cards)` contains no `link-list`, `blocksMarkdown` of the rest carries no pest text, intro/outro survive; negative direction: `blocksMarkdown` of all blocks does carry each pest. Same command | seconds | reader normalize/dedupe edits or fixture change |
| 3 | Quote `quote`/`attribution`, quote `items[]`, and `h3-unit` nested `blocks[]` all survive: normalized into `content`/`items`, unclaimed when not rendered, serialized by `blocksMarkdown` | `agent-shaped units survive` tests over `buffalo-agent-shaped.json`: targeted asserts per shape plus a whole-page "every unit reaches rendered text or unclaimed markdown" sweep. Same command | seconds | same as 2 |
| 4 | `sectionParts`/`sectionBody`/`sectionProse` exported names and `toBlock` drop-behavior unchanged; callers still compile and render | `legacy helpers unchanged` tests (names, `toBlock` narrows to `{content,heading?,shape?}`); caller proof is the two spine builds in criterion 5, which import `sectionParts` | seconds | reader edits |
| 5 | The two named fixture copies byte-match the kit file; the recorded copy does not; both spines pass with the ported reader | `byte port > …fixture copies match…` test for bytes; spine pass: `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts` and `bun test --isolate ./.claude/hooks/tests/schema-spine.test.ts` | seconds–minutes (selftest timings table: composition-spine ~1.3s, schema-spine ~2s; each runs a real Astro build inside) | reader or fixture-copy edits; the spines replay committed stage-6/10 `claude -p` recordings (model-facing inputs: `recordings/stage-10/` and the fixture stage11-site/fixture-site trees), which this leaf does not change — a re-record is page-data-spine-rerecord's under N2, not rerun here |

## Condition trace (checked decisions → cases)

| Criterion condition | Decision | Case | Shown red |
|---|---|---|---|
| 1: file must be Buffalo bytes except `Surface` | D1 | `byte port` byte test; tamper A (commit `6159d9942` bytes un-widened) | `check viol-surface`: `kit file equals…` fail — `check-viol-surface-1795519102715-346384.log` |
| 5: copies must track the kit file; recording untouched | D2 | byte-copy test + `not.toBe` on the recorded copy; tamper = stale copies left at old bytes while kit ported (state after `viol-surface` run: copies still widened, kit not → mismatch; symmetric tamper: kit tampered, copies correct — same assertion fails in `viol-quote-drop`, `viol-nested-drop`, `viol-legacy-shape` runs) | `check-viol-quote-drop-…`, `check-viol-nested-drop-…`, `check-viol-legacy-shape-…` logs each show the copy assertion failing on a tampered kit |
| 2: a block already shown by typed items must not re-render | D5 | `each pest text renders exactly once` + `remainingBlocks drops the link-list`; tamper B (`unclaimedBlocks` returns all blocks) | `check viol-dedupe`: `each pest…` fails — `check-viol-dedupe-1795519107620-346741.log` |
| 3: `quote` text must land in `content` | D1 | `quote-keyed block keeps its text` + unit sweep; tamper C (`normalizeBlock` drops `?? quote`) | `check viol-quote-drop`: both fail — `check-viol-quote-drop-1795519113041-347262.log` |
| 3: nested `blocks[]` must surface as items | D1 | `nested list inside an h3-unit keeps heading and items`; tamper D (`nested = []`) | `check viol-nested-drop`: fails — `check-viol-nested-drop-1795519118070-347999.log` |
| 4: legacy `toBlock` behavior preserved | D1 | `legacy helpers unchanged` test; tamper E (`toBlock` drops `shape`) | `check viol-legacy-shape`: fails — `check-viol-legacy-shape-1795519124901-349609.log` |

Each tamper was applied as a temporary edit in the kit file (fixture copies got the same change where the copy test required parity), the focused case failed, and the edit was discarded by `git checkout` before the test commit. The ports-and-copies state is back at HEAD; only the test commit `6a5926772` exists on the leaf branch.

## Observed red

- `check section-reader-tests` (before any product code): `SyntaxError: Export named 'blocksMarkdown' not found in module '…/kit/section-content.ts'` — `check-section-reader-tests-1795519149466-352406.log`. The intended red for every new behavioral case.
- `check section-reader-tests-green` (temporary full port + updated copies, discarded): 12 pass, 0 fail, 111 expects — `check-section-reader-tests-green-1795519098794-346133.log`. Confirms the tests go green exactly on the intended product state.
- `check lint-new-files` (`bunx biome lint` on the new test + fixture): exit 0, warnings only — `check-lint-new-files-1795519138969-351656.log`.

## Limits

- Spine pass at implementation runs `composition-spine` and `schema-spine` through their real Astro builds; both replay committed recordings with no model call (free).
- The recorded `schema-spine` worker output keeps the pre-walk reader by contract; the test asserts it differs, which stays true while that recording is not re-recorded (page-data-spine-rerecord owns any re-record under N2).
- `page-assembly.md`'s helper list (`sectionParts`/`sectionBody`/`sectionProse`/`itemText`/`firstLink`) stays accurate; `normalizePage` guidance is deferred to the switch leaf by design K12 and the leaf architecture exclusion.

## Grants

- `read the walk reader source and its pre-fix data in the Buffalo repo` (state.yaml proofs[], 2026-11-24, local operator shell, no credential): reused for the local read-only `git show` of the source commit and the three data commits (`27035ebad`, `ba79aa88e`, `6159d9942`) that produced the committed fixtures. The grant's recorded limits note it did not run the ported reader in the framework; the temporary-port green and tamper runs above close that gap as planning evidence, and nothing about it widens the grant (local file reads, no credential, no outside write).

## Implementation notes

(none yet)
