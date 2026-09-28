# Plan: render-tight-lists

Direct synthesis (debate: no). Source: brief.md, design.md, live render-page.ts, live-replay report.md blocker #4, markdown-it bundled source.

## Read first

- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — owned fix site, `markdownBodyToHtml`.
- `.claude/skills/dev-render-satellite/test/render-page.test.ts` — owned test site.
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — sanctioned pin writer (refuses overwrite, spawns record).
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` — sanctioned expectations writer/verifier, source-drift gate.
- `issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md` blocker #4 — exact repro and audit failure.
- `docs/reference-index.md`, `.claude/skills/AREA.md` — grounding entry points.
- Installed `markdown-it` dist (`renderToken` hidden early-return, `markTightParagraphs`) after `bun install` — hidden semantics proof.

## Interface (unchanged)

- `markdownBodyToHtml(body: string): string` keeps its signature.
- Custom rules keep markdown-it `Renderer.rules` signatures `(tokens, idx, options, env, self)`; the fix uses `(tokens, idx)`.

## Decisions

- D1: Guard only `paragraph_open` with the hidden flag: `(tokens, idx) => (tokens[idx].hidden ? '' : '<p class="text-role-body">')`. Matches default `renderToken` (`if (token.hidden) return ""`) and default `paragraph_close` (no custom close, so already emits nothing when hidden).
- D2: Audit every other custom rule in `markdownBodyToHtml` against its close rule and against who sets `hidden`. `markTightParagraphs` marks only `paragraph_open`/`paragraph_close`; `reference_definition` has no custom rule. Expected: `heading_open`, `list_item_open`, `blockquote_open`, `table_open`, `th_open`, `td_open` never hidden, keep emitting; `link_open` delegates to default so inherits hidden handling; `fence`/`code_block` wrap default output. Implement verifies each against installed source and records rule + result in the report (brief criterion 3), and fixes any further mismatch the same way (return `''` when hidden).
- D3: Tests live in `.claude/skills/dev-render-satellite/test/render-page.test.ts` next to the existing `markdownBodyToHtml` cases. One tight case (brief input, no `<p` in `<li>`, `text-role-body` on each `<li>`, opens equal closes), one loose case (paragraphs wrapped in `<p class="text-role-body">` with matching `</p>`). Count with `<p` opens vs `</p>` closes, same shape as the run-12 signal (15 vs 12).
- D4: Pin/expectations go through sanctioned scripts only. Run `bun run test:renderer-expectations` after the fix. If source-drift gate fires, bump `RENDERER_VERSION` in `.claude/skills/dev-render-satellite/scripts/render-sites.ts` plus `modules.json`, then run `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` (which spawns `--record`). Never hand-edit `renderers/` or `test/fixtures/renderer-expectations/`.
- D5: Scope stays locked. No change to network-build audit, browser-core, writer skills, or live-replay code. live-replay resumes after this merges.
- D6: No credentials. Design names no env variables and states no secret exists, so no `.env` check applies.

## Acceptance criteria (from brief, implementation derives tests from these)

- AC1: `markdownBodyToHtml("- **A** b c.\n- **D** e f.\n")` returns balanced HTML, no `<p` inside `<li>`, each `<li>` keeps `text-role-body`.
- AC2: Loose lists still wrap item paragraphs in `<p class="text-role-body">` with matching `</p>`.
- AC3: Implementation report names every custom open rule in `markdownBodyToHtml` and its check result.
- AC4: Unit case in `dev-render-satellite/test/render-page.test.ts` covers tight and loose lists, asserts equal `<p` / `</p>` counts.
- AC5: Any moved pin/expectation updated via its sanctioned script, never by hand.
- AC6: `bun run test:render-satellite`, `bun run test:renderer-expectations`, `bun run skills:typecheck`, `bun run hooks:typecheck`, `bun run framework:verify` pass.

## Checklist (ordered)

1. `.claude/skills/dev-render-satellite/scripts/render-page.ts` — apply D1, perform D2 audit. Covers AC1, AC2, AC3.
2. `.claude/skills/dev-render-satellite/test/render-page.test.ts` — add tight + loose cases per D3. Covers AC4.
3. Renderer pin / expectations — run drift check, freeze only if moved, per D4. Covers AC5.
4. Grep `.claude/skills/dev-render-satellite/SKILL.md` and `kit/quickref.md` for claims about list/paragraph HTML; update only a claim the fix falsifies. Covers doc line below.
5. Run AC6 command set in order; on failure fix root cause, re-run from step 3 if renderer output changed.

## Docs affected

No agent or human doc is affected; output stays within the existing well-formed semantic-carrier contract (implement confirms with the step-4 grep).

## Verification (concrete)

1. `bun install` in the worktree if `node_modules` is absent (worktree ships without it; authoritative checkout also lacks `markdown-it` until install).
2. Tight repro: `markdownBodyToHtml("- **A** b c.\n- **D** e f.\n")` — assert `opens(<p) == closes(</p>)`, `li` count 2, each `li` has `text-role-body`, no `<p` substring inside `<li>` spans.
3. Loose repro: same items separated by blank lines — assert each item paragraph wrapped in `<p class="text-role-body">` with equal open/close counts.
4. `bun run test:render-satellite`
5. `bun run test:renderer-expectations` (includes source-drift gate + old-pin + removed-module scenarios)
6. `bun run skills:typecheck`
7. `bun run hooks:typecheck`
8. `bun run framework:verify`

## Open limitation

The fix removes this hidden-flag mismatch but adds no general HTML-balance guard in the renderer, so a future custom open rule can reintroduce the same bug class.

## Dependencies

None open. satellite-build is merged.
