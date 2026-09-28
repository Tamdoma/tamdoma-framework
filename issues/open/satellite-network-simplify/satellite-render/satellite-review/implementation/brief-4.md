# Brief-4: advisory metric plus calibration plus fixtures

## 1. Goal

Add the near-similarity signal beside the unchanged exact check, calibrate its candidates, and extend fixtures for the #63 proof. Plan D17, D18, D19 plus implementation notes (payload 3.1.0). Covers checklist items 11, 12, 16.

## 2. Numbered acceptance criteria

1. Per-site payload gains normalized tag shingles per page with page kind and region (chrome is header, nav, footer; main is the rest). Renderer payload version is `3.1.0`; consumers accept `2.0.0`, `3.0.0`, and `3.1.0`. Existing audit fixtures pass without edits. The network comparison writes advisory results in their own list outside the pass/fail pairwise set and never changes pass or fail.
2. `dom_structural_similarity` values and threshold behavior are unchanged. Synthetic DOM tests prove identical input scores 1, disjoint input scores 0, and chrome and main score separately.
3. `calibrate-similarity.ts` beside the metric reads an operator-labelled pairs file (`similar` or `different` per pair) and reports false-positive and false-negative rates per candidate (Jaccard or containment, shingle size). It sets no threshold. Arithmetic is tested on a synthetic labelled set.
4. Fixture network gains two rendered site pairs: one visibly duplicated (same chrome and layout, different text) and one visibly differentiated. The review runs without assignment labels. Every P2 result carries capture evidence. The report lists each pair advisory score and exact-check value. Transcript, site reviews, and captures are kept for criterion 14. #63 resolves only when evidence fails the duplicated pair and passes the differentiated pair.

## 3. Read-first list

- Plan D17-D19 plus implementation notes in `../plan.md`
- Design `Metric` section in `../design.md`
- `test-audit-satellite-network/scripts/audit-core.ts` payload plus `pairwiseResults`, `structuralSimilarity`, `jaccard` (do not change exact path)
- `.claude/workspaces/seo/satellite-network/test/` fixture harness (extend, do not fork)
- Brief-1 records (advisory read by the review) plus brief-2 judgment doc (metric is advisory input)
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit `audit-core.ts`: add `tag_shingles: Array<{ page_slug: string; page_kind: PageKind; region: ReviewRegion; shingle_hashes: string[] }>` to `Payload` for renderer `3.1.0` only (legacy `2.0.0` omits it); bump renderer write to `3.1.0`; accept three versions on read; keep `structural_digests`, `content_shingles`, thresholds, and `pair()` untouched.
- New `test-audit-satellite-network/scripts/network-near-similarity.ts`: export `nearSimilarity(leftShingles: string[], rightShingles: string[], method: 'jaccard'|'containment', shingleSize: number): number` plus `advisoryPairs(payloads): AdvisoryResult[]` with `{ left_site_id, right_site_id, page_kind, region, jaccard, containment }`. Network comparison appends `advisory_near_similarity` list to its output.
- New `test-audit-satellite-network/scripts/calibrate-similarity.ts`: CLI `<pairs_file>` where pairs file is JSON `{ pairs: [{ left: string[]; right: string[]; label: 'similar'|'different' }] }` plus per-candidate `{ method, shingle_size, false_positive_rate, false_negative_rate }` stdout. Pure arithmetic function exported for tests.
- Fixtures: extend the satellite fixture network with the two pairs (reuse existing site builders; visibly duplicated means same template plus chrome with different prose, differentiated means different variant assignment plus layout). Add synthetic DOM unit tests and a synthetic labelled set for calibration. Red then green.

## 5. Do-not, reasons and exceptions

- Do not change exact-check bytes, values, or thresholds: Q11 keeps it unchanged. Exception: none.
- Do not let the advisory list change pass or fail: blocking is a later operator decision. Exception: none.
- Do not set a threshold in the calibration script: it reports rates only. Exception: none.
- Do not run the live subscription review here: brief-5 stages the live-run artifacts. Exception: fixture pairs only.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: exact unchanged, advisory never blocks, no threshold, no live session; mismatch over silent change.

## 6. Ordered steps

1. Payload plus advisory (criteria 1-2): derive synthetic DOM plus fixture-unchanged tests, then implement shingles and advisory list green.
2. Calibration (criterion 3): derive arithmetic tests on a synthetic labelled set, then implement script green.
3. Fixture pairs (criterion 4): build the duplicated and differentiated pairs, prove advisory plus exact values differ as expected, keep captures for the live run.
4. Run section 7 command; repair within this brief only.

Advisory size: about 6 files and under 24 turns (4 per file); beyond it return a mismatch with evidence, not a hard cutoff.

## 7. Commands

`export AKROGON_BASE=17cfef2aa18dbb8679251114e6fe6f0c501dfb92 && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted test output and the section 7 command green. Report limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
