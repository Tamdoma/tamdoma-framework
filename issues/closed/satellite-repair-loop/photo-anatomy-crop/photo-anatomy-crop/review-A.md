# check.review — slot A, photo-anatomy-crop

Base `26ba0e32c2` (origin/main at review), reviewed head `2531b92cdd`.

Verdict: **nits**

## Evidence

- `akrogon verify` on the reviewed head: `reuse receipt 18bb99fa-8e9c-4c1f-9310-a6aca4d8ecbc tree=0071fae8ee9592065fabe4fc4e95351bf062678c` — the two trailer-only empty commits leave the tree untouched, so the green receipt on `c9619fc200` covers the head. Full check set green per that receipt.
- Diff reviewed: 9 commits, 48 files. Product diff is exactly the plan's change list: version constant + crop sentence in `satellite-review-records.ts` (sentence placed after the anatomy-and-objects clause, before "Judge from the image bytes", per D1), verbatim copies in both lanes at `1.2.0`, the two crop-mechanics pointers (D4), example JSON rule_versions at 1.2.0, the planned `carry_path` description rewrite (plan.md line 21), `prior-review.json` verdict rule_version (D5), the test helper constant (D6), the pin test (criterion 1), the 1.1.0-expiry test (criterion 2) and the four re-recorded recording trees with README provenance updates (D7, D8).
- No residual `1.1.0` anywhere the rule is stated: the two `version: "1.1.0"` hits are subroutine frontmatter versions (design exclusion "frontmatter version lines stay untouched", precedent 8d71bdbe06), the others are the unrelated `VARIETY_FINDINGS_SCHEMA_VERSION`. No photo-rule version claims in `docs/`, `.claude/docs/`, `README.md` — checklist line accurate.
- C4 reading (model choice, read on the photo-carry transcript per plan): `agent-ac8eca9bf0233ca7b.jsonl` lines 71-75 — the reviewer ran the documented sharp extract writing `.temp/photo-crops/site-1/entry-1-face.png` (the runner's face, the one visible anatomy in the judged entries), read the crop, and deleted the crop directory (`rm -rf .temp/photo-crops/site-1`) as part of the verdict write at line 91. Entry 0 carried (never judged); entry 2's illustration shows no hand, foot or face, so nothing to crop. The mechanism as designed operated in the recording.
- Recording coherence: the recorded review carries entry 0 as pass with its 1.2.0-keyed input_key, fails entry 1 on relevance (verbatim rule clause named), passes entry 2, 22/22 P1 captures pass, `result: fail` consistent with the entry 1 verdict. All four evidence.json files pin rubric blob `3e727a986cd27724e5ee854daed5e6f960931a46` = the blob id of the current rubric at head.

## AREA files

None in the diff.

## Doc pages

`rendered-satellite-review.md` and `photo-gate.md` are the changed behavior's doc pages; both reviewed line by line above. The crop pointers are coherent with the rule sentence and name sharp (already a dependency), the `.temp/photo-crops` location and the delete-after-verdict cleanup. One inconsistency inside `photo-carry/recording/README.md` — Nit 1 below.

## Nits

1. **`photo-carry/recording/README.md` Replay section is stale against the test it describes.** It still reads "checks the carried verdict, the relevance fail, the broken-photo finding and `requirePhotoVerdicts`", while the test no longer asserts the relevance-fail or broken-photo-finding outcomes (removed as model-choice proxies in `923b40f0d3`) and the 1.2.0 recording produced no photo finding at all. Deferred: the Case section in the same README already carries the accurate sentence ("whether a session catches it as a `photo` finding … is the reviewer's judgment — the 1.1.0 recording caught it, the 1.2.0 recording did not"), so a reader landing on the file gets the truth one section earlier; consequence is confusion in a fixture README, no behavioral criterion hit. Promotion evidence: anyone relying on the Replay paragraph to write or audit a replay test.
2. **`expect(siteReview.result).toBe("fail")` was deleted although still true in the new recording.** The recording's `result` is `fail` (entry 1 verdict), so the old expectation was never false — its deletion needed no model-choice justification. Deferred: `writeSiteReview` derives `result` mechanically from the verdicts ("the result fails when authored fail, any P1 entry fails or any final verdict fails"), the deleted assertion could never diverge from what the writer writes, and the derivation itself is covered by the C4 writer tests in the same file; nothing the assertion could catch is now uncaught. Promotion evidence: a refactor that stops routing recorded reviews through `writeSiteReview`'s derivation.

## Fix candidates considered and rejected

- **The re-recorded 1.2.0 session missed the planted overlay defect on entry 2** that the 1.1.0 recording caught. Not a Fix: the plant is a page-layout defect (inline style positioning the photo over body text), orthogonal to the anatomy-crop mechanism this leaf adds; the rubric text unchanged by this leaf governs that judgment; whether a session catches it is the reviewer's judgment, as the case README itself now records. The brief's done-criteria name no detection outcome, and criterion 3 requires only green recording replays, which hold. The miss is noted in the implementation report as residual evidence.
- **Crop coordinates in the pointer are placeholders `<x> <y>`.** Not a defect: locating the anatomy is inherently the reviewer's judgment; the mechanical part (extract at native scale, read, delete) is specified.
- **Deletion scope (`rm -rf` the site crop dir) vs the text's singular "crop".** The text says delete "it" after the verdict; deleting the whole per-site crop directory after the site's judgments satisfies the purpose (nothing stale survives the round) and is what the recorded session did.

No operator actions. No covered operations launched in this review.
