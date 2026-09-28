# Brief-1: tight-list paragraph fix + tests + pin check

## 1. Goal

Fix the unclosed `<p>` in tight lists and prove it. Plan decisions: D1 (guard `paragraph_open` with the hidden flag), D2 (audit every other custom open rule), D3 (tight + loose tests), D4 (pin/expectations only via sanctioned scripts).

## 2. Numbered acceptance criteria

- C1: `markdownBodyToHtml("- **A** b c.\n- **D** e f.\n")` returns balanced HTML: no `<p` inside `<li>` elements, each `<li>` keeps `text-role-body`, `<p` opens equal `</p>` closes.
- C2: Loose lists still wrap item paragraphs in `<p class="text-role-body">` with matching `</p>`.
- C3: Return report names every custom open rule in `markdownBodyToHtml` and its audit result (which needed the guard, which did not, why).
- C4: `render-page.test.ts` has tight and loose list cases asserting equal `<p` / `</p>` counts. Bug has fail-first evidence: new tight case fails before the fix, passes after.
- C5: `bun run test:renderer-expectations` passes. If the source-drift gate fires, the pin is moved only via the sanctioned path (bump `RENDERER_VERSION` + `modules.json`, run `freeze-renderer.ts`); `renderers/` and `test/fixtures/renderer-expectations/` are never hand-edited.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — `markdownBodyToHtml`, the only fix site.
- `.claude/skills/dev-render-satellite/test/render-page.test.ts` — copy the existing `markdownBodyToHtml` case shape.
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` and `test/record-expectations.ts` — sanctioned pin flow, only if C5 drifts.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — shortest working diff wins.
- Installed `markdown-it` dist after `bun install` (`renderToken` hidden early-return, `markTightParagraphs`) — proves only paragraph tokens go hidden in tight lists.
- Open the index only on a gap in this list.

## 4. Change list and needed interfaces

- `.claude/skills/dev-render-satellite/scripts/render-page.ts`: change `paragraph_open` to `(tokens, idx) => (tokens[idx].hidden ? '' : '<p class="text-role-body">')`; fix any further hidden-mismatch found in the D2 audit the same way.
- `.claude/skills/dev-render-satellite/test/render-page.test.ts`: add tight + loose cases per C4.
- Conditional: `scripts/render-sites.ts` (`RENDERER_VERSION`), `modules.json`, new `renderers/<v>/` + expectations file — only via `freeze-renderer.ts`, only if C5 drifts.
- Interface: `markdownBodyToHtml(body: string): string` keeps its signature. Custom rules use `(tokens, idx)`; `tokens[idx].hidden` is the markdown-it boolean.
- Chunks that must land first: none (only unit). Paths this unit owns: the files above. Shared test resource: none. Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do not change `markdownBodyToHtml`'s signature; callers and the frozen bundle depend on it. Exception: none, return a mismatch with evidence instead.
- Do not hand-edit `renderers/` or `test/fixtures/renderer-expectations/`; the freeze script is the one writer and hand edits break closure hashes. Exception: a revised brief from B authorizing it.
- Do not touch the network-build audit, browser-core, writer skills, or live-replay code; locked scope, live-replay resumes after this merges. Exception: revised brief from B.
- Do not call the paid Anthropic API (subscription only, operator constraint). Exception: none.
- Do not widen scope (refactors, extra guards, docs rewrites); one-line root-cause fix plus its tests. Exception: revised brief from B.
- Restated: these exclusions hold because scope, interfaces, and the pin flow are locked; the only way past one is a mismatch return with evidence, and the only exception is a revised brief from B authorizing the change.

## 6. Ordered steps

1. `bun install` in the worktree (it ships without `node_modules`), then read `render-page.ts` and `render-page.test.ts`. (Setup.)
2. Write the C4 tests first in `render-page.test.ts` (tight input from C1, loose variant with blank lines between items). Run them to show the tight case failing (fail-first evidence for C1). (File: test, criteria C1/C4.)
3. Apply the D1 guard in `render-page.ts`. Re-run the tests to show green. (File: script, criteria C1/C2/C4.)
4. Audit every other custom open rule (`heading_open`, `list_item_open`, `blockquote_open`, `table_open`, `th_open`, `td_open`, `link_open`, `fence`, `code_block`) against its close rule and the installed markdown-it hidden setters; record rule + result for C3. Fix any further mismatch the same way, re-run tests. (File: script, criterion C3.)
5. Grep `SKILL.md` and `kit/quickref.md` under `dev-render-satellite` for claims about list/paragraph HTML; report the grep result, change a doc only if the fix falsifies its claim. (Criterion: doc line.)
6. Run `bun run test:render-satellite` and `bun run test:renderer-expectations`. If the drift gate fires, do the D4 sanctioned bump + freeze, then re-run both. (Criteria C5.)
7. Run the section-7 command, commit only this unit's files, return the commit ID with the section-8 report.

Advisory size: about 2 files and under 12 turns.

## 7. Commands

Changed-test gate (run before returning, with this exact base):

```bash
AKROGON_BASE=58f3701efdbd29ea2381cf6e6d6c6d02b16350a9 bun run hooks:parity && bun run contracts:verify
```

Targeted iteration (red/green evidence, run in the worktree):

```bash
bun test ./.claude/skills/dev-render-satellite/test/render-page.test.ts
bun run test:render-satellite
bun run test:renderer-expectations
```

B runs the full suite separately; do not run `framework:verify` or the typechecks beyond what these need.

## 8. Done-when, evidence and report

Done when C1–C5 hold, the section-7 gate passes, and only this unit's files are committed. Paste command results. Name the audit table (rule + result per custom open rule) and the doc-grep result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## Mismatch resolution (B, 2026-09-28, no worker rerun)

Worker returned commit 616cb6b plus a C5 mismatch: `test:renderer-expectations` fails at `verifyVersion(1.0.0)` and the D4 bump+freeze path cannot fix it. B verified and accepts the mismatch with this correction:

- The failure is pre-existing input drift at base, not source drift. `run-fixture-network.ts` (the live pipeline `buildFixtureSites` runs) changed after 1.0.0 expectations were recorded at 0f722250f, via merged leaves 8169915b9 and 056970acd. The frozen bundle (closure-verified, still carries pre-fix `paragraph_open` at render.js:17101) renders current inputs to different bytes than recorded.
- The failing check reads zero files from this unit's diff, so the failure exists identically at base. Tokens match recorded; dist + image-manifest drift, and the manifest is unreachable by markdown code.
- Corrected C5: this leaf owes source-vs-bundle equivalence on identical inputs (holds: current source with fix renders site-1 to 52700b96…, identical to the frozen bundle) and byte-neutrality on fixtures (holds: fixture content has no markdown lists). Re-pinning 1.0.0 belongs to the fixture-drift owner and is out of scope per D5/AC5 ("expectation the change moves" — this change moves none).
- No worker rerun: the resolution requires no code change; commit 616cb6b stands as returned.
