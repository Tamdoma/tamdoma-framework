# Leaf review D: held-files

Re-checked at HEAD 5c72519c8, 2026-11-18.

## crawl-project-strip

- V1 (second scratch root): the integration runner already makes one scratch folder per integration at `.temp/integrations/<integration>` (`integrations/_runner.ts:69-72`), and the test context uses it (`integrations/tests/seo-spider.test.ts:29`). The draft adds a second root, `.temp/seo-spider`.
  - brief.md line 5 and criterion 3, design.md K1 and the Interfaces line: replace `path.join(repoRoot(), '.temp', 'seo-spider')` with `path.join(repoRoot(), '.temp', 'integrations', 'seo-spider')`, and `.temp/seo-spider/` with `.temp/integrations/seo-spider/`.
  - K1's purpose (under `repoRoot()`, one filesystem) is unchanged.
- V2 (existing test not named): `integrations/tests/seo-spider.test.ts:901-903` asserts no `.staging*` entry under `seo/<site>/crawls/` after a provenance mismatch. Once staging moves, it passes without checking anything.
  - design.md "Owned" line: add "the existing provenance-mismatch case's staging assertion moves to the scratch root (it reads `crawls/` today and would pass vacuously)".
- V3 (criterion 3 wording): a fresh pull has a new run id, so it has no prior `raw/`. "the prior run's `raw/` is unchanged" can only be shown on the reuse path.
  - brief.md criterion 3: replace "the prior run's `raw/` is unchanged" with "on the reuse path the run's existing `raw/` and `provenance.json` are unchanged, and on the fresh path no run folder with a `raw/` is left".
- V4 (consumer missed): `computeStructuredDataExtraction` reads the run folder between the move and the manifest (`integrations/seo-spider/shared.ts:1024-1025`).
  - design.md "State changed and its consumers": add "`computeStructuredDataExtraction` (reads `raw/` structured-data CSVs after the move, unaffected by the strip)".

## held-print-summary

- W1 (owned surface missing): the two checkpoint handlers call the reader through `controls`, which is the `hook-state` module (`.claude/hooks/userprompt/userprompt-controls.ts:22`, `:192`, `:282`, `:426`). That module re-exports `readLiveHeldFiles` at `.claude/hooks/infrastructure/hook-state.ts:234`, and `advance-phase.ts:30` imports from the same place. The new helper needs the same re-export, and that file is not owned.
  - design.md "Owned" line: add "`.claude/hooks/infrastructure/hook-state.ts` (the re-export beside `readLiveHeldFiles`)".
- W2 (criterion 3 cannot hold as worded): a deleted path is marked missing only when it is untracked and git reports nothing for it (`.claude/hooks/infrastructure/step-commit.ts:638-640`). A tracked held file that is deleted shows as a deletion and stays listed.
  - brief.md criterion 3: replace "Two sibling paths deleted from disk while held" with "Two sibling untracked paths deleted from disk while held".
- W3 (existing test, already compatible, name it): `.claude/hooks/tests/step-commit-baseline.test.ts:373` expects advance stdout to contain one held path. It holds one path in its group, so it keeps passing. The design lists this file under "rewritten".
  - design.md Standing design paragraph: move `step-commit-baseline.test.ts` from the rewritten list to "Single-path assertions that already pass stay".
- W4 (consumer missed): `drainCompletionNotices` also writes the joined notice and held text to the hook log (`userprompt-controls.ts:337-338`).
  - design.md "State changed and its consumers": add "the `batch-complete` log entry in `drainCompletionNotices`, which carries the same text".

No other findings. Both leaves' criteria name observable results, and the binding texts match the fork files.
