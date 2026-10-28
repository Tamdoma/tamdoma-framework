# Review A: prose-sentence-split

Base: `713182777f99969486c04b98fb63b62845edf1c7`
Reviewed head: `9b9a7059c7ccc5a3aba503e63f7f92d8ab7cb91e`
Diff: `verify-network.ts` (+55/-21), `verify-network.test.ts` (+106/-7)

## Evidence

- `check verify-network-tests: 0 implementation/check-verify-network-tests-1793146628805-302472.log` — 71 pass / 0 fail on the reviewed head.
- `akrogon verify` on `9b9a7059c` — green (cheap checks receipt).
- Red-first logs cited by plan verified on disk:
  `check-planned-tests-red-1793146424620-253474.log` (criterion-1 test quoting `1.`, `rivet.`, `com, 2026-10-19.`),
  `check-c3-structural-break-1793146509295-286069.log` (fence/footer text quoted under the temporary strip removal; reverted, `git diff` clean).
- Type surface: `bunx tsc --noEmit -p tsconfig.skills.json` errors in verify-network.ts (4) and the test file (7) reproduced identically on the base file — pre-existing, none introduced by this diff.
- `git diff` reviewed line by line: `rawPageSentences` matches plan D1-D5; `pageSentences`, `normalizeSentence`, `aboutSentences`, `collectPageCopy` marks, `repeatFindings`, `checkCopyRepairLimit` untouched.
- `inlineProse` autolink drop: markdown-it emits `markup: 'autolink'` on both `link_open` and `link_close` (verified by token probe at planning), so the counter pairs correctly; authored `[label](url)` (empty markup) keeps children; bare `https?://`/`www.` stays `text` under `linkify: false`.
- Exemption surface: marks/headings fed through `pageSentences` are plain text, produce identical normalized forms; `##` heading marks still yield empty sentence lists as before.
- `Test-Change:` trailer on `f58395bc6` cites the locked design (Q4 4a) and correctly describes the two expectation updates plus added cases; no other expectation changed in the diff.
- Docs: `phases/verify.md`, `shared/cross-site-copy-rule.md`, `kit/quickref.md`, `targeted/repair-paragraphs.md` describe the verbatim-repeat rule and exemptions, never the segmentation mechanism — no documented behavior changed.
- `implementation/report.md` records changed files, refresh (no-op), commands with results, base and head.

## Findings

Nit 1 — table cells and non-footer `html_block` content no longer reach the
sentence surface (the old regex path kept them). Deferred: outside the locked
kept-prose list (paragraph/list-item text) and consistent with the
code/headings drop direction; no realistic source today — promoted to a Fix
if a real page body ships repeated copy inside markdown tables or `<div>`
blocks that the floor then misses.

Nit 2 — `&amp;` (and other entities) decode before normalization, so a norm
like `tom & jerry` no longer carries `amp`. Deferred: only makes matching
more faithful to rendered text; no criterion names entity form and no real
input shows a missed repeat from this today.

## Verdict

nits — implementation matches the plan and locked design; every criterion
has red-first and green proof at the real boundary; two deferred edge
observations only.
