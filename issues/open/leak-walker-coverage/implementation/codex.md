# Position

The implementation should stay as a narrow shared-walker change: append `image-leak` and `table-leak` to `LEAK_PATTERNS`, update both consumer fixture corpora, and update the walker contract doc. The live consumer scripts already delegate to the shared walker, so changing their gate logic would add surface area without improving coverage. `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`; `.claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js`; `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`

The current `implementation/plan.md` is still a scaffold, but the inherited planning decision is execution-grade enough to judge the implementation path. Before execution, synthesis should expand the implementation plan from that inherited checklist instead of treating the scaffold as the contract.

The key implementation invariant is that `LEAK_PATTERNS` is consumed by both `scanTextSegments` and `scanAttributes` through `collectPatternFindings`, with `rule.pattern.lastIndex = 0` reset before every scan. Appending rules there gives the desired text-segment behavior and also scans the existing allowlisted writer attributes by construction; the implementation should not edit `scanAttributes` or `_shared/constants/writer-content-attributes.json`. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`; `.claude/skills/_shared/constants/writer-content-attributes.json`

# Recommended Direction

Add the rules directly to `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`, after the existing `inline-code-leak` rule:

```js
{ name: 'image-leak', pattern: /!\[[^\]]*\]\([^)]+\)/g },
{ name: 'table-leak', pattern: /^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-*:?\s*$/gm }
```

The `image-leak` rule should intentionally match any raw `![alt](url)` form, including external `https://` URLs, because internal-rooted image leaks are already partly caught by the existing `markdown-link-leak` substring matcher while external images are not. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`

The `table-leak` rule should stay line-anchored and separator-row-only. I verified the exact planned regex against the matrix from the planning decision: it matches `| --- |`, `--- | ---`, `|---|---|`, `| :-- | --: |`, and `|-|-|`, while rejecting bare `---`, `Home | About`, `yes | no`, and `| Col | Col |`.

Update both fail fixtures with a raw table separator and a raw external image, because the current fail fixtures cover bold, italic, root-relative links, encoded bold, headings, inline code, and writer attributes, but not raw table or external raw image syntax. `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/fail/dist/index.html`; `.claude/skills/dev-create-pitch/scripts/fixtures/markdown-leak/fail/dist/index.html`

Update both pass fixtures with rendered `<table>` markup and a rendered external `<img src="https://...">` so the new patterns prove they do not flag correctly rendered output. The current Astro pass fixture has a plain rendered image attribute case, and the pitch pass fixture has no rendered image/table case yet. `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/pass/dist/index.html`; `.claude/skills/dev-create-pitch/scripts/fixtures/markdown-leak/pass/dist/index.html`

Update `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md` so the contract names table separator rows and raw image syntax alongside the five existing syntax families. `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md`

# Risks

- A broad table rule could false-positive on legitimate pipe prose; the separator-row-only rule avoids that by requiring dash cells and at least one pipe.
- A raw image fixture with a root-relative URL would not prove the new rule, because the existing link rule can already catch the `[alt](/path)` substring. Use an external URL in the fail fixtures. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`
- Adding a new standalone test harness would be extra infrastructure for a tiny regex expansion. I recommend using the existing consumer self-tests as the durable regression surface and running the table-regex matrix as an implementation verification command, unless synthesis explicitly decides to add a shared walker self-test lane.
- Because appended rules also run on `alt`, `title`, and `aria-label`, a rendered element whose writer-content attribute still contains raw markdown should fail. That is consistent with the current walker contract, not a new attribute path. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`; `.claude/skills/_shared/constants/writer-content-attributes.json`

# Simpler Alternative

The only credible simplification is to skip a new permanent regex unit-test file and encode durable coverage through the existing pass/fail fixtures for both consumers. I would not simplify further by touching only one consumer corpus, because both `dev-build-astro` and `dev-create-pitch` expose their own self-test fixture trees around the same shared walker. `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`; `.claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js`

# Checklist

- [ ] Expand `implementation/plan.md` before execution so it is no longer a scaffold and names the exact files, rule literals, fixture edits, verification commands, and the test-lane decision.
- [ ] Add `image-leak` and `table-leak` to `LEAK_PATTERNS` in `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`.
- [ ] Preserve `collectPatternFindings` and its `lastIndex` reset unchanged.
- [ ] Do not edit `scanAttributes`, `_shared/constants/writer-content-attributes.json`, or either consumer `verify-markdown-leak.js` script.
- [ ] Add raw table and raw external image leaks to both fail fixtures.
- [ ] Add rendered table and rendered external image examples to both pass fixtures.
- [ ] Update `markdown-leak-walker.md` matched-syntax inventory.
- [ ] Run a one-off table-regex matrix check for the five planned positives and four planned negatives.
- [ ] Run `node .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js --self-test`.
- [ ] Run `node .claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js --self-test`.
- [ ] Confirm `bun issues/.scripts/lifecycle.ts phase issue leak-walker-coverage` still reports the expected implementation-planning phase before any lifecycle transition.

## Rebuttal Addendum

Claude's implementation position is directionally right and should be folded into synthesis. It preserves the same narrow route: append two shared walker rules, update both consumer fixture corpora, update one contract-doc line, and leave consumer gate logic plus attribute routing alone. The live walker supports that: `scanHtml` runs `scanTextSegments` and `scanAttributes` through the same `collectPatternFindings` loop, and that loop resets each regex before scanning, so adding rules to `LEAK_PATTERNS` is sufficient without a new routing abstraction. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`

I accept Claude's strongest refinement: the table-regex matrix should be an implementation-time command, not a committed new test file. The shared walker library currently has no local test runner or test placement; the existing durable regression lane is the two consumer `--self-test` fixture corpora. Adding a standalone `*.test.js` would create a new verification surface for one regex, which is more infrastructure than this issue needs. `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`; `.claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js`

Claude is also right to sharpen fixture authorship. Put the raw table separator in its own normal block so the line-anchored `gm` rule sees a clean text segment, and use an external raw image so the fixture proves `image-leak` rather than the existing root-relative `markdown-link-leak` substring. The pass fixtures should keep rendered `<table>` markup free of literal pipe text and keep rendered image `alt`/`title` values as plain prose, because `src` is not scanned but `alt`, `title`, and `aria-label` are. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`; `.claude/skills/_shared/constants/writer-content-attributes.json`

One small correction for synthesis: do not require both self-tests to print the exact same success line. The Astro script prints `[PASS] markdown leak fixtures verified`; the pitch script prints `[PASS] pitch markdown leak fixtures verified`. The implementation plan should require exit status 0 and the consumer-specific pass lines, not a single literal shared output. `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`; `.claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js`

Net: I withdraw the earlier uncertainty around a possible committed regex unit-test lane. The synthesized implementation plan should choose Claude's ephemeral matrix check plus both existing consumer self-tests, while preserving Codex's original no-overreach constraints: no `scanAttributes` edit, no writer-content allowlist edit, no consumer gate-script logic edit, and no parser-scope expansion. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`; `.claude/skills/_shared/constants/writer-content-attributes.json`

## Addendum Log

- 2026-06-30 - Scaffold created during planning materialization.
- 2026-06-30 - Codex independent implementation position added against the implementation scaffold, inherited planning decision, and live shared walker/fixture surfaces.
- 2026-06-30 - Codex implementation rebuttal added against Claude's independent implementation position, accepting the ephemeral matrix lane and fixture-shape refinements while correcting consumer-specific self-test output wording.
