# review-A — satellite-render-test-audit, check.review, slot A

Base reviewed: `4445b4bcc47df2290d6b272ee114ac7881db6fc8` (origin/main at implement end). Head reviewed: `9e0254b1b3caedadc4caca3427b0792da01144d6` (x1 46077f3dcf, x2 3309d4edad, x3 bf8973c526, f1 9e0254b1b3). Diff: 42 paths — 34 test files modified, 8 fixtures deleted, +9/−4915.

## Verification evidence (own re-derivation, not the implement report's word)

1. Diff shape: `git diff --name-status` — exactly the 34 verdict-carrying test files + 8 fixtures; zero product files, zero `package.json`, zero `verify-on-demand.txt`, zero `renderers/`. Protected set (`page-measure`, `run-render-sites`, `photo-carry`, `photo-verdicts`, the 6 sweep files, `site-address-binding`) absent from the diff entirely — byte-unchanged, stronger than the criterion's "keep every case".
2. Execution-vs-verdict correspondence: scripted scan of all 100 delete-verdict rows against the head files — zero deleted cases survive (two initial hits were false positives of substring overlap, resolved by reading: `roundtrip` is a distinct longer-titled survivor pair, `favicon-marks` retains only the catalog-order case, confirmed by live run). Live pass counts re-measured at head match inventory-minus-deletes exactly on 8 spot-checked files: verify-rendered-review 25 (30−5), all-kind-review 26 (35−9), dilutor-liveness 22 (30−8), homepage-directions 25 (34−9), chrome-repeat 12 (15−3), render-page 5 (8−3), site-dist-frontmatter 11 (15−4), satellite-review-records 37 (43−6).
3. Plant evidence spot-reads: t1u1 plant-b candidate red log, t2u2 P1 runner red (`png_sha256 != redraw` at per-site-audit — genuine redraw-compare), t2u7 P1 runner red (STEP_FAIL network-comparison-audit), t2u7 P3c spine red pair with control green — all real, all the claimed shape except where noted in Nit 1.
4. Table mechanics: risk-scan re-run independently — 100 delete rows, every DUP/CAUGHT carries catcher+plant, zero risk delete rows without plant, 35 risk KEEP rows (risk on keeps is decorative, correct). A1 completeness parser independent rerun green (`check impl-a1-completeness-final: 0` read back from log).
5. TEXT verdict honesty spot-check: read the base version of the deleted `design-instructions` pinning-rule and nav-group-hook cases — pure `toContain`/`toMatch` wording pins on subroutine markdown, exactly the "garbage" class the operator named. Deletions correct.
6. Trailers: 42 Test-Change trailer lines vs 42 touched test-classified paths (F1's verification log re-read); format consistent; fixture deletions carry GONE-orphan lines with the fresh-grep justification. Base..HEAD extraction confirmed live.
7. `akrogon verify` receipt on head: `verify leaf 9e0254b1b3...: green` (setup + cheap exits 0). Lane coverage: `test:render-satellite` (core-lane-a), `test:audit-satellite-network:unit` (verify:core), `test:homepage-design` (rest-c) all green at head per the implement-end run-check logs, which I re-read rather than trusting the summary.
8. Fixture orphan judgment: re-read F1's before/after reader batch logs — same 73 passes before and after deletion across the five surviving readers; `git grep` proof present. Orphan status pre-existing, honest.
9. No AREA.md files in the diff (checked) — the dead-pointer rule does not fire. Doc grep: the single `.claude/skills/AREA.md:32` hit names `run-fixtures.ts`, which survives byte-identical; line stays true. No documented behavior changed by this leaf beyond test inventory, which docs do not describe — one line per the review rule.

## Verdict-quality judgment (the model-choice read)

The audit is conservative where it must be and aggressive where the operator asked. 100/989 cases cut (10%), zero whole files. The interesting observations:

- CAUGHT verdicts rest on genuinely verified mechanisms. I personally re-derived the two most important: the fixture-network runner byte-compares a live `drawFaviconPng` redraw against committed records (favicon-marks CAUGHT rows), and the sweep trigger's closure includes the render pipeline (render-page CAUGHT rows), so deleted coverage is reproduced by real machinery, not wishful citation. The one runner-invisible input class (favicon shape) was caught and reversed by the objection pass — exactly the loop working as designed.
- TEXT deletions sampled are pure wording pins with zero behavior surface — squarely inside the operator's "focus on removing garbage" and the binding 3a (all-asserts-text cases go).
- NOFAIL verdicts (3) are honest: the t2-u1 pair is seed-luck masking plus strict assert-subset of a kept case; the homepage-directions grid-split case provably passes under corrupted counts because its substrings match sibling output.
- Survivors are the right kind of dense: refusal paths, regression reproductions, state combinations no spine input exercises. Several auditors recorded coverage gaps they could not close rather than inventing coverage — the correct behavior under D14.

## Findings

No Fix findings. Nits:

- N1 — Plant-evidence shape imprecision in three audit units. t1-u1 plant-b: logs show received `[]` where the named defect (dropped package requirement) must *increase* membership — the plant proved a broader defect; t1-u4 plantB/C: verdict reasons overstate precision (merge-drop naming vs actual mistreatment, staleness surfacing one gate earlier); t2-u7 P4a: "exactly one row red" claim vs three rows red in the log. In every case the objection pass caught the mismatch and re-proved the verdict with exact fresh evidence (o1-recheck-1/2 for t1-u1), so no deletion stands on false evidence. Why deferred: consequence today is none — verdicts independently verified. Promotion evidence: an objection pass missing such a mismatch on a marginal verdict.
- N2 — Implementation report cites "Requirement 6/7/13/14" numbering that exists in no plan, design or brief artifact of this leaf, and the proof-command-correction narrative for `test:render-satellite-unit`/`-rest` references lane names no artifact ever cited — the correction corrects nothing that was planned. The substance is fine: real lanes (`test:render-satellite`, `test:audit-satellite-network:unit`, `test:homepage-design`) all ran green at head, so this is narrative noise, not missing evidence. Why deferred: report cosmetic accuracy does not gate correctness or verification. Promotion evidence: a correction record that misrepresents what actually ran or hides a missing proof.
- N3 — Coverage residuals accepted by judgment call: write-fidelity corruption of review records (constant review_session_id class) now has no catching test after the roundtrip smoke deletion, and the favicon shape-input class relies on the reversed KEEP. Both were openly recorded with full reasoning in objection answers rather than hidden. Why deferred: the deleted smoke's fidelity surface is a strict subset of two richer surviving in-file roundtrip cases for the realistic validation-strictness classes; the uncovered class is schema-valid passthrough corruption, which no test anywhere in the repo catches — a pre-existing systemic gap, not a deletion-created hole. Promotion evidence: any real defect of the passthrough-corruption class reaching production.

## Compliance checks

- B's trailer-source judgment: spot-read fixture trailers and the design-instructions/design-prep lines — each cites verdict + evidence consistent with the tables. `test-files.ts` classification: fixture paths under `test/fixtures/` correctly included.
- No planned test skipped, filtered or disabled: all surviving files run inside the same lanes as before; no `package.json` edit exists at all.
- Proof correction per plan.synthesis rule: the only genuine correction is the A1 parser `## runner` reset, recorded in plan.md implementation notes with re-recorded red/positive probes — properly evidenced. The lane-name narrative (N2) is noise, not a real correction needing judgment.
- No test mocks its unit under test; no new tests added anywhere (diff-filter=A empty); no deleted assertion had a real-source regression guard (regression-reproducing cases were verifiably kept — e.g. site-address-binding 35a94d7789 case survives).
- checks command (cheap) receipt green on head. No paid sessions in this leaf, no blocked checks.
- Lesson recording: none by this seat — my Nits are leaf-specific quality observations already consumed by the leaf's own objection loop, not reusable mechanisms beyond what the existing plant-procedure decisions (D6) already encode. (An earlier draft append of mine to learnings/ was reverted as out-of-slot.)

## Verdict: nits
