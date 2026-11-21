# Review A: repeat-evidence-list (check.review)

Base `7556d9d9b87339faf32d317eaeb876aaab4a84d1`. Reviewed head `020860c4e9bd8f51ef95f1615ee17bf64a2e27e8`.
Diff: `.claude/skills/test-verify/scripts/find-repeated-passages.ts` (new), `.claude/hooks/tests/find-repeated-passages.test.ts` (new). No `Test-Change:` trailers, because no existing test file changed.

## Against plan, brief, design

- D1-D9 are implemented as planned. `check-writing-pages.ts` is unchanged (design exclusion held). No verify, review or writer text was touched.
- Output shape matches D2 and the design interface. Route comes from `units[].route` and `page_type` from frontmatter, as the design corrections require.
- C1-C5 are each proven by the planned CLI test at the real boundary (spawned CLI). The report ran the plan's command on the committed head: 5 pass (`check find-repeated-passages-head: 0`). No planned test was skipped, filtered or edited after planning.
- The thresholds (D7) are read as a model choice. No check fails on them and the exit code never depends on candidates. This complies with standing-design's model-choice line.
- `akrogon verify` receipt on `020860c4e`: green.
- No AREA.md is in the diff. Docs: no page describes this CLI yet (`content-writing-coverage.md` wiring belongs to repeats-move-to-verify), so no documented behavior changed.

## Live checks run in this review

- Recorded real write-content manifests `client-voice-spine/review/website/{before,after}/manifest.yaml` and `ecommerce/good/review/before/manifest.yaml`: exit 0, `{"candidates":[]}`. Real frontmatter, including quoted `page_type`, parses.
- Copy of `review/website/before` with one 18-word sentence planted on both `core` pages:
  - No `--units`: one group that keeps `homepage` (route `/`) and changes `contact`.
  - `--units homepage`: one group that keeps `contact` and changes `homepage`. This is the selected page, even though it is shallower.
  - `--units nope`: exit 2 naming the manifest. No arguments: exit 2 with usage.
- `client-voice-spine/website/{inputs,artifacts}/rewrite/site/manifest.yaml` exits 2 with `units[0].route missing`. These are dev-build-astro extraction manifests (their header says so), not write-content manifests. The brief scopes the CLI to write-content manifests, so this is correct.

## Findings

No Fix.

- N1. The sentence split also breaks on newlines, so a prose paragraph hard-wrapped over several lines is compared line by line. Concern only: every recorded writer page puts one paragraph on one line. It would become a Fix given a real writer page with wrapped paragraphs whose repeat goes unlisted.
- N2. Straight `"` used as an inch mark (`2" pipe ... 3" drain` on one line) would pair and drop the prose between them as a "quote". Handcrafted only, with no real page shown. Real page output with such a pair hiding a repeat would promote it.
- N3. The run index copies its array on each insert (`[...(index.get(run) ?? []), at]`), which is quadratic in how often a run occurs. This is harmless at site scale (131 pages in #729). A measured slow run on a real site would promote it.

## Verdict

nits
