# Sub-brief U2: evidence gate (gallery-link equality + files[] order)

Worktree: /home/ivan/.akrogon/worktrees/framework/loop-extra-pages-u2

## 1. Goal

Implement plan decision D4: in loop rounds, `check-review-evidence.ts` derives the intended page set from the staged gallery's card links, requires exact equality with the staged HTML set, and emits `files[]` with HTML pages in gallery order first.

## 2. Acceptance criteria

- `bun test --isolate ./.claude/skills/dev-lens-connector/test/extra-pages.test.ts` — the `criterion 1+2 > evidence files[] lists HTML pages in gallery order` case and both `criterion 5` cases pass (the criterion-1 gallery/staging, criterion-4, criterion-6 and schema cases belong to other units and stay red).
- `bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` — all 65 cases pass (round-1 evidence unchanged; `publish-evidence-refine-round` still records `none (refine round)`).

## 3. Read-first list

- `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts` — `stagedFiles`, the `round > 1` branch, `files` emission.
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` — card markup: `<a href="./<page>" data-variant-card class="variant-card">`.
- `shared/html-entities.ts` — `decodeHtml` for entity-decoding href values.
- `.claude/skills/dev-lens-connector/test/extra-pages.test.ts` — the contract you must satisfy.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

File you own (edit nothing else):

- `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts`

Interface (internal, no export needed beyond what tests already import):

- Card links = the `href` attribute values of `<a ... data-variant-card ...>` anchors in document order, a leading `./` stripped, then `decodeHtml` applied. Anchors without `data-variant-card`, iframe `src` values and other links are not cards. Extract them with a regex over `data-variant-card` anchors — no new dependency (the file has no HTML parser; `parse` from `node-html-parser` exists in the repo but a regex is smaller and consistent with this file's style).
- Loop rounds (`round > 1`), replacing the current `final.html`-only check:
  - `linkedPages` = card links from staged `index.html` (its absence stays an error — a missing index yields zero cards, which then fails equality anyway; prefer a clear message naming `index.html` when the file is absent).
  - `stagedPages` = staged `.html` files excluding `index.html`.
  - Require set equality exactly: a linked page not staged → `REVIEW_EVIDENCE_STALE` naming it; a staged page with no card → same code naming it. `final.html` must appear among the links.
  - `review: 'none (refine round)'` output field unchanged.
  - `files[]` order: the linked HTML pages in card order, then every remaining staged file sorted. (`index.html` and `_font-delivery.json` land in the "remaining" sorted tail.)
- Round-1 evidence path: unchanged.
- Keep the `halt(code, message)` convention (`HALT: <code>: <message>`, exit 1).

## 5. Do-not, reasons and exceptions

- Do not edit any test, `stage-publish-set.ts`, `generate-gallery.ts`, `check-font-delivery.ts`, docs or schema — other units own them; a planned test that stays red once your code is correct is a mismatch, return it with evidence.
- Do not parse `publish.json` or `_lens-review` state — the evidence reads only the publish dir (design 4a).
- Do not order `files[]` by any source other than card order + sorted tail.
- Exceptions: none without a revised brief from A. Restatement: the do-nots exist because tests are locked and files are unit-owned; the only way out is a mismatch return naming the conflict, the evidence, and the smallest brief correction.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Read the file, the gallery card markup, and the test's `cardLinks` regex (`/<a href="\.\/([^"]+)" data-variant-card/g`) — your extractor must agree with emitted markup AND tolerate attribute order/entities per D4.
3. Implement card-link extraction + equality + `files[]` ordering in the `round > 1` branch.
4. Run the section-7 commands; iterate until green.
5. Commit only your file.

Size: ~1 file, ~8 turns.

## 7. Commands

- `bun test --isolate ./.claude/skills/dev-lens-connector/test/extra-pages.test.ts`
- `bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`

Keep outputs through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

Criterion-2 files[]-order case and both criterion-5 cases green; fixture suite green; commit id returned. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
