# Brief U3 — rule-text alignment

## 1. Goal

Align every named doc with the removed/trimmed checks: delete mechanical rule text for removed checks, keep the semantic obligations that name kept contracts, add the two model-record lines (`COMPONENT-CHOICE`, `EVIDENCE-CHOICE`). Plan decisions D5, D6, D10.

## 2. Numbered acceptance criteria

1. `git grep -n 'substring(0\|blocks\[0\]\|\.filter(b \|INLINE_URL_SYNTHESIS\|inline URL synthesis\|200KB\|200 KB\|plain-text' -- kit contracts and the owned files below returns only intentional survivors named in section 4 (or nothing).
2. `whole-skill-default.md` contains no `< 50%` HALT and no `>= 80%`/`0.8` coverage threshold; the `< 90%` WARN stays.
3. `component-build.md` carries the `COMPONENT-CHOICE` record line; `whole-skill-default.md` Step 5 carries the `EVIDENCE-CHOICE` record line.
4. `grep` for `RichBlocks` in `prohibitions.md` and `whole-skill-default.md` still finds the prohibition — check 9 is kept.
5. `git grep` over `.claude/docs`, `.claude/workflow`, `README.md` finds no stale check references (verify, don't edit those dirs — out of scope if found; report instead).

## 3. Read-first list

- `kit/contracts.md` — §D :108-110.
- `libraries/prohibitions.md` — :155-169 block.
- `subroutines/phases/page-assembly.md` — :204 (contract, keep), :212, :309, :418, :430.
- `subroutines/phases/component-build.md` — :106, :125, :168 (`// plain-text` clauses), validation checklist ("no inline URL synthesis" item), the Output section (add the record line).
- `subroutines/phases/post-build-gate.md` — :91 (keep), :101 (check-24 paragraph, delete), :107, :234, :242 (200KB lines, delete), :300 (check list, reword).
- `subroutines/phases/whole-skill-default.md` — :415-445 (writer-side `slice` code — inspect; it's writer code doing its own truncation, not rule text for check 10 — leave unless it claims the check), :549, :625 (HALT), :834, :842-870, :1193 (95% audit — keep), :1271-1277, :1333, :1345.
- `SKILL.md` — :491 truncation row (delete), any other removed-check naming line.
- `subroutines/finalize/coverage.md` — the `EVIDENCE-CHOICE` record shape this leaf reuses; read, do not edit.
- Read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` before editing.

## 4. Change list and needed interfaces

Owns: the `.md` files listed plus `SKILL.md`. Does NOT touch `verification-gates.json` (U1 owns all of it), `generate-status-pages.mjs`, `page-assembly-finalize.md` (U2), or any `.js`/`.ts`.

Dispositions:

- `kit/contracts.md` §D item 1: keep "MUST render all entries in a section's `blocks[]` array"; delete "Truncating to `blocks[0]` is a contract violation" and the `section-content.ts` naming sentence (or keep it only if the file still describes the reader — verify `src/utils/section-content.ts` exists in `kit/` references before deleting; prefer deleting the naming sentence since the check is gone). Item 2 (parse markdown before `set:html`) stays verbatim — `markdown-leak-dist` enforces it on built output.
- `libraries/prohibitions.md`: in the :155-169 block delete the `.substring/.slice/.split('\n')[0]` bullet and `blocks[0]` bullet and the truncation grep recipe; KEEP the `RichBlocks` bullet + its grep (check 9 kept) and the `md()` + `contentAreaClasses` line (kept design contract). Keep the `.slice()` partition exception sentence ONLY if it still reads as contract permission for partitioning — it may stay; it licenses real code.
- `page-assembly.md` :212/:309: delete "never truncate to `blocks[0]`" clauses; keep "MUST render all entries" and the `mdInline` paragraph guidance. :204 stays verbatim (check-17 contract). :418/:430: keep the overflow-strategy line minus any `subsection`-as-required phrasing? — verify: the strategies are a map contract, not check text; leave unless it claims a mechanical check. The `blocks[0]` checklist line at :430: reword to "all `blocks[]` arrays are iterated fully".
- `component-build.md`: delete all three `// plain-text` escape clauses (check-13-only convention); reword the markdownFields lines to "Every markdown-typed prop renders through `md()`/`set:html` (block) or `mdInline()` (inline)". Delete the "no inline URL synthesis" checklist item. In the Output section add: "When the built-component to mockup-section ratio is low, record `COMPONENT-CHOICE <component> choice=<keep|merge|drop> reason=<why> evidence=<what you saw>` in the execution log before continuing."
- `post-build-gate.md`: keep :91 and :234 (`pages.json` — check 1 kept); delete :107 and :242 (200KB); delete the Check-24 paragraph at :101; reword :300 to name surviving checks: "checks 20-21, the global-CSS import check (22), motion mount (23), head-slot (25), sitemap pair (26), site-url pair (27), helper loading (28), raster (29)".
- `whole-skill-default.md`: :625 replace the HALT item with "For any page below 100% coverage, append `EVIDENCE-CHOICE <page> choice=<extract|omit|defer> reason=<why> evidence=<what the mockup shows>` to the extraction log at `handoff.outputs.log_path`" (same record shape `subroutines/finalize/coverage.md` writes); keep the `< 90%` WARN at :624. :870 row: drop `>= mockup section count * 0.8` → the row becomes a count print ("mockup section count vs built component count — printed, no floor"). :1193/:1345 95% audit rows stay (manual audit, not check 7). :1271/:1272 delete the substring/blocks[0] lines. :1277 delete the proseClasses line. :1275 RichBlocks line stays. :1333 `components` row drops `>= 80%`.
- `SKILL.md`: delete :491's truncation row; scan the rest of the file for removed-check naming and delete those lines (keep anything naming kept checks).

## 5. Do-not, reasons and exceptions

- Do not touch `verification-gates.json` — U1 owns every edit to it, descriptions included.
- Do not delete semantic obligations just because their check is gone — "render all blocks", "parse markdown before set:html", `md()`+`contentAreaClasses`, accordion/readmore markup, and the `RichBlocks` prohibition all stay.
- Do not reword kept-check contract text — smallest possible diff.
- `build-verify.md`, `content-rendering-helpers.md`, `apply-change.md`, `markdown-field-coverage.md` are NOT owned — leave them even though they contain `200KB`/`max_json_kb`/proseClasses mentions; the plan records them as stale-but-out-of-scope. If you find one inside an owned file, fix it; outside an owned file, report it.
- Restating: scope questions return to A as a mismatch with evidence; the only exception is a revised brief.

## 6. Ordered steps

1. `contracts.md`, `prohibitions.md`, `page-assembly.md` dispositions.
2. `component-build.md` (plain-text deletions + record line).
3. `post-build-gate.md`, `whole-skill-default.md` (HALT + rows + checklist + record line).
4. `SKILL.md` row deletion.
5. Run the acceptance greps; paste results.

Advisory: 7 files; under 20 turns.

## 7. Commands

- The acceptance-criteria greps in section 2 — keep output through `akrogon run-check --name ruletext-grep -- sh -c '<grep command>'`.
- `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-source-checks` — none of your edits affect it; run once and record output for the report (any red is another unit's territory, not yours to fix).
- `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-raster-gate` — one case asserts `SKILL.md`/`prohibitions.md`/`verification-gates.json` text (raster + site-media-map tokens); confirm it stays green — do not delete raster/prohibition-0 text.

## 8. Done-when, evidence and report

All acceptance greps clean; the two record lines present; raster doc asserts green. Commit on the detached HEAD as `docs: architecture-source-checks rule-text alignment (U3)`. If your grep or the raster self-test shows a red you did not cause, return a mismatch naming the case — do not edit code.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
