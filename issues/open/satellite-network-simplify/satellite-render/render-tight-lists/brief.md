# Brief: render-tight-lists

## What
`dev-render-satellite/scripts/render-page.ts` `markdownBodyToHtml` emits well-formed HTML for tight lists. The custom `paragraph_open` returns `''` when `tokens[idx].hidden` is set, matching markdown-it's default close rule. Every other custom open rule in that function is checked for the same mismatch against its close rule.

## Why
live-replay's live run 12 halted at the network-build audit:

```text
live run blocked at network-build audit by pre-existing renderer bug (custom paragraph_open ignores markdown-it hidden flag, drops </p> in tight lists)
```

In tight lists markdown-it marks paragraph tokens hidden. The default close emits nothing, but the custom open still emits `<p class="text-role-body">`, so pages carry `<li><p>...</li>` with no `</p>`. browser-core text-style evidence then finds text with no semantic surface class. No fixture has a tight list, so tests passed. The reproduction is in `issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md`, blocker #4.

## Done-criteria
1. `markdownBodyToHtml("- **A** b c.\n- **D** e f.\n")` returns balanced HTML with no `<p` inside the `<li>` elements, and each `<li>` keeps its `text-role-body` class.
2. Loose lists still wrap item paragraphs in `<p class="text-role-body">` with matching `</p>`.
3. Every custom open rule in `markdownBodyToHtml` is checked against its close rule, and the implementation report names each rule and the result.
4. A unit case in `dev-render-satellite/test/render-page.test.ts` covers tight and loose lists and asserts equal counts of `<p` opens and `</p>` closes.
5. Any renderer pin or recorded expectation the change moves is updated through its own sanctioned script, never by hand.
6. `bun run test:render-satellite`, `bun run test:renderer-expectations`, `bun run skills:typecheck`, `bun run hooks:typecheck` and `bun run framework:verify` pass.
