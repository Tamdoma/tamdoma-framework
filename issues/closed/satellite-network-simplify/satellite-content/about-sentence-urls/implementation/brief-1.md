# Brief-1: strip links/URLs before sentence splitting (only unit)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/about-sentence-urls-u1` (detached at leaf HEAD `9b567de77`). Owns both files below; no prerequisites; single wave.

## 1. Goal

Fix the `cross_site_sentence_repeat` false positive: `aboutSentences` must split prose only. Plan decisions: D1 (preprocess inside `aboutSentences`, signature unchanged, `normalizeSentence`/`repeatFindings` unchanged), D2 (order: footer, inline links+images to anchor, `[text][ref]` to text, ref-definition lines removed, autolinks removed, bare URLs removed, then split), D3 (images keep alt text), D4 (local regexes in `verify-network.ts`; no `content-weaver-contract.ts` change; no live-replay change), D5 (tests in `verify-network.test.ts` only).

## 2. Numbered acceptance criteria

- AC1: two about bodies sharing only URLs (inline link, bare URL, autolink forms) with different surrounding prose produce no `cross_site_sentence_repeat` finding.
- AC2: two about bodies sharing a real prose sentence still produce the finding, including when that sentence contains a link, compared on anchor text (same sentence, different link targets, still flags).
- AC3: an e2e `runVerify` test reproduces run-14: site-1 body with `[permit guide](https://www.cabq.gov/planning/building-safety-division/permits)` and site-3 body with `[Water Information](https://www.cabq.gov/water/)`, different surrounding prose, asserts no `cross_site_sentence_repeat` finding. Fail-first: this test must fail on the unmodified code (both bodies yield the `"cabq"` fragment today; verified: `"See [Water Information](https://www.cabq.gov/water/) for guidance 3."` normalizes to `["see water information https www", "cabq", "gov water for guidance 3"]`).
- AC4: existing tests in the file keep passing unchanged (sentence-helper test, planted-repeat tests).

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` lines ~700-870 (`aboutSentences` at ~710, `normalizeSentence`, `repeatFindings`)
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` (helpers `makeRepo`/`writePage`/`runVerify` at top; sentence test ~1107; repeat e2e tests ~1215-1360 to copy)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` lines 741-772 (`scanPageLinks` reader-view semantics; reference only, do not edit)
- Pattern to copy: the local link-strip regex style already used in this codebase, e.g. `stripLinks` in `.claude/skills/write-satellite-content/scripts/assemble-page.ts:179` (`text.replace(/\[[^\]]*\]\([^)]*\)/g, ' ')`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

- `.claude/skills/write-satellite-content/scripts/verify-network.ts`: add preprocessing at the top of `aboutSentences` per D2. Keep the footer strip, keep split `/[.!?…]+/` + trim + filter-empty. Needed signature: `aboutSentences(body: string): string[]` (unchanged). Suggested replacements in order: `/!?\[([^\]]*)\]\([^)]*\)/g` to `$1`; `/\[([^\]]*)\]\[[^\]]*\]/g` to `$1`; `/^\s*\[[^\]]+\]:\s*\S+.*$/gm` to `' '`; `/<https?:\/\/[^>]*>/g` to `' '`; `/https?:\/\/\S+/g` to `' '`.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts`: unit cases (inline link yields anchor-text sentence with no URL fragment; bare URL removed; autolink removed; ref definition removed; image keeps alt text) plus e2e no-finding case (AC3) plus e2e still-flags case (AC2, shared sentence containing a link with different targets on each site).
- This unit owns both paths. No consumed output from another worker. No new interfaces or exports.

## 5. Do-not, reasons and exceptions

- Do not change `normalizeSentence`, `repeatFindings`, or any other function: the splitter input is the root cause and the plan locks the rest.
- Do not touch `content-weaver-contract.ts` or any file outside the two listed: design ownership is `aboutSentences` + its tests; wider edits break review scope.
- Do not touch live-replay code or fixtures: explicitly excluded by design.
- Do not weaken any existing test expectation: existing green tests are the regression net.
- Do not open, print, or write `.env` files: no credential exists for this work.
- On any conflict between this brief and the live code, return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: exclusions above hold because scope, ownership, and the regression net must survive this unit; the only exception to any of them is a revised brief from B.

## 6. Ordered steps

1. In the worker worktree, run `bun install` once, then read both owned files (AC1-AC4 context).
2. Write the new unit + e2e tests first (AC1-AC3); run the test file and paste the fail-first red output showing the `cabq` fragment finding (AC3).
3. Implement the `aboutSentences` preprocessing (AC1-AC3).
4. Rerun the test file green; confirm the pre-existing tests in the file pass unmodified (AC4).
5. Run the section 7 command green.
6. Commit only the two owned files on the detached worktree with message `about-sentence-urls u1: strip links/URLs before sentence splitting`; return the commit ID with the section 8 report.
- Advisory size: 2 files, under 8 turns.

## 7. Commands

```sh
AKROGON_BASE=9b567de7739ada3b7c40e388286846142736859c
bun run hooks:parity && bun run contracts:verify
```

For red/green evidence also run `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` from the worker worktree root. Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when AC1-AC4 hold with pasted red-then-green test output, the section 7 command passes, and exactly the two owned files are committed. No e2e artifact path beyond the test file. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
