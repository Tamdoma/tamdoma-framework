# Fork notes, slot B: wrong-use-rule (#1009)

Blind notes, 2026-12-03. My own position, not a review of A.

## Evidence used by all four questions

E1 · `better-than-training`, origin repo history, read 2026-12-03 through `gh api`. The three rejected photos are recoverable from MDConsultingNY/maintenance-bar under `seo/satellite-network/maintenancebar-seattle-wa-2026-12/`:
- capped needle: `site-6/06-images/pages/seattle-lip-filler-injectors-side-by-side/<slug>.webp` at commit 5e1b3fbaf1, sha256 05191481…f8a1c4, 936x1170.
- paper past the clipboard: `site-3/06-images/pages/seattle-med-spas-for-a-first-visit/<slug>.webp` at 5e1b3fbaf1, sha256 6a2fea14…ef0f8, 972x1296.
- upside-down clipboard: same path at 14586c8b03, sha256 4e357b08…676857.
- accepted replacements: same paths at 14586c8b03 (site-6) and 303b018c5c (site-3).
So the Needs watchpoint (images needed for a live check) is met already. It is not a late find.

E2 · `better-than-training`, measured 2026-12-03. Four blind judge runs, one fresh subagent each, same five photos in neutral names (three rejected, two accepted replacements), page titles given, defects not named, crop command as in `photo-gate.md`. Verdicts on the three rejected photos (needle / upside-down / overhang) and the two accepted:

| Arm | Rule text | Needle | Upside-down | Overhang photo | Accepted x2 |
|---|---|---|---|---|---|
| 1 | live 1.2.0 | pass | pass | pass | pass, pass |
| 2 | 1.2.0 plus "every object is shown as it really works … a real object in a state, position or use it cannot have in the scene shown, fails" | fail | pass | fail | pass, pass |
| 3 | as arm 2 with "state, orientation, fit or use" | fail | fail | fail | pass, pass |
| 4 | as arm 3 plus crop of "each object a person holds or uses" | fail | fail | fail | pass, pass |

Notes on E2:
- Arm 1 reproduces #1009. Its `shows` line reads "capped, needleless graduated syringe at the corner of her lips" and the verdict is pass. The judge saw the defect and had no clause to fail it under.
- Every arm, including arm 1, cropped the clip or syringe unprompted. Arm 4's required object crop changed no verdict against arm 3.
- The overhang photo failed in arms 2 to 4 for a different defect than the operator named: the board edge covers the writing hand, so the pen is not on the paper. No arm named paper past the board edge.
- Both upside-down fails were flagged as the judge's least certain call ("physically possible, fails only on as it really works").
- Limits: one run per arm, five photos, fresh subagents on this session's model, not the real reviewer under a full site load. The wording was changed once after arm 2 missed.

E3 · `better-than-training`, origin repo, 2026-12-03. The Seattle network holds no `00-network/photo-generation.json` on main and none in that path's history. The three photos are portrait WebP (936x1170, 972x1296) and show full faces. `photo-generate.ts` emits 1536x1024 JPEG at `generated.jpg` with "No visible face" in `CONSTRAINTS` (inspected 2026-12-03). These three photos did not come out of `photo-generate.ts` as it stands. `photos.json` records no origin.

E4 · `better-than-training`, origin `site-3/08-review/site-review.json` on main: the first-visit verdict under 1.2.0 says "face and both hands normal at crop scale" with result pass. The 1.2.0 crop was done and did not help.

E5 · `better-than-training`, closed leaves, read 2026-12-03. #869 brief criterion 4 and #917 brief criterion 4 both state "the catch rate on real malformed photos stays unproven". Both proved only that the text exists and the version expires carried verdicts. #917 followed #869 for that reason.

No outside search was run. The questions are about this repo's rule and these photos, and E1 to E5 outrank practitioner material here.

## Q1 · How the rule names wrong use

Pick: extend the existing possibility clause in place, stated over the whole set, with no example taken from the three photos. Arm 3 wording:

"Visible anatomy (hands, feet, digits, limbs, faces) and visible objects (stairs, furniture, equipment) are physically possible, and every object is shown as it really works: a malformed, missing, extra or merged body part, an object that could not exist, or a real object in a state, orientation, fit or use it cannot have in the scene shown, fails, while a real, physically possible condition … is not a defect."

Reason: it is the only text that failed all three rejected photos and passed both accepted ones (E2). "In the scene shown" keeps a capped syringe on a tray legal. Cost: about 25 more words in three homes, a 1.3.0 bump that re-judges every photo once (signpost 5a), and some new false fails on staged or paused poses.

Rejected:
- Naming the three cases (capped needle, overhang, clip direction). This is loop L2: the neighbouring case returns.
- A separate new sentence or a second rule. The clause already owns "possible"; a second home for the same idea is stacking.
- "state, position or use" (arm 2). It missed the upside-down clipboard (E2).
- Leaving the rule and relying on the operator. That is the reported cost.

Pitfalls:
- Overfit to five photos after one wording change. Removed by Q4's read on photos the wording was not tuned on.
- "As it really works" asks for domain knowledge the judge may lack (clinical tools). Not removable by text. State it as unproven.
- False fails raise regeneration rounds. Watch on the first real network run; no counter is built for it.

## Q2 · What the judge views up close

Pick: no change. Keep the 1.2.0 sentence (each visible hand, foot and face). Reason: the crop was not the missing part. All three defects are visible in the whole image, the 1.2.0 judge had cropped and still passed (E4), arm 1 described the capped syringe and passed it, and arm 4's object crop changed nothing against arm 3 (E2). Cost: a defect too small to see whole (a tiny cap at 1600px) can still pass.

Rejected:
- D6 (B) crop of each tool where it meets a body or surface, my own map option. I withdraw it on E2: no verdict moved, and judges crop the object anyway once the clause makes them look.
- Crop of "each object a person holds or uses" (arm 4). Same result, more crops per photo on every review.

Pitfalls:
- E2 is one run. If the Q4 read shows a miss that a crop would have caught, the crop phrase returns as a new decision with that photo as its evidence.

## Q3 · Producer side

Pick: change nothing in `photo-generate.ts`. Reasons: these three photos did not come from it (E3), so a prompt clause there would not have changed this incident. A clause such as "tools in working state" is one more entry in a growing prompt list, which signpost 1a rules out, and an image model does not reliably obey it. The earliest place this defect can be caught is the placement judge in `photo-gate.md`, which runs before any build, and it reads the same rule. Cost: wrong-use photos keep being produced and each costs one replacement, caught at the photo gate, not at the human gate.

Rejected:
- D6 (C) nudge away from hand-and-tool close-ups. It removes the photos that best show a treatment and does not touch the route these photos took.
- Narrowing subjects in the generation plan to equipment-only still lifes. It would cut the defect class, but it is a product decision about what photos sites show, outside #1009.

Pitfalls:
- Signpost 1a reads as "fix the producer". Here the producer is an image model with no deterministic fix, and the judge is an existing layer, not a new veto. Say this in the leaf so the pick is not read as breaking 1a.

## Q4 · What proves the leaf

Pick: three mechanical criteria plus one recorded read.
1. Three rule homes agree at 1.3.0. Proof: `check-photo-relevance-rule.ts` and its test.
2. A 1.2.0 verdict on unchanged bytes is not carried. Proof: `photo-carry.test.ts`, red before the bump, green after.
3. Committed rendered-review recordings that pin the rule version are re-recorded from one real run each, as #869 and #917 did.
4. Model choice, read not tested: the reviewing seat judges the three rejected photos (E1 paths and hashes) under the 1.3.0 text in its own session, blind to the defect names, and records each verdict and reason in the implementation report. No expected value is committed, no test asserts fail, no runner is built. The seat is already running, so this buys no separate paid call. The report states what stays unproven: catch rate on other photos, and the false-fail rate.

Reason: criterion 4 is what #869 and #917 lacked (E5), and it is why the same class came back twice. It satisfies my carried rebuttal R7 without turning a model's choice into a test. Cost: three image fetches from a private repo and about a minute of the reviewing seat. E2 already serves as the charting-time evidence for the D6 pick.

Rejected:
- A committed fixture of the three photos with an expected `fail`. Standing design: a choice takes no case holding an expected value, and client photos with faces do not belong in the framework repo.
- Synthetic photos. They cannot show whether a judge fails the real defects.
- Text-exists proof only. That is #869 again.

Pitfalls:
- The reviewing seat knows #1009 and is primed. Removed by giving the photos to a fresh subagent with only the rule text and page titles, as in E2.
- Origin repo history can be rewritten. The hashes in E1 identify the bytes. If they are gone, the read is reported as not done, never replaced by a synthetic case.
- A pass on the read does not block merge by script. The reviewing seat decides and writes why.

## Questions the fork does not ask

- X1 · Where did these photos come from? No generation record exists, they show full faces, and the gate's face rule applies only to files named in `photo-generation.json` (E3). If an unrecorded generation route exists, generated faces reach sites unchecked. This is a separate report, not part of this leaf.
- X2 · The operator rejected the first site-3 photo for paper past the board. No judge arm named that defect, though all three candidate arms failed the photo for another one. Is "fails for any true reason" the outcome, or must the judge see what the operator saw? I assume the first.
- X3 · Both upside-down fails were the judges' least certain call. Does the operator accept that this case may pass on some runs, or does it need a stronger rule than "as it really works"?
