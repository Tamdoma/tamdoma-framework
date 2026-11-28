# Review A: word-split-judged

Base `be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0`, reviewed head `9fdbe5e692` (10 commits). Blind initial review; no contact with B. No commits made (review phase).

## Verification evidence accepted

- `verify leaf 5a383e90841630b2c33e23cda10e773b1bb1ae5b: green` — the trailer-only citation commit `9fdbe5e692` is empty (tree-identical), receipt stands.
- Criterion proofs cited in implementation/report.md with fail-before/pass-after chains: C1 `check c1-brand-break: 0` (red at base `check c1-red-base: 1` — the brand-break package passed before the change), C3 `check pick-u1-measure: 0` (53 pass), C4 `check pick-u2-verify: 0`, C5 `check lane-proof: 0` + `check lane-spine: 0`, C6 `check pick-u3-rules: 0`. Deliberate-break evidence on the landed implementation: `check u1-violation-nodedupe: 1` (dedupe removed → nested red at 2 vs 1), `check u2-violation-unhoisted: 1` (judge reverted → phone cases red). Zero precondition enforced before copy-back: `check u4-zero-check: 0` — 84/84 header captures zero.

## Independent verification performed in this review

- Escaping trap verified in the template literal: `split(/(\\s+)/)` double-backslash in source — correct.
- `inputRevisionFor` read in `unit-outcomes.ts`: revision is sha256 over unit_id + input bytes + capture_manifest_hash + peer hashes, recomputed by the evaluator — so the rewritten `input_revision` fields in unit-outcomes.json/dispositions either match the recomputation exactly or replay halts unresolved. Spine and proof suites green on the re-derived head, which exercises that comparison. Diff scan of all four `unit-outcomes.json` mirrors: zero changed lines outside `input_revision`. Same for evidence.json outside `input_revision`/`re_derived`/`rubric_blob` — judgments, facts, log fingerprints untouched.
- Every phone header capture in the four cases carries `broken_labels` (none missing, none nonzero); all 42 desktop header captures the same.
- seeded-files.json integrity independently recomputed: all entries sha256+bytes match their mirror files across the four cases (1,645 entries distinct-15 alone).
- Mirror byte consistency: 440 capture JSONs byte-match their case counterparts across all four cases, zero mismatches, zero missing.
- rubric_blob in all four evidence files equals the current worktree rubric blob `3acb6996db86e06d046b87484ee58159f809e2ed` (recomputed independently); `re_derived.revision` `c085f6258b` is the actual lane commit holding the rubric edit; `source_revision` untouched everywhere.
- nav-wrap's case defect intact: `home-1024-header.json` still lists the four between-word-wrapping labels in `label_lines` with `broken_labels: 0` — the between-word/mid-word distinction the whole leaf rests on is visibly preserved in the re-derived capture.
- Builder gate diff: `capturePassGate` asserts the pass contract (form never none/both — matches measuredStateFailures' acceptance of `collapsed`), `navWrapGate` layers the stricter case-shape assertions; the distinct-15 call is wired in buildCase. The pass-state/generalized reading matches the design's "measured pass-state gate" wording.
- Measure code read in full: brand node sets are the same sets the clip rules walk (pooled first-anchor content; package text outside details.site-menu) in both expressions; dedupe correct (`controlIsBrandHost` skipped only when the brand set is non-empty, so icon-only controls can't escape counting); closed-menu links excluded by both the control `shown` filter and labelTexts' visibility filter; per-word whitespace splitting identical between brand and control paths; straddle and multi-line fragment conditions match the pre-existing desktop rule exactly.

## Findings

No Fixes. Nits:

- N1 `rendered-review-prep.md` phone-shape enumeration now omits both `label_lines` (pre-existing) and `broken_labels` (this leaf adds). Concern: a prep implementer reading the enumeration gets an incomplete field list. Deferred: the design explicitly excludes this file, the enumeration was already incomplete before the leaf, and the authoritative contract lives in the measure types and the capture contract test. Evidence that would promote it: a consumer actually misreading the enumeration — none traced; the prep script emits captures through captureSite, never the doc.
- N2 a mid-word break split across inline element boundaries (`<span>Circulatio</span><span>n</span>`) would not count: words are built per text node, so each fragment is a one-line word. Concern only: no realistic package source produces intra-word span splits (brand/nav text is plain), the same limitation existed in the desktop rule this leaf replaces, and `label_lines` plus the PNG judgment form a second layer for multi-line control text. Evidence to promote: a real package or renderer emitting inline-split words in chrome.
- N3 `capturePassGate` asserts `label_lines.length === 0` on phone header captures, stricter than the measured pass contract (label_lines is PNG-judged discretionary, not a fail field). Concern: a future legitimate pass-state case with a between-word-wrapping phone control would fail the builder gate. Deferred: inherited verbatim from the pre-existing navWrapGate; the path it guards in distinct-15 is already broken independently of this leaf; nav-wrap's own phone captures are single-line. Evidence to promote: a case needing a wrapping phone control in pass state.

## Docs behavior check

The documented behavior that changed is the rubric's `header` bullet and the `SITE_PACKAGE_HEADER_FIT` rules line — both edited in the leaf itself, stating the rule once each (criterion 6). No AREA.md files in the diff. No other doc page enumerates phone header fields except rendered-review-prep.md (N1). `docs/reference-index.md` unaffected.

## Model-choice and test-quality passes

- No step in the diff decides pass/fail by model-written text or a count standing in for a model's choice. The re-derivation's no-model-call justification is mechanical (zero precondition enforced before copy, verified in the zero-check log) and is exactly the design's recorded reasoning.
- Tests are at the real boundary: the save-check test runs the real CLI on real prepare output with a package-authored defect (the homepage-chain precedent), the measure tests render real fixture pages in a browser, the judge tests run the judge on measured JSON. No unit under test is mocked anywhere in the diff.
- The shapes.html inversion (soft-hyphen CTA outside nav lists now counting 1) is the correct consequence of the brief's shown-controls widening, with the brief as its cited source; red-at-base evidence exists.
- The committed-tests-first order was enforced at planning (commit `1df4cd04ed` predates all product commits); product commits do not edit test expectations except run-fixtures literals (fields added so cases reach their gates — the design's D11 enumeration, no expectation weakened).
- Paid sessions: none anywhere in the leaf; the record explains why (zero precondition) and the evidence supports it.

## Verdict

`nits` — implementation matches plan, design and brief; all six done-criteria proven with fail-before/pass-after chains; independent re-verification of the re-derivation's bindings confirms the report's claims.
