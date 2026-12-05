# Blind fork notes, slot C: wrong-use-rule (#1009)

## Q1 · Naming impossible object use, state or orientation in the rule

**Pick**: Extend the existing plausibility sentence in `PHOTO_RELEVANCE_RULE_TEXT` in place and bump `PHOTO_RELEVANCE_RULE_VERSION` from `1.2.0` to `1.3.0`, syncing both verbatim copies (`photo-gate.md`, `rendered-satellite-review.md` plus its example JSON) in the same diff. State the rule over the whole class — object state, orientation, fit and use relative to the action shown — rather than listing the three reported props:

> Visible anatomy (hands, feet, digits, limbs, faces) and visible objects (stairs, furniture, equipment, tools) are physically possible and shown in a plausible state, orientation, fit and use: a malformed, missing, extra or merged body part, an object that could not exist, or a real object whose state, orientation, fit or use contradicts the action shown (such as a capped instrument applied to skin, a tool held backwards, or mismatched parts) fails, while a real, physically possible condition within the site's subject, such as a bunion, wound, deformity or amputation, is not a defect.

- **Reason**: Cuts Loop L2 over the whole class (state: capped needle at skin; orientation: upside-down clipboard or backwards tool; fit: paper overhanging clipboard edge or mismatched parts; use: any neighbouring contradiction such as a capped pen writing or an unplugged active device). Tying failure to *"contradicts the action shown"* keeps valid at-rest/prep photos (e.g., a capped syringe lying cleanly on a sterile tray) passing. Preserves one rule definition and one sentence across both lanes (signpost 3a, operator simplicity).
- **Cost**: ~30 words added to the existing sentence; version bump `1.2.0` -> `1.3.0` re-judges every placed photo once on its next review round via `photoInputKey` (accepted under signpost 5a); updates `satellite-review-records.ts`, `photo-gate.md`, `rendered-satellite-review.md`, `photo-relevance-rule.test.ts`, `photo-carry.test.ts`, `photo-carry`'s `prior-review.json`, and the 4 rubric-pinned rendered-review recordings (already required by any rule edit).

**Rejected**:
- *Prop-specific deny-list (naming capped needles, clipboards, overhanging paper as rules)*: reproduces Loop L2 by fixing only the three observed cases while neighbouring tool-use errors return at the human gate, and grows a prompt clause list against signpost 1a.
- *Broad subjective wording ("looks natural / realistic / AI-free")*: too vague to direct vision judges to inspect object state/orientation (same failure mode as pre-#869 relevance wording on anatomy) and risks false-failing valid clinical or staged stock scenes.
- *Unconditional state ban (e.g., "a capped tool fails")*: false-fails legitimate pre-treatment setup/tray photos where a capped syringe or closed bottle is at rest.
- *Separate verdict field (`object_use_ok`) or second rule paragraph*: stacks schema/code or prose with no mechanical consumer (against signpost 3a and operator instruction) and increases rubric bloat.

**Evidence**:
- `operator`, `INTAKE.md` (`Tamdoma/tamdoma-framework#1009`, 2026-12-03): three rejected photos (capped needle at lip, paper overhanging clipboard edge, clipboard clip toward writer) each show a real object in an impossible use/state/orientation.
- `better-than-training`, `.claude/skills/_shared/libraries/satellite-review-records.ts:39-40` (inspected 2026-12-03): rule `1.2.0` fails only *"an object that could not exist"*, leaving real objects in impossible states, orientations or fits unnamed.
- `better-than-training`, `MDConsultingNY/maintenance-bar` `site-3` and `site-6` `08-review/site-review.json` at commits `835c7f8a` (2026-12-01) and `5d5e5101` (2026-12-02): under rule `1.2.0`, reviewers wrote `"face and hand normal"` / `"face and both hands normal"` and passed all three defective photos.
- `better-than-training`, `issues/closed/photo-rule-judges-anatomy/photo-rule-judges-anatomy/design.md` (2026-11-24): keeping the clinical real-condition exception inside the single rule sentence prevented false fails on medical pages without adding schema.
- `better-than-training`, `.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts:513-519` (inspected 2026-12-03): the `1.2.0` re-record missed a broken-photo finding on entry 2 that `1.1.0` caught, showing that rubric bloat can dilute judge attention on existing clauses.

**Pitfalls**:
- *False-failing valid at-rest/prep equipment (capped syringe on a tray)* -> removed by requiring contradiction with *"the action shown"*, not object state alone.
- *False-failing real clinical subjects (wounds, deformities, braces)* -> removed by keeping the existing real-condition exception untouched in the same sentence.
- *Rubric bloat diluting attention on other clauses* -> removed by editing the existing sentence in place (~30 words) instead of appending a new paragraph or prop list.
- *Doc or example JSON drift* -> removed by editing all three homes in one diff and running `check-photo-relevance-rule.ts --check-subroutines`.

**Unasked question**:
- Does anything downstream parse `shows` text for specific keywords, or should `shows` remain unconstrained one-line prose (as required by `standing-design.md` line 11)?

---

## Q2 · What the judge must view up close before a photo passes

**Pick**: Extend the existing crop sentence in `PHOTO_RELEVANCE_RULE_TEXT` (and the matching sharp-crop mechanics pointer in `photo-gate.md:57` and `rendered-satellite-review.md:99`) to require a native-pixel crop of each visible hand, foot, face, **and each tool or object in use (whole object and where it meets a body or surface)**, with the mechanics note stating that one crop may cover a hand together with the tool/object it holds:

> Before a pass, view each visible hand, foot, face, and each tool or object in use (whole object and where it meets a body or surface) in a crop of the image at its own pixels or larger.

- **Reason**: Closes two structural blind spots in `1.2.0` at zero code cost: (1) tight hand/face crops can slice off the far edge of a held object (the bottom clip of a clipboard or paper overhanging its far edge), and (2) tools contacting non-face/hand areas (arm, leg, neck, back) or face-free photos from `photo-generate.ts` (`"No visible face"`) have no face crop at all. Including *whole object and contact point* preserves surrounding orientation/fit context while giving native-pixel density on tiny states like a needle cap. It also directs visual attention onto active tools during the crop pass rather than anatomy alone.
- **Cost**: ~15 words in the existing crop sentence + one-phrase update to the existing sharp pointer in both subroutines; 0 lines of TypeScript/schema; 0 extra crops on room/setting photos, 0 extra crops when a held tool fits inside the hand crop, and at most 1 extra sharp crop + Read call when an active tool/object extends beyond a hand or contacts another body part/surface.

**Rejected**:
- *Rule-only, keep crops to hand, foot and face only (Map D6 option A)*: leaves tools applied to non-face body parts and face-free `photo-generate.ts` photos uncropped, and allows tight hand crops to cut off clipboard clips/edges or syringe tips. On the three #1009 photos, `1.2.0` judges wrote `"face and hand normal"` / `"face and both hands normal"`, treating the crop pass as anatomy-only; adding active tools/objects to the same crop sentence costs zero code and closes the structural gap.
- *Crop only the contact point ("where a tool meets a body or surface", narrower Map D6 option B)*: catches a needle cap at the lip, but zooming tightly on a pen tip on paper can crop out an upside-down clipboard clip at the bottom edge or overhanging paper at the far edge (over-cropping context).
- *Crop every visible object or emit fixed prep tiles (rejected `#917` option 1b)*: adds prep code/schema or floods reviews with crops of passive furniture/decor, inflating token/turn cost and diluting attention.
- *Run a paid live trial on the 3 client photos to pick between rule-only and expanded crop (B R7)*: violates `standing-design.md` line 11 (*"a choice never buys a paid call by itself"*) and is statistically underpowered at n=3 (cannot prove recall on face-free or non-face tool photos).

**Evidence**:
- `better-than-training`, `MDConsultingNY/maintenance-bar` `site-6` (`5e1b3fba`, `936x1170` WebP) and `site-3` (`5e1b3fba` & `14586c8b`, `972x1296` WebP) with `site-review.json` (`835c7f8a`, `5d5e5101`, 2026-12-01/02): under rule `1.2.0`, all three passed with `shows` checking only face and hands (`"face and hand normal"`, `"face and both hands normal"`).
- `better-than-training`, `.claude/skills/dev-render-satellite/scripts/photo-generate.ts:65` (inspected 2026-12-03): generated photos forbid visible faces (`"No visible face: people shown from behind, from the shoulders down, or as hands only"`), so face crops never cover tools in generated photos.
- `better-than-training`, Anthropic Claude vision documentation (claude.com, searched 2026-12-03): images are tokenized in 28x28 patches and downscaled when large; targeted pre-cropping preserves pixel density for fine details, while over-cropping away surrounding context degrades interpretation.
- `better-than-training`, V* / Guided Visual Search (Wu & Xie, arXiv) and CropVLM (searched 2026-12-03): localized crop-and-zoom reduces small-object attribute and state errors in VLMs without scaling full-image resolution.
- `better-than-training`, `issues/closed/satellite-repair-loop/photo-anatomy-crop/photo-anatomy-crop/design.md` (2026-11-28): both `photo-gate.md` and `rendered-satellite-review.md` already carry the `sharp` crop command and `.temp/photo-crops/` cleanup with no new code or permissions needed.

**Pitfalls**:
- *Over-cropping loses orientation/fit context (e.g., pen tip only, missing clipboard clip/edges)* -> removed by naming *"whole object and where it meets a body or surface"*.
- *Double-cropping a hand and the tool held in it* -> removed by noting in both subroutines' mechanics line that one crop may cover a hand together with the tool/object it holds.
- *Judges cropping passive background furniture/decor* -> removed by scoping strictly to *"each tool or object in use"*.
- *Temp crops left behind on disk* -> removed by keeping the existing delete-after-verdict instruction under `.temp/photo-crops/`.

**Unasked question**:
- Both subroutines' sharp example writes a single filename per photo (`<file>.png` or `entry-<index>.png`); when a photo requires multiple crops (e.g., face plus clipboard), should the mechanics sentence clarify overwriting sequentially or numbering and deleting all crop files so no second temp file leaks?

---

## Q3 · Producer-side changes (such as `photo-generate.ts` prompt constraints)

**Pick**: **No change to `photo-generate.ts` or any generation prompt constraints.** The sole producer-side change is the shared `1.3.0` relevance rule already read by `photo-gate.md`, which is the earliest framework-owned producer of placed photos (`photos.json`).

- **Reason**:
  1. None of the three rejected #1009 photos came from `photo-generate.ts`. In `MDConsultingNY/maintenance-bar`, `maintenancebar-seattle-wa-2026-12` has no `00-network/photo-generation-plan.json` or `00-network/photo-generation.json` (HEAD or git history); the rejected files are portrait WebPs (`936x1170` and `972x1296`) named `<slug>.webp` showing visible faces, whereas `photo-generate.ts` outputs only `1536x1024` (3:2 landscape) JPEGs named `generated.jpg`, prompts `"No visible face"`, and `photo-gate.md:59` excludes any `photo-generation.json` image with a recognizable face. Like `#869`, these were externally generated and dropped by the operator.
  2. Because external image generators sit outside the framework, `photo-gate.md` (which writes `photos.json`) is the earliest framework-owned producer that sees *every* candidate photo — generated or operator-dropped — and it already shares `PHOTO_RELEVANCE_RULE_TEXT` verbatim (signposts 1a, 3a).
  3. Editing `CONSTRAINTS` in `photo-generate.ts:64-65` violates signpost 1a ("no growing list of prompt clauses"), conflicts with `TREATMENT_SENTENCE` (`"Treatment or equipment visible."`) if it nudges away from hand-and-tool shots, and mutates `job.prompt`, invalidating saved-match resume eligibility (`photo-generate.ts:443`).
- **Cost**: Zero edits, zero test churn, and zero prompt/resume disruption in `photo-generate.ts`.

**Rejected**:
- *Prompt nudge in `photo-generate.ts:64-65` away from hand-and-tool close-ups (Map D6 option C)*: would not have touched the three #1009 photos; violates signpost 1a; fights `TREATMENT_SENTENCE` and the treatment-page relevance rule (risking generic-wellness fails); breaks `latest.prompt === job.prompt` resume matching.
- *Add a realism/plausible-use line to `CONSTRAINTS`*: image models cannot guarantee operational plausibility from generic prompt clauses (already rejected in `#869` `1c`); grows the prompt list against signpost 1a; misses operator-dropped photos.
- *Add a post-generation VLM filter/veto script*: forbidden by signpost 1a ("add no new model veto layer") and signpost 3a ("one implementation per job"); duplicates `photo-gate.md`.

**Evidence**:
- `better-than-training`, `MDConsultingNY/maintenance-bar` git tree and commits `5e1b3fba`, `14586c8b`, `303b018c` (inspected via `gh api`, 2026-12-03): no `photo-generation-plan.json` or `photo-generation.json` in `00-network/` or repo history; rejected files are `seattle-lip-filler-injectors-side-by-side.webp` (`936x1170`, `5e1b3fba`) and `seattle-med-spas-for-a-first-visit.webp` (`972x1296`, `5e1b3fba` and `14586c8b`), all showing visible faces in `site-review.json`.
- `better-than-training`, `.claude/skills/dev-render-satellite/scripts/photo-generate.ts:48-66, 393, 441-446` (inspected 2026-12-03): fixed `SIZE = "1536x1024"`, `OUTPUT_FORMAT = "jpeg"`, filename `generated.jpg`, `"No visible face"`, `"Treatment or equipment visible."`, and `latest.prompt === job.prompt` skip check.
- `better-than-training`, `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md:56-59` (inspected 2026-12-03): placement lane judges every candidate against `PHOTO_RELEVANCE_RULE_TEXT` before writing `photos.json`.
- `better-than-training`, `issues/closed/photo-rule-judges-anatomy/photo-rule-judges-anatomy/design.md` (2026-11-24): rejected `1c` (generation prompt clause) because prompts cannot guarantee and reported photos never used `photo-generate.ts`.
- `operator`, `forks/signposts.md` `## Taken` (2026-12-03): signposts 1a and 3a.

**Pitfalls**:
- *Misattributing #1009 to `photo-generate.ts` (Loop L1)* -> removed by origin-repo provenance check above; #1009 entered via operator-dropped `.webp` files at `photo-gate`.
- *Defective operator-dropped photos still wasting a build + review + human-gate round (~30 min)* -> removed because `photo-gate.md` reads the `1.3.0` rule and crop requirement before writing `photos.json`.

**Unasked question**:
- Since both `#869` and `#1009` came from externally generated `.webp` photos dropped by the operator rather than `photo-generate.ts`, should future intakes distinguish `photo-generate.ts` outputs (`generated.jpg` + `00-network/photo-generation.json`) from external operator-dropped images so charts do not spend a fork on `photo-generate.ts`?

---

## Q4 · What proves the leaf

**Pick**: Follow `standing-design.md` lines 10–11 & 16 and the `#869` / `#917` proof shape — **deterministic checks for every mechanical contract, serial re-recording of the 4 existing rubric-pinned rendered-review cases under the standing grant, reviewing-seat reading of the re-recorded verdicts, and an explicit statement that catch rate on real impossible-use photos stays unproven**:

1. **Rule agreement & drift refusal** (mechanical): `PHOTO_RELEVANCE_RULE_VERSION = "1.3.0"` and updated `PHOTO_RELEVANCE_RULE_TEXT` in `satellite-review-records.ts`, byte-equal in `photo-gate.md`, `rendered-satellite-review.md` and its example JSON. Proved by `check-photo-relevance-rule.ts --check-subroutines` and updated `photo-relevance-rule.test.ts` (asserting `1.3.0` plus the object-use and crop clauses, alongside its existing deliberate-break drift tests).
2. **Carry expiry & verify refusal** (mechanical, red-first): a `1.2.0` verdict on unchanged bytes is not carried under `1.3.0` and is listed in `judge`, and `verify-rendered-review.ts` refuses a `1.2.0` verdict. Proved by `photo-carry.test.ts` (`verdict()` default moved `1.2.0` -> `1.3.0` plus a `1.2.0` expiry test red before the bump and green after) and existing `photo-verdicts.test.ts` / `verify-rendered-review.test.ts`.
3. **Existing 4 rubric-pinned rendered-review recordings** (forced by `rubric_blob` pin + `lifecycle-rules.md` fresh-call trigger, not to assert a model choice): editing `rendered-satellite-review.md` changes `RENDERED_REVIEW_RUBRIC_REL`'s git blob id, failing `check-unit-outcome-proof.test.ts:459` on `distinct-15`, `nav-wrap`, `photo-carry` and `stub`. Move `photo-carry/case/sites/site-1/08-review/prior-review.json` `photos[0].rule_version` `1.2.0` -> `1.3.0` so entry 0 still exercises carry while entry 1 is judged fresh. Re-record all 4 serially via `run-unit-outcome-proof.ts --kind rendered-review --case <case dir>` under the standing grant (serial because `.temp/proof-34b/consumer` is a shared resource). Proved by `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` and `photo-carry.test.ts` replay tests green.
4. **Model-choice criterion**: placement and rendered-review judges decide object-use plausibility and active-tool cropping from image bytes and record `result`, `shows`, `failure` and `rule_version: "1.3.0"` in `photos[]` (and excluded-file reasons in the photo-gate report). The reviewing seat reads the re-recorded verdicts' `shows` and transcripts from the 4 re-records made anyway and records what it found. **Stated unproven**: catch rate on real impossible-use photos (including the 3 rejected `MDConsultingNY/maintenance-bar` images).

- **Reason**: Strictly follows `standing-design.md` lines 10–11 (*"The choice itself takes no test, case or deliberate break holding an expected value: the reviewing seat reads it on a run the leaf makes anyway or a recording it already has, a choice never buys a paid call by itself, and the leaf states what stays unproven"*). Directly addresses carried rebuttal B R7: the chart makes no unproven catch-rate claim (states it unproven per standing design) and selects Q2's crop wording on structural/primary evidence at zero code cost rather than buying a forbidden expected-value paid run. Requires zero new proof machinery and imports zero client assets.
- **Cost**: ~15 lines of test/fixture updates + 4 serial paid re-records of the existing committed rendered-review cases (unavoidable whenever `rendered-satellite-review.md` changes because of `rubric_blob`).

**Rejected**:
- *New committed case holding the 3 rejected photos from `MDConsultingNY/maintenance-bar` (or synthetic impossible-use photos) with `expected: result: fail` (B R7)*: forbidden by `standing-design.md` line 11 (no expected-value case for a model choice; no paid call for a choice alone), imports client files, mutates the fixed 4-case set in `check-unit-outcome-proof.test.ts:425`, and matches the `#917` `2b` case already rejected and `photo-carry.test.ts:513-519` expectations already removed as proxies.
- *One-off paid live judge run on the 3 client photos to gate Q2 or prove catch rate (B R7)*: forbidden as proof by `standing-design.md` lines 11 & 18 (*"a choice never buys a paid call by itself"*; *"Stand-ins run only in a separate diagnostic run that never counts as proof"*), and n=3 stochastic runs cannot prove general recall.
- *Skip re-recording the 4 rendered-review fixtures (hand-patch `rubric_blob`)*: forbidden by `standing-design.md` line 16 (*"re-recorded never hand-patched"*) and `lifecycle-rules.md` (`## Grant reuse and paid sessions`), and fails `check-unit-outcome-proof.test.ts:459` / `verify-rendered-review.ts:480`.
- *Script check on `shows` wording (e.g., asserting `shows` mentions "crop" or "orientation")*: forbidden by `standing-design.md` lines 11 & 19.

**Evidence**:
- `better-than-training`, `standing-design.md` lines 10–11, 16, 18–19 (inspected 2026-12-03): model-choice proof rules, no expected-value cases, no paid call for a choice alone, state what stays unproven, no hand-patching recordings.
- `better-than-training`, `lifecycle-rules.md` `## Grant reuse and paid sessions` (inspected 2026-12-03): fresh paid run trigger when a model-facing rubric change reaches the proven property.
- `better-than-training`, `.claude/workflow/scripts/check-unit-outcome-proof.test.ts:417-426, 459-464` and `.claude/workflow/scripts/lib/rendered-review-case.ts:46-47` (inspected 2026-12-03): `rubric_blob` binds all 4 cases (`distinct-15`, `nav-wrap`, `photo-carry`, `stub`) to `rendered-satellite-review.md` bytes; no `photo-gate.md` recordings exist.
- `better-than-training`, `.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts:176-201, 513-521` (inspected 2026-12-03): `1.1.0` -> `1.2.0` carry-expiry test pattern and documented removal of model-choice verdict expectations as false proxies.
- `better-than-training`, `issues/closed/photo-rule-judges-anatomy/photo-rule-judges-anatomy/brief.md` (2026-11-28) and `issues/closed/satellite-repair-loop/photo-anatomy-crop/photo-anatomy-crop/brief.md` & `design.md` (2026-11-28): both prior photo-rule leaves used this exact 4-part proof shape.

**Pitfalls**:
- *Forgetting to bump `photo-carry/case/sites/site-1/08-review/prior-review.json` `rule_version` `1.2.0` -> `1.3.0` before re-recording* -> removed by putting that file in the leaf plan so entry 0 still carries during the `photo-carry` re-record.
- *Running the 4 re-records in parallel and racing `.temp/proof-34b/consumer`* -> removed by naming `.temp/proof-34b/consumer` as the shared resource in the brief so runs execute serially (`standing-design.md` line 18).
- *Leaving `photo-carry.test.ts` testing only `1.1.0` expiry instead of `1.2.0`* -> removed by adding/updating a `1.2.0` prior-verdict expiry test that is red before the bump and green after.
- *Overclaiming a proven catch rate on the 3 client photos* -> removed by stating catch rate unproven in the done-criteria and implementation report.

**Unasked question**:
- During re-recording of `nav-wrap`, `check-unit-outcome-proof.test.ts:432-454` still holds an expected-value assertion on the recorded review's `1024 header` P1 fail and `design` finding wording; if a re-record drifts stochastically on an unrelated judgment (as `photo-carry` entry 2 did between `1.1.0` and `1.2.0`), should the leaf treat that as a rerun or leave it strictly untouched unless it fails?
