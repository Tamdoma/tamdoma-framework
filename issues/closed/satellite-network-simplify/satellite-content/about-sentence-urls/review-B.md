# Review-B: about-sentence-urls

Base: `9b567de7739ada3b7c40e388286846142736859c`. Reviewed head: `9c14150ced2dc89f7099f24f1cca20a43bc45523`. Blind initial review; peer review not read.

## Scope checked

Plan D1-D5, AC1-AC4, checklist items 1-4; design exclusions (no live-replay change, no criterion change, no paid API); report claims; live callers of `aboutSentences`.

## Findings

No Fix, no Nits.

- Impl diff is exactly plan D2 in order (footer, inline+image to anchor, `[text][ref]` to text, ref-def lines, autolinks, bare URLs, then split). Signature unchanged; `normalizeSentence`/`repeatFindings` untouched. Matches D1/D4.
- Tests derive from AC1-AC3 before code with pasted fail-first red output in the report (3 fail incl. verbatim `"cabq"` finding) and green after. No mocks of the unit under test; e2e cases run real `runVerify` on temp repos. Existing tests unmodified (diff shows additions only).
- AC2 e2e asserts the finding message carries anchor text with different targets per site — the compared-on-anchor-text requirement, not just flag presence.
- Design exclusions hold: diff touches only `verify-network.ts` + its test; no live-replay, manifest, or contract change.
- No documented behavior changed: no doc page describes the sentence split (no `aboutSentences` reference outside the script and its test; SKILL.md makes no claim about splitting), so no doc update was owed. No AREA.md in diff.

## Verification evidence

- Reran on reviewed head: `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` → 31 pass, 0 fail.
- Grep confirms no `aboutSentences` caller outside `verify-network.ts` and its test, so the fix in the shared function covers every path (ponytail root-cause rule).
- Report's red-leg attributions accepted: each red suite was reproduced identically at clean base with signatures pasted (lint findings confined to base-identical files; 4 skill + 5 post-lint + 1 e2e failures same at base). No rerun needed beyond the spot check above.

## Verdict

`ready`
