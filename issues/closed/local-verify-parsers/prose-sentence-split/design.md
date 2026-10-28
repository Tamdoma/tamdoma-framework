# Design: prose-sentence-split

## Binding decisions, verbatim

### Verify parsers (issues/chart/local-verify-parsers/forks/verify-parsers.md, `## Taken`; A's autopilot picks, not operator words)

**Q4 4a: `rawPageSentences` takes prose from markdown-it tokens (paragraphs and list items without markers, link labels kept, URL targets, footer, code and headings dropped, inline emphasis text kept) and splits each block with sentence-splitter; the period split and the strip regexes it replaces are deleted; `pageSentences`, `normalizeSentence`, exemptions and repair limits unchanged. Rejected: humanizer `splitParagraphs` reuse (splits raw Markdown, merges around emphasis, whole list item as one sentence), regex exceptions, minimum word count, about-pages-only floor.**

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: Q1-Q3, Q5 (owned by schema-gate-default-base, spam-list-markdown, staged-run-argv, sync-units-node-path).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: Criteria are proven by write-satellite-content's own verify-network tests over hand-written multi-site body fixtures at the floor's real entry (the collected findings, not only the extracted fragments). Criterion 1 carries the red-first proof with the #428 lines. A deliberate break (period split restored) turns it red. The writer and checker share one rule: the sentence-repeat rule itself is unchanged, only what counts as a sentence; if writer instructions describe how sentences are counted, they state the new rule. No model or outside call, no live run, no machinery.

## Leaf architecture

Owned: `.claude/skills/write-satellite-content/scripts/verify-network.ts` (`rawPageSentences`), its tests.

- Consumers relied on: `pageSentences` (strips trailing punctuation), `aboutSentences` alias, `normalizeSentence`, the copy collector `collectPageCopy` (writes `sentences` to `00-network/copy-evidence.json`; its exemption set built from marks and headings through `pageSentences`), `checkCopyRepairLimit`. Their contracts stay; only the extracted units change. Open for the plan: any test or recorded fixture asserting today's fragment output that becomes a false expectation, deleted with its reason.
- markdown-it and sentence-splitter are direct dependencies; markdown-it is already used by `assemble-page.ts` and the renderer. Open for the plan: whether to share the markdown-it instance or options `assemble-page.ts` uses so prose matches what renders.
- Excluded: humanizer `splitParagraphs` (not reused, not changed); exemption policy and repair limits.
