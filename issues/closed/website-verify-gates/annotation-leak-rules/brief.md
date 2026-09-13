# Brief: annotation-leak-rules

## What
Add html-comment and authoring-lexeme leak rules to the markdown-leak walker with fixtures.

## Why
Reports P-draft-html-comment-annotation-leak and rendered-annotation-leak. `.claude/skills/dev-build-astro/scripts/markdown-leak-walker/index.js:5-12` LEAK_PATTERNS has no rule for HTML comments or authoring words, so draft annotations shipped to production pages.

## Done-criteria
1. `LEAK_PATTERNS` gains `html-comment-leak` (any `<!-- ... -->` surviving in rendered body text) and `authoring-lexeme-leak` (a deny list of authoring words such as placeholder, lorem, TODO, TBD, draft-only markers) applied at the text-stripping step (`index.js:106-115`).
2. Fixtures `scripts/fixtures/markdown-leak/{fail,pass}/dist/index.html` cover both rules; the fail fixture trips each rule, the pass fixture trips neither.
3. `markdown-leak-walker.md` documents both rules and the deny list location.
4. The walker's existing test entry runs both fixtures and passes.
