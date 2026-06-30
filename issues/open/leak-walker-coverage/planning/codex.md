# Position

The planning brief is ready to move forward as a narrow framework fix: add the two missing leak signatures to the shared walker, prove them through both existing consumer fixture corpora, and update the walker contract doc. The current live architecture supports that shape because `dev-build-astro` and `dev-create-pitch` both delegate leak detection to `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` through thin gate scripts rather than owning separate pattern logic. `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`; `.claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js`; `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`

The new rules belong in `LEAK_PATTERNS`, not in the consumer scripts. The walker already applies every rule consistently to decoded visible text and to the configured writer-content attributes after stripping script/style/pre/code blocks, so adding `table-leak` and `image-leak` there preserves one shared enforcement surface. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`; `.claude/skills/_shared/constants/writer-content-attributes.json`

The planning decision to target raw `![alt](url)` images for any URL is the right scope. The existing `markdown-link-leak` pattern only catches markdown links with slash-relative URLs, which can incidentally catch the `[alt](/path)` part of some raw image markdown, but it does not cover external image URLs and does not encode image-specific intent. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`

The planning decision to anchor table detection on markdown separator rows is also the right scope. A separator-row rule is much lower risk than flagging any pipe-delimited prose, because the existing pass fixtures already contain ordinary rendered HTML and should stay green without requiring broad false-positive exceptions. `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/pass/dist/index.html`; `.claude/skills/dev-create-pitch/scripts/fixtures/markdown-leak/pass/dist/index.html`

# Recommended Direction

Implement the plan as written, with two small refinements for precision:

- Add `image-leak` with a raw markdown image pattern that matches `![alt](url)` in text segments and attribute values after entity decoding, including external `https://` URLs. Keep the rule simple and do not attempt to detect the `!<a>` fragment shape in this issue. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`
- Add `table-leak` as a multiline, line-anchored separator-row pattern that requires at least two separator cells, such as a `|---|---|` or `|:---|---:|` shape, instead of matching arbitrary pipe text. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`
- Extend both negative fixtures with a raw markdown table separator row and a raw external-URL image, because each consumer self-test owns its own fail corpus. `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/fail/dist/index.html`; `.claude/skills/dev-create-pitch/scripts/fixtures/markdown-leak/fail/dist/index.html`
- Extend both positive fixtures with rendered `<table>` and `<img>` examples, proving that the new signatures catch raw markdown rather than rendered output. `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/pass/dist/index.html`; `.claude/skills/dev-create-pitch/scripts/fixtures/markdown-leak/pass/dist/index.html`
- Update the contract doc's matched-syntax inventory so it lists table separator rows and raw image syntax alongside the existing bold, italic, link, heading, and inline-code coverage. `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md`

Keep the gate scripts unchanged unless a fixture run exposes a real shared API problem. Their current job is to resolve `dist`, pass the writer-content attribute manifest, format findings, and run self-tests; none of that needs to change for two new shared patterns. `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`; `.claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js`

# Risks

- A table regex that is too broad could flag legitimate prose such as breadcrumbs, comparison text, or UI copy using `|`. The separator-row anchor is the right guardrail, and the implementation should spot-check `Home | About` and `yes | no` as non-findings. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`
- A table regex that is too narrow could miss alignment syntax such as `|:---|---:|`. The implementation should include left/right/center alignment markers in the fixture or a direct scanner assertion. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`
- Raw internal image markdown may produce both `image-leak` and `markdown-link-leak` findings because the existing slash-relative link rule can match the inner link portion. That is acceptable for a failing gate, but the fixtures should use an external URL to prove the newly closed gap. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`
- The `!<a>` residue remains a known gap. Trying to catch it in this issue would create false positives around ordinary exclamation marks near links because the current scanner operates on text segments split by tags. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`
- The stripped-block behavior means examples inside `<pre>` or `<code>` remain intentionally ignored. The implementation should preserve that contract. `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md`

# Simpler Alternative

A narrower alternative would add only `image-leak` for external raw image markdown and defer tables. I do not recommend it because the table failure is already concrete, the separator-row signature is low-risk, and both patterns fit the same shared `LEAK_PATTERNS` change. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`

# Checklist

- [ ] Add `image-leak` to `LEAK_PATTERNS` in `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`.
- [ ] Add `table-leak` to `LEAK_PATTERNS` in `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`.
- [ ] Preserve the existing `rule.pattern.lastIndex = 0` reset behavior for global regexes.
- [ ] Add raw table and raw external-image examples to `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/fail/dist/index.html`.
- [ ] Add rendered table and rendered image examples to `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/pass/dist/index.html`.
- [ ] Add raw table and raw external-image examples to `.claude/skills/dev-create-pitch/scripts/fixtures/markdown-leak/fail/dist/index.html`.
- [ ] Add rendered table and rendered image examples to `.claude/skills/dev-create-pitch/scripts/fixtures/markdown-leak/pass/dist/index.html`.
- [ ] Update `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md` to document table separator and image syntax matching.
- [ ] Run `node .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js --self-test`.
- [ ] Run `node .claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js --self-test`.
- [ ] Spot-check scanner behavior against pipe prose such as `Home | About` and `yes | no`.

## Rebuttal Addendum

Claude's independent position is directionally right and improves the implementation contract in one important place: my initial position said `table-leak` should require at least two separator cells, while the sharpened planning brief now correctly requires a line-anchored separator signature with at least one pipe so single-column `| --- |` and outer-pipe-less `--- | ---` cases are covered without admitting a bare `---` horizontal rule. I accept that correction. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`

I also agree with Claude's external rendered-image fixture refinement. The positive fixtures should prove a rendered external `<img src="https://...">` remains clean, because the new `image-leak` rule exists specifically to close the external raw-image gap that the current slash-relative `markdown-link-leak` rule does not cover. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`; `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/pass/dist/index.html`; `.claude/skills/dev-create-pitch/scripts/fixtures/markdown-leak/pass/dist/index.html`

The one wording issue I would carry into synthesis is that both positions and the brief use "text-surface only" as shorthand, but the live helper does not have per-rule surface routing: every `LEAK_PATTERNS` rule is applied by `collectPatternFindings` from both `scanTextSegments` and `scanAttributes`. The intended implementation should therefore mean "no `scanAttributes` or writer-content attribute allowlist changes," not "these two rules literally never run against allowlisted attributes." If synthesis wants literal text-only behavior, that would require a new per-rule surface abstraction, which is outside this issue's lowest-complexity scope. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`; `.claude/skills/_shared/constants/writer-content-attributes.json`

I do not agree that implementation should lock Claude's candidate table regex without proof. Claude labels it as a candidate, which is the right posture. The final plan should keep the fixture matrix as the authority: positives for `| --- |`, `--- | ---`, `|---|---|`, aligned cells, and `|-|-|`; negatives for bare `---`, `Home | About`, and `yes | no`. The implementation can then choose the smallest regex that passes that matrix and preserves the existing `lastIndex` reset behavior for global patterns. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`

Net: merge Claude's table breadth and external-image fixture refinements, keep the shared walker as the only logic surface, clarify the "text-surface only" wording to avoid implying a new per-rule routing mechanism, and proceed to synthesis once the peer rebuttal exists.

### Rebuttal Of Rebuttal

Claude's rebuttal correctly narrows the remaining dispute: there is no live disagreement on shared-walker placement, raw any-URL `image-leak`, deferring the `!<a>` fragment, both consumer fixture corpora, the contract-doc edit, or the fixture matrix. I agree that my original independent-position phrase "at least two separator cells" is obsolete and should not survive synthesis; the canonical plan's line-anchored "at least one pipe" separator contract is the right one because it covers `| --- |`, `--- | ---`, and `|---|---|` while excluding bare `---`. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`

I also accept Claude's rebuttal correction on the attribute surface, with one implementation guardrail: "dual-surface by construction" must mean appending shared `LEAK_PATTERNS` rules and leaving `scanAttributes` plus `_shared/constants/writer-content-attributes.json` untouched, not adding a new attribute-specific rule path. The live helper calls `collectPatternFindings` from both `scanTextSegments` and `scanAttributes`, so appended rules automatically run against decoded visible text and allowlisted writer attributes. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`; `.claude/skills/_shared/constants/writer-content-attributes.json`

The synthesis cleanup I would require is textual, not architectural: replace the plan checklist phrase "Keep both rules text-surface only" with wording like "Do not edit `scanAttributes` or the writer-content attribute allowlist; appended rules will still run on allowlisted attributes through the existing shared routing." That keeps Claude's concession, my earlier routing warning, and the host-codebase reality aligned without creating a per-rule surface abstraction. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`

## Addendum Log

- 2026-06-30 - Scaffold created during planning materialization.
- 2026-06-30 - Codex independent planning position written from `planning/plan.md` and live framework surfaces without reading `planning/claude.md`.
- 2026-06-30 - Codex rebuttal addendum written against Claude's independent planning position only.
- 2026-06-30 - Codex rebuttal-of-rebuttal note added after explicit operator request; accepted Claude's attribute-surface concession and limited the remaining cleanup to synthesis wording.
