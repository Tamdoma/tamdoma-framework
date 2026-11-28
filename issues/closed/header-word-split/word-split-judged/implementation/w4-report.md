# W4 report — check.fix round 2 surgical header-measurement refresh (F4 cascade)

Worker: W4, worktree branch `word-split-judged-w4`, base `1e1abe65df` (W3 head). Driver: `implementation/rederive-cases.mjs` (the round-1 driver adapted in place to the surgical round; scratch, never committed) plus `implementation/w4-commit.mjs` (programmatic commit/trailer helper) and `implementation/w4-trailer-audit.mjs` (cross-commit audit).

## Commits in order

1. `58f13783037942e90186175bf237fecb161904c1` — test(rendered-review): surgically refresh the stub case measurement bindings for the word-split-judged check.fix round 2 (F4)
2. `e957a89540873d0e29eb442d76414b52d5cd23f8` — test(rendered-review): surgically refresh the nav-wrap case measurement bindings for the word-split-judged check.fix round 2 (F4)
3. `50185352052258176aecefecee74c166645bab86` — test(rendered-review): surgically refresh the photo-carry case measurement bindings for the word-split-judged check.fix round 2 (F4)
4. `0d374e3368c04248a22e2e7dd4f92c981a5f8f1a` — test(rendered-review): surgically refresh the distinct-15 case measurement bindings for the word-split-judged check.fix round 2 (F4)

81 fixture paths changed total, all inside `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/**`. Every commit message was generated programmatically: one single-line `Test-Change:` trailer per touched fixture path, parse-verified before committing (`git interpret-trailers --parse` count == staged path count) and audited after committing against the committed message.

## Green checks (all through akrogon run-check)

| check | result | log |
|---|---|---|
| w4-proof | `check w4-proof: 0` | implementation/check-w4-proof-1795671944963-1848079.log — 41 pass, 0 fail, 307 expect() calls |
| w4-spine | `check w4-spine: 0` | implementation/check-w4-spine-1795671952064-1848510.log — 3 pass, 0 fail, 31 expect() calls |
| w4-zero-check | `check w4-zero-check: 0` | implementation/check-w4-zero-check-1795671952211-1848914.log — zero-check clean (invoked exactly as the brief: `node implementation/rederive-cases.mjs zero-check` from the leaf) |
| w4-verify | `check w4-verify: 0` | implementation/check-w4-verify-1795671952471-1849017.log — 27 pass, 0 fail |
| w4-coverage | `check w4-coverage: 0` | implementation/check-w4-coverage-1795671927709-1847445.log — distinct-15 captures 360 recorded 360 missing 0 extra 0 (B's coverage holds); stub 24/12, nav-wrap 25/13, photo-carry 44/22 all 0 missing 0 extra |
| w4-surgical-audit | `check w4-surgical-audit: 0` | implementation/check-w4-surgical-audit-1795671932512-1847685.log — 81 fixture paths changed since base; 36 capture manifests verified to diff in the measurement_hash line pair alone; zero capture JSON/PNG bytes changed outside manifests; 0 violations |
| w4-trailer-audit | `check w4-trailer-audit: 0` | implementation/check-w4-trailer-audit-1795671987799-1850759.log — 2/2, 7/7, 9/9, 63/63 trailers clean across the four commits |
| w4-mirror-verify | `check w4-mirror-verify: 0` | implementation/check-w4-mirror-verify-1795671924038-1847251.log — byte-identity: distinct-15 1701/1701, nav-wrap 62/62, photo-carry 229/229, stub 60/60, 0 byte diffs, 0 set diffs |
| w4-purity-audit | `check w4-purity-audit: 0` | implementation/check-w4-purity-audit-1795672263954-1862144.log — field-level purity of every outcome/evidence/review change, judged mirror reviews byte-identical 4/4, distinct-15 capture content byte-identical to B's restoration state 1440/1440 |
| w4-capture-photo-carry | `check w4-capture-photo-carry: 0` | implementation/check-w4-capture-photo-carry-1795671375788-1792135.log — both sites re-captured for real, pass-state clean, 22/22 shared tuples byte-identical (JSON and PNG) per site |
| w4-capture-navwrap | `check w4-capture-navwrap: 0` | implementation/check-w4-capture-navwrap-1795671432684-1797515.log — builder-path re-capture, pass-state clean, case-shape gate pass (inline form, every label wraps at 1024), 13/13 shared tuples byte-identical |
| w4-capture-distinct-15 | `check w4-capture-distinct-15: 0` | implementation/check-w4-capture-distinct-15-1795671607116-1799363.log — all 15 sites re-captured for real, pass-state clean, every shared tuple byte-identical (295 shared tuple comparisons clean: json match == png match == shared count on all 15 sites) |
| w4-case-stub / w4-case-navwrap / w4-case-photo-carry / w4-case-distinct-15 | `0` each | per-case seed-fix/mirror/rebind/finalize/evidence chains |
| w4-commit-stub / w4-commit-navwrap / w4-commit-photo-carry / w4-commit-distinct-15 | `0` each | per-commit parse verification + post-commit audit inside each run |
| w4-baseline-proof / w4-baseline-spine | `0` each | pre-mutation baselines at the round base: proof and spine already green, so the round did not repair or break either suite — it refreshes the honest bindings |
| w4-capture-navwrap (first attempt) | `1` | implementation/check-w4-capture-navwrap-1795671391524-1794927.log — driver bug: I transcribed the nav-wrap label literals from memory instead of copying case-nav-labels.ts; the gate labels were wrong, the case-shape check failed on the driver side, no fixture bytes involved. Fixed by copying the constants verbatim; re-ran green above |
| w4-commit-stub (first two attempts) | `1` | implementation/check-w4-commit-stub-1795671761760-1835043.log, check-w4-commit-stub-1795671776438-1835542.log — driver bug: porcelain two-column parsing (trim ate the leading status space); no commit was created by the failed attempts, re-ran green above |

## Rubric revision pin (F4-D3/brief requirement)

`git log` over `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` on this lane: current commit `24061cb98aace66ddd835a722c3b6053d730ae27` (docs(word-split-judged): state the header word-split rule in the rubric and package rules). `git show 24061cb98a:<rubric>` byte-compared against the worktree file with `cmp`: identical. Worktree blob id `3acb6996db86e06d046b87484ee58159f809e2ed` equals the `rubric_blob` every evidence.json already carried — the driver's evidence step asserts this equality and would have stopped on drift. `re_derived.revision` was set to `24061cb98a...`, `at` to 2026-11-26, and the F4 surgical-refresh sentence appended to each case's reason.

## The surgical refresh, measured

- `measurementIdentity()` recomputed by the fresh captures: `ce44086e6039a56c4433cc59700a3c8074860cfa707a9f8d238afca3b3e796ee` (was `d1730e3bd93f13068ccf17b08cfda1e312a46426770f1a578a1e4a5b29105e37` under round 1's measure). Every fresh manifest carried exactly this value; the driver compares it against a direct `measurementIdentity()` call and stops on disagreement.
- Zero-check ran before anything else on every fresh capture: 60/60 distinct-15 header captures broken_labels 0, 8/8 photo-carry, 4/4 nav-wrap u7-judge, zero pass-gate failures, zero missing fields. The nav-wrap builder-path gate additionally verified the case shape (inline form at desktop widths, every bar label plus the CTA in label_lines at 1024).
- Shared-tuple byte comparison, fresh vs committed: byte-identical everywhere, JSON and PNG alike — distinct-15 295/295 shared tuples across 15 sites, photo-carry 22/22 + 22/22, nav-wrap 13/13. The F4 prediction held exactly: no committed fixture brand carries whitespace-only text nodes between spans, so no measured byte moved.
- Tuple-set deltas were protocol shape only, exactly as F4-D2 predicts: fresh-only tuples are the nav-groups pairs (2/site) and the 5 re-picked scrolled captures; committed-only tuples are the 65 restored historical captures (60 `/areas` + `/areas/downtown` default pairs plus the 5 `/contact/thank-you` scrolled pairs). The 65 were absent from fresh output, which is correct protocol behavior, not a mismatch; nothing was dropped, rewritten or re-captured over them.
- Copy-back count for the whole round: zero capture files, zero PNGs, zero measured JSONs. The only capture-adjacent write was the in-place `measurement_hash` string replacement in each measured manifest (exactly one occurrence verified before writing, every other byte preserved).
- Stub manifests carry no `measurement_hash` at all (authored channel), so the rebind was vacuous there exactly as in round 1; u7-peer likewise.

## Cascade results per case

- stub: seed-fix fixed point at iteration 1 with zero rewrites; mirror byte-identical; input_revision unmoved (`sha256:27f4fac3...`). Commit carries evidence.json + README only.
- nav-wrap: seed-fix rewrote u7-judge/prior-review.json once (capture_manifest_hash rebind), fixed point iteration 2. input_revision `sha256:248364266...` to `sha256:2d4eafd86...`. 7 files.
- photo-carry: seed-fix rewrote site-1/prior-review.json once; input_revision `sha256:b387efbf0...` to `sha256:d522ed915...`. 9 files.
- distinct-15: seed-fix rewrote all 15 prior reviews once, fixed point iteration 2; input_revision `sha256:4fd74e7f6...` to `sha256:de9282782...`; 63 files (30 manifests case+mirror, 15 prior reviews, 14 seeded peer mirror site-reviews, unit-outcomes, evidence, seeded-files, README).

## Purity audit (git object diff, base `1e1abe65df` to HEAD)

- `unit-outcomes.json` per case: only the unit record's `input_revision` and its single `attempts[0].input_revision` changed. Verified recursively over the JSON; stub unmoved.
- `evidence.json` per case: only `re_derived.revision`/`re_derived.reason` plus `dispositions[].input_revision` where the recompute moved (distinct-15 unchanged at `at` because B's restoration already bound the current rubric commit `24061cb98a`; its revision was already correct and only the reason extended).
- prior reviews and seeded peer mirror reviews: only `capture_manifest_hash` changed anywhere (verified on every changed review file).
- The judged mirror `site-review.json` of all four cases is byte-identical to the base. No log.md, handoff.json, agent transcript or .spec/testing/logs byte changed. No capture JSON/PNG byte changed anywhere (the w4-surgical-audit check), and all 1440 distinct-15 capture content files are byte-identical to the B-restoration state (verified against `44170e4cc5`).

## Deviations

- D1: the brief scoped the input_revision rebind to "the mirror unit-outcomes.json files only". Round 1 rebound evidence.json dispositions in lockstep, and the green-proof requirement ("the evaluator recompute must match — the proof exercises it") forces the same here: `evaluateAttempt` recomputes input_revision from the materialized tree and the proof compares the recomputed outcome against evidence.json dispositions field-for-field. I rebound `input_revision` in evidence dispositions exactly where it moved and nowhere else (purity audit above); the trailer on evidence.json names it. This matches round 1's precedent rather than the narrower literal reading, because the narrower reading cannot produce a green w4-proof. Every other word of the constraint held: nothing but input_revision fields moved in either store.
- D2: two driver bugs hit red run-checks mid-round (nav-wrap label constants transcribed wrong; porcelain parsing trim bug), both fixed and re-run green, both recorded above. No fixture bytes were involved in either failure: the first fails before any write, the second before any commit.
- D3: evidence reason sentences for the F4 refresh were authored per case (the brief's "extended one sentence" reads as one per case; the round-1 pattern did the same).
- D4: `re_derived.at` did not change value this round because both rounds share the date 2026-11-26; the field was still rewritten honestly (same value).

No model call ran anywhere. No measured value was typed or patched. No recorded judgment, disposition value, artifact revision or log fingerprint was edited or deleted. The 65 historical captures B restored survive byte-for-byte.
