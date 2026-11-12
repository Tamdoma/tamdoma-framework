# Worker 2: shared repair-procedure document and context injection

## 1. Task

Create `subroutines/shared/repair-page-procedure.md` (the one file holding every page-repair item resolution and the shared repair mechanics), slim the three page repair docs to kind-specific content plus a pointer, cut the resolution lists the chrome and display docs no longer own, export `PAGE_REPAIR_KINDS` from `gate-repairs.ts`, and make `context-build.ts` inject the shared file once for every batch carrying a page-repair unit. Leaf: finding-remedy-records. Worktree: `/home/ivan/.akrogon/worktrees/framework/finding-remedy-records-u2`.

## 2. Owned paths (touch nothing else)

- `/.claude/skills/write-satellite-content/subroutines/shared/repair-page-procedure.md` (create)
- `/.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md`
- `/.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md`
- `/.claude/skills/write-satellite-content/subroutines/targeted/repair-review.md`
- `/.claude/skills/write-satellite-content/subroutines/targeted/repair-chrome.md`
- `/.claude/skills/write-satellite-content/subroutines/targeted/repair-display.md`
- `/.claude/skills/_shared/scripts/context-build.ts`
- `/.claude/skills/_shared/scripts/gate-repairs.ts`

Worker 1 owns `verify-network.ts`, `assemble-page.ts`, `page-brief.ts`, `finding-records.ts`, `page-brief.schema.json`, `ranked-window.ts`, `package.json`. Do not touch tests or `write-satellite-batch/SKILL.md` (its `repairs:` map is unchanged).

## 3. Context

The three page repair docs (`paragraphs`, `links`, `review`) each carry a near-identical `## Item resolutions` list plus near-identical `## Draft conversion and swap repairs`, `## Evidence, judgments, assembly`, and `## Refusals` sections — three copies of one contract that already drift. The leaf's design (§4.2): the union moves to one shared file the context builder includes exactly once per page-repair dispatch; each targeted doc keeps its unit intro and kind-specific notes; per-code remedies additionally ride the repair brief (worker 1's `remedies`), so the worker resolves from the brief first and consults the doc for mechanics.

Doc-pins now bound to the shared file (already committed tests): `topic_binding_` code names, the seven `ranked_list_*` codes plus `ranked_window` and `methodology`, `dilutor_swap_pending` together with the word `group`, and the ranked-window "contiguous run" contract must NOT appear in retired form (`ranked_list_stops_before_client`).

## 4. Interface

- `repair-page-procedure.md` is a plain markdown doc under `subroutines/shared/` — same style as `display-copy-rule.md`/`chrome-copy-instruction.md` (no frontmatter).
- `context-build.ts` gains, immediately after the `for (const s of selected)` subroutine loop (before the formspark block or, equivalently, directly before the `const skillPair = ...` display-rule block — pick the spot that lands the section in this order relative to the other appends): when `batch` is set and any `handoff.work.items[]` has `item.repair.kind` in `PAGE_REPAIR_KINDS`, push `## Subroutine: shared/repair-page-procedure\n\n<file text>\n` once via the existing `section()` helper, resolving the file at `join(emitDir, 'subroutines/shared/repair-page-procedure.md')`. `section()` already fails with a clear error if the file is missing — do not add your own existsSync check. Exactly once even when several page-repair items are in one batch.
- `gate-repairs.ts` gains `export const PAGE_REPAIR_KINDS: ReadonlySet<string> = new Set(['paragraphs', 'links', 'review'])` — next to `REPAIR_OWNERS`, the file's other shared table.

## 5. Implementation rules

1. `repair-page-procedure.md` contents, in order: one `#` title line, a short paragraph stating what it is (the shared resolutions and mechanics for every `paragraphs`, `links`, and `review` page-repair unit of write-satellite-batch; the unit's targeted doc carries its kind-specific notes, and the repair brief's `remedies` carry each item's per-code instruction), then the sections below. Move text verbatim; where the three docs carry different text for the same bullet keep the most complete variant.
   - `## Item resolutions`: the union of the three docs' bullets deduplicated — paragraphs-only `body_h1`, links-only fuller bullets (`hub_child_link_missing` with its `children[]` clause, the six `ranked_list_*` sub-resolutions), paragraphs-only `cross_site_sentence_repeat`/`cross_site_copy_review`/`cross_site_heading_repeat`, links-only `topic_binding_*` bullet, the links doc's longer `dilutor_choice_stale` bullet (retains the group rule and legacy `slugs` rule — the test pins `group` on the same file as `dilutor_swap_pending`), and all bullets common to all three (`unknown_proper_noun`, `unsourced_number` with the citation/link tail, `update_idea_pending`, `meta_description_missing_or_invalid`/`methodology_note_missing`/`provider_context_missing`, the `evidence_*`/`anchor_judgment_*`/`anchor_text_mismatch`/`link_target_missing`/`client_link_*` line, `dilutor_swap_pending`). Bullet order: keep the links doc's bullet order, inserting paragraphs-only bullets where they read naturally.
   - `## Draft conversion and swap repairs`: the links doc's version verbatim (it is the most complete — it names `outcome.slugs` and the `applied_ideas` recording).
   - `## Evidence, judgments, assembly`: the shared section verbatim.
   - `## Refusals`: the shared section verbatim.
2. `repair-paragraphs.md`, `repair-links.md`, `repair-review.md`: keep frontmatter, `#` title, the unit intro paragraphs (including paragraphs' direction/voice and reader-focus sentences, which are kind-specific), and the `repair.items` description; delete `## Item resolutions` and the three mechanics sections; add one pointer line — `The shared resolutions and mechanics are in subroutines/shared/repair-page-procedure.md, included once in this context.` — keep any kind-specific section the doc owns that is not shared mechanics (e.g. paragraphs' reader-focus sentence stays inline as part of its intro).
3. `repair-chrome.md`: keep everything except `## Item resolutions` — replace that section with one line: `Per-code repair instructions arrive on the brief's remedies; the checks' details name the site and field.` The detail-level mechanics that remain (chrome-instruction pointer, colliding_fields/peer_strings rule, "write the repaired file and stop") stay. `repair-display.md`: same cut — replace `## Item resolutions` with the same pointer line; the contract-shape summary and `display-copy-rule.md` pointer stay.
4. `context-build.ts` diff must be the conditional append only — no refactors of neighboring blocks. Follow the file's existing style (the `skillPair` display-rule block directly above is the precedent).
5. No content inventions: every resolution bullet in the shared file is a verbatim move (longest variant wins on conflicts). Chrome/display docs lose only the per-code list; they keep every other line.
6. Do not renumber, reorder, or reword `write-satellite-batch/SKILL.md` — its `repairs:` mapping is untouched.

## 6. Verification

Run before commit, from the worker worktree root:

- `bun install --frozen-lockfile --backend=copyfile` (once)
- `bun test ./.claude/skills/write-satellite-content/test/finding-records.test.ts -t "shared repair procedure"` → both context tests pass (the file's other tests need worker 1's `finding-records.ts`; run the `-t` filter to isolate).
- `bun test ./.claude/skills/write-satellite-content/test/display-copy-rule-context.test.ts` → all pass, including the new `a page repair context carries the shared procedure and no display rule`.
- `bun test ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts ./.claude/skills/write-satellite-content/test/dilutor-page-groups-docs.test.ts ./.claude/skills/write-satellite-content/test/topic-fact-docs.test.ts` → all pass (pins now bound to your new file).
- `bun test ./.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` → all pass except possibly `contexts without chrome-copy writers carry only the display-rule delta` — that test splices the procedure section when `AKROGON_BASE` predates it; it is expected to pass once `repair-page-procedure.md` exists and your append sits between the subroutine loop and `## Log facts`.
- `node_modules/.bin/tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/_shared/scripts/context-build.ts .claude/skills/_shared/scripts/gate-repairs.ts` → zero errors.
- `bun test ./.claude/skills/write-satellite-content/test/contact-no-reply.test.ts ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` → green (regression check: repair-paragraphs still names kit/quickref and reader-focus; contact repair context still injects page-kind-contact).

## 7. Commit

`git add` only your owned files, then one commit:

```
docs(finding-remedy-records): shared repair-page-procedure file and context injection
```

## 8. Report

Return: files changed (one line each); the exact position in `context-build.ts` where the append landed (surrounding line); which doc bullets differed across the three docs and which variant you kept; confirm all section-6 test runs and the tsc command; any deviation and why.
