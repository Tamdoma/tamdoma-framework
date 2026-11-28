# Map B: satellite-fit-checks

Seat B, 2026-11-24. Framework read at the working tree on `main` (`5351fc6f3f`). Consumer evidence read from the GitHub branch `pbn/rahway-2026-11` at `e331c53c`, because the local consumer checkout holds no Rahway network. Nothing was copied.

## Summary

- The four reports do not share one mechanism. They share one cause pattern in two cases (#866, #870: a variety rule with no fit limit) and are separate defects in the other two (#867 a renderer rule, #869 a missing rule clause).
- Each one has a producer fix. Under 4a, no report needs a new check. One fork (H2, hover measurement) is a real re-decision of an earlier rejection.
- One issue, four leaves. The only real ordering dependency: #866 and #867 both need a new frozen renderer version.

## Split and order

| Code | Report | Owner files | Model-facing text changes |
|---|---|---|---|
| L1 | #866 | `satellite-vocabulary.ts`, `site-draws.ts`, renderer bundle | none required |
| L2 | #867 | `dev-render-satellite/templates/styles.ts`, renderer bundle | none |
| L3 | #869 | `satellite-review-records.ts`, `photo-gate.md`, `rendered-satellite-review.md` | photo rule text |
| L4 | #870 | `design-satellite-homepage/subroutines/units/network-plan.md` (and `site-design.md` under M2) | plan rules 3 and 4 |

- D1 (real dependency): L1 and L2 both ship a new frozen renderer version. `render-sites.ts` holds one `RENDERER_VERSION` ("1.18.1"), and `renderers/1.18.1/render.js` carries the profile catalog (`split_callback` is in the bundle). Two leaves that each freeze a version collide. Either one leaf blocks the other, or one leaf carries both renderer changes. I recommend L2 blocked-by L1, since L1's renderer change is data only.
- D2 (no dependency under my picks): L3 is the only leaf that edits rendered-review inputs. If H2 picks the hover measure or M2 picks a review criterion, those leaves also change what the review worker reads, and the rendered-review recordings (`.claude/hooks/tests/fixtures/unit-outcome/rendered-review/`, cases `photo-carry`, `nav-wrap`, `distinct-15`) get re-recorded more than once. Then order them behind L3 or merge them.
- D3 (merge overlap, not dependency): open leaf `issues/open/walk-stop-truth/step-halts/halt-record` names `verify-rendered-review.ts` and the photo gate. `issues/open/satellite-batch-state` leaves touch the content lane. L3 and L1 may conflict with them at merge.
- L3 and L4 are independent of everything else.

## #866 contact form vs copy (L1)

Findings:

- C1. `CONTACT_FIELD_PROFILES` (`satellite-vocabulary.ts`) has 16 profiles. Five have no `message` field: `callback`, `commercial`, `split_basic`, `split_callback`, `email_only`. Two have an optional one: `service`, `phone_first`.
- C2. `drawContactPair` (`site-draws.ts`) reads two sets and a seed. Nothing about the page reaches it. Each site gets a distinct profile (no reuse), and `previewSiteDraws` halts `CONTACT_PAIRS_EXHAUSTED` when sites exceed `CONTACT_FIELD_PROFILES.length`.
- C3. The writer never sees the fields. `page-brief.ts` copies `contact_pair` (id and layout) into the brief. `page-kind-contact.md` asks for "a short invitation" and never names the profile. The designer does get the resolved list: `design-prep.ts` builds `contact_profile.fields`.
- C4. `checkContactForm` (`site-design.ts`) compares the template with the profile only. A no-message form with question copy always passes.
- C5. Consumer: all 10 contact pages invite a typed question. The three briefs read (sites 1, 6, 9) carry contact intents such as "A short invitation to send a question". The committed fixture shows the same miss: fixture site-4 draws `callback` and its `contact.md` has the heading "What to put in the form".
- C6. Operator answer 2026-10-03 in `issues/chart/verify-gate/forks/satellite-size.md`: package sizes stay 5, 10, 15, allocation without reuse stays, "Foreclosed: 1b drop 10 and 15, 1c reuse pairs". `satellite-sameness/forks/sameness-rules.md` (#469) kept the 16-site ceiling.

Where the miss is made: the draw. Where it can be prevented: the draw (4a, 5a). A satellite contact page exists to take a question (C5), so a form with no place to type one never fits.

Forks:

- F1 (evidence settles). The draw offers only profiles that have a `message` field. 5a decides it and C5 shows no site where a no-message form fit.
- F2 (evidence settles). Replace the five no-message profiles with five message-bearing profiles that have new unique field sets. C6 fixes the largest package at 15 with no reuse, and only 11 profiles carry `message`, so removal alone makes every 15-site network halt. Free field sets exist, for example name+phone+message or first+last+message.
- F3 (evidence settles). The five old profiles stay resolvable. `previewSiteDraws` replays a recorded pair (`recordedContactPair ?? drawContactPair`), and `checkContactForm` and `design-prep.ts` resolve by id from the live catalog. Deleting the definitions makes every deployed site that recorded one halt with "no resolvable contact field profile". 2a forbids migration code, so the draw pool must be narrower than the catalog. Derive the pool from the fields (has `message`) so no second list exists.
- F4 (scope choice, evidence settles the reported miss). Should the writer also get the resolved field list?
  - O1: no. F1 removes the reported miss. No report shows copy naming another missing field.
  - O2: yes. `page-brief.ts` resolves fields through the same resolver as `design-prep.ts`, and `page-kind-contact.md` binds the invitation to them. It closes the wider class (copy asks for a phone number the form lacks). It changes a writer input, so content recordings are re-recorded.
  - My pick: O1. Reopen on a report that names such a field.
- F5 (evidence settles). No check. Whether copy invites a question is a model's choice (standing design). Earlier charts rejected a judge or scanner for contact copy: `form-copy-stance/forks/form-silence.md` 2c ("new cost; misses paraphrase") and `satellite-content-output/forks/reader-output.md` (#474, "No new deterministic check"). Those reasons still hold, and after F1 the draw cannot produce the miss.

Pitfalls:

- P1. The size guard must count drawable profiles, not `CONTACT_FIELD_PROFILES.length`. Otherwise a network passes the guard and the draw indexes an empty pool.
- P2. A new pool changes every hash pick. `plumbing-plan-baseline.json`, the fixture network's contact briefs and pages, and `site-draws-preview.test.ts` (asserts 16 profiles, unique sets, full-size distinct draw) all move. Deployed networks do not move, because recorded pairs replay.
- P3. New profile ids need a new renderer version (D1). Old bundles do not know them. A site pinned to an old renderer never draws them, since its pair is recorded.
- P4. `generate-sitemap.ts` falls back to `contactPairs()[0]` when no pair is passed. If `contactPairs()` becomes the drawable list, check that the first entry is still `minimal`.
- P5. Later, a catalog edit can add a no-message profile again. Deriving the pool from fields (F3) makes that harmless.

Earlier rejections found for #866: none rejects a pool limit. #469 and the 2026-10-03 answer pushed variety, and both survive F1 to F3.

## #867 hover text on a dark header (L2)

Findings:

- H-1. `packageStylesheetLines` (`styles.ts`) emits `.text-role-link:hover { color: var(--brand-<primary>-accent-hover); }` for every site, then appends package CSS last. Its doc comment says package rules "win by source order". The hover rule has two classes of weight, so source order never decides. The photo wrapper rules in the same function use `:where()` for this reason. The link rule does not.
- H-2. `navLinkHtml` (`site-package-render.ts`) puts `text-role-link` on every nav link. The package cannot remove it.
- H-3. Consumer site-6 `site.css`: `--navy: var(--brand-light-accent-hover)` is the header background, and `.site-nav > ul > li > a` sets `color: var(--on-navy)`. On hover the renderer rule wins and sets the text to the same variable as the band. Contrast is 1.0.
- H-4. Second defect in the same rule. `tokensToStylesheet` sets `primary` to `schemes[0]`. With `theme_mode: both` the hover and focus rules read the light variable in dark mode too. Rest colour switches per scheme through `--fg-link`. Hover does not. The pair table proves each scheme's `accentHover` only against its own surfaces.
- H-5. No check sees a state. `SATELLITE_COLOUR_PAIRS` (`contrast-core.ts`) hover rows compare tokens with the three token surfaces. A band coloured by free package CSS is outside them. `EXPR_CONTRAST` (`page-measure.mjs`) reads rest colour for the first 60 leaf text elements. `rendered-satellite-review.md` has no hover or focus line. `site-design.ts` reads no `color` declarations.
- H-6. Earlier rejection: `satellite-check-latitude/forks/declared-contrast.md` Q3, A's autopilot pick, C dissenting. Reason: "a declared hover/focus check halts before any page renders that state on that surface". Rejected: "narrow token check (adds a rule), state capture (new machinery)". Older operator answer in `satellite-network-simplify/forks/leaf-shape.md` Q34: hover and focus colour are "safe by construction" through checked token variables. H-3 and H-4 show that is not true today.

Where the miss is made: the renderer rule. Where it can be prevented: the same rule.

Forks:

- H1 (evidence settles that the renderer rule is fixed; shape is a choice).
  - O1: `:where(.text-role-link):hover`. Any package rule that colours the link at rest then also holds on hover. H-4 stays.
  - O2: delete the hover colour rule. Hover colour equals rest colour, which the rendered check already measures. Removes H-3 and H-4 with one line. Costs the default hover colour change on body links. The underline stays.
  - O3: a per-carrier `--fg-link-hover` alias at `:where` weight. Fixes both, adds variables per surface and scheme.
  - My pick: O2. It removes the class and leaves nothing to keep in step. The same dark-mode defect sits in the focus ring rule (`--focus-<primary>-ring`) and needs the scheme-correct variable.
- H2 (open, the 3a re-decision). After H1 the renderer cannot make the miss. What stays unmeasured is a hover or focus colour the package writes itself. The repaired site-6 package now has such rules.
  - O1: no check. Record package-written state colours as unproven. The Q3 reason against a declared check still holds. No report names a package-written state colour.
  - O2: add a hover and focus pass to `EXPR_CONTRAST` so the entries land in the existing `contrast_pairs` and the existing review line reads them. This is a rendered measure, so the Q3 false-halt reason does not apply to it. Costs: capture time on every page and width, re-recorded review cases (D2), and the 60-element cap decides what is seen.
  - O3: a static rule that forbids state colours in package CSS. This constrains the designer, the class the operator rejected in #389.
  - My pick: O1. 4a adds a check only where the producer cannot prevent the miss, and the one reported miss is prevented. Reopen on a report that names a package-written state colour. C's standing dissent from Q3 applies here.

Pitfalls:

- P6. Under O2 the `hover` `link` rows of `SATELLITE_COLOUR_PAIRS` guard a pair no renderer rule emits. They then limit palettes for nothing, the #388 class. The leaf removes them or says why they stay. `generate-satellite-tokens.ts` targets the same rows.
- P7. Frozen bundles keep the defect. Deployed sites get the fix only through the renderer upgrade path (`renderer-upgrade.json`). Old versions are not edited.
- P8. No test pins the hover rule today. The proof is one stylesheet case: a package rule colouring a nav link holds under `:hover`, in both schemes.

## #869 implausible photos (L3)

Findings:

- A-1. `PHOTO_RELEVANCE_RULE_TEXT` 1.0.0 (`satellite-review-records.ts`) judges topic, setting and claims. No clause covers anatomy or objects. `photo-gate.md` and `rendered-satellite-review.md` state it verbatim, and `check-photo-relevance-rule.ts` refuses a drifted copy.
- A-2. Every photo failure text on the consumer branch is about topic or setting. None mentions anatomy. The report says the checker rejected candidates once the handoff asked for anatomy. That handoff is not on the branch.
- A-3. The carry key (`photoKeyInputs`) covers the asset hash, page source hash, placement, target, rule text hash and rule version. A rule edit re-judges every photo. `verify-rendered-review.ts` refuses a verdict with an old `rule_version` or a wrong `input_key`. Fail verdicts carry too.
- A-4. Source is unknown to the gate. `photo-request.md` asks the operator to drop files. Only the framework's own lane writes `00-network/photo-generation.json`. The Rahway branch has no provenance record, and the face rule in `photo-gate.md` applies only to files named there.
- A-5. The placement lane judges each candidate by the same rule and leaves failures out. It keeps no record for kept photos (`photos.schema.json` allows no extra key).
- A-6. Earlier decisions. `photo-sourcing-lane/forks/relevance-point.md` 2a set topic match as the rule and said "Catch rate is unproven". It rejected a placement-time record ("placer grades itself"). `photo-verdict/forks/reuse-key.md` added carry for #616 (about 31 photos regenerated after verdict flips). `independent-fixes/forks/homepage-photo-subjects.md` took "Rule 1.0.0 stays" and rejected a bump in that leaf. Reason in its CHART: "a bump re-judges every placed photo and re-records site units". Three wording defects were recorded and left: "spa" in a rule used across niches, the home clause read two ways in 7 of 10 flips, and "setting" refusing an equipment close-up.

Where the miss is made: outside the framework, by an image model. The framework cannot prevent it at the source (A-4). The nearest producer is the placement lane, which decides what enters `photos.json`. The rendered review is the second read. Both read one rule text.

Forks:

- G1 (evidence settles). Add a plausibility clause to the one rule text and bump the version. It applies to every photo whatever its source (A-4). Placement leaves a failing candidate out, and the review fails it through the existing `failure` field and `PHOTO_REPAIR_REQUIRED` route. No new record, phase or script check. Plausibility is a model's choice.
- G2 (evidence settles). No change to carry. 6a already holds in code (A-3). Removing carry reopens #616.
- G3 (evidence settles). No per-photo record at the gate. The 1b rejection reason in A-6 still holds, and the review verdict is the record.
- G4 (open). What else rides the bump? The earlier reason for leaving the three wording defects was the cost of a bump. L3 pays that cost.
  - O1: plausibility clause only.
  - O2: also replace "spa" and settle the home clause. Consumer failure text quotes "a credible spa or business setting" against a podiatry site.
  - My pick: O2 for "spa" and the home clause, one bump and one re-record. Leave "setting" until a report shows it failing.
- G5 (open, operator cost). After the bump, the next cycle of every live network re-judges all its photos and can halt on photos the operator approved. That is existing key behaviour, not migration code. The door should state this cost in the leaf. The other choice is to keep carried passes for deployed sites, which breaks 6a.

Pitfalls:

- P9. Medical niches show real abnormal anatomy. Bunions, wounds and deformities are on topic for podiatry. The clause must fail what cannot exist (wrong digit count, a limb merging with an object, stairs that lead nowhere), not what looks unusual. A wrong fail carries as well and forces replacing a real photo.
- P10. Catch rate stays unproven until a real run. N1 was declined, so no client photo is a fixture, and a synthetic fixture cannot prove what the model sees. The leaf proves only the record and the routing, and says so.
- P11. A wrong pass under the new clause carries until the bytes, page or rule change. The human gate stays the only catch for it.
- P12. `rendered-satellite-review.md` has an example JSON block with `"rule_version": "1.0.0"` outside the paragraph the drift check covers. Recorded review cases also hold the rule text. Both need the bump.
- P13. `photo-generate.ts` prompt constraints say nothing on anatomy. Adding it there is weak prevention for a lane this network did not use. Out of scope unless the door wants it.

## #870 homepage motifs (L4)

Findings:

- M-1. `network-plan.md` rule 3 asks for "industry-derived design ideas: visual language, typography, mood, composition". Rule 4 requires a distinct direction per site "so the rendered pages diverge". The unit is one model pass for the whole network. Its spec carries `industry` only (`design-prep.ts`), though the config it reads has per-site `site_type`, `working_title`, `persona_angle` and `target_keywords`.
- M-2. `check-homepage-directions.ts` refuses exact duplicates, client tokens and bad enums. Nothing judges fit, and no script could.
- M-3. Consumer `homepage-directions.json`: the three rejected directions each pair the subject with a borrowed theme ("Botanical apothecary calm ... pressed-leaf motifs suggesting nail and skin remedies", "Coastal clinic freshness ... wave dividers", "Neighbourhood almanac ... street-map vignettes"). Directions that stayed draw from the subject (arch drawings, joint schematics, footprints) or from the site's job (scoreboard, directory cards).
- M-4. The designer follows the direction. `site-design.md` lists `direction` as steering input, and the vendored `frontend-design/SKILL.md` says "the brief's own words always win". The designer does read every page body.
- M-5. A redesign keeps the old direction. `design-prep.ts` passes `direction` and `kinds` from the unchanged file, and the plan unit reruns only when the file is missing or invalid. The consumer's site-8 reason had to say "This overrides the decorative motif in homepage-directions". Site-4's `tokens.yaml` still carries the leaf text.
- M-6. Distinctness already has its own axes: drawn fonts and accent hue (`cross-network-design`), nav treatment, `lockup`, `pinning`, `arrangements`.
- M-7. Earlier decisions pushed variety and none rejected a fit judge: `satellite-homepage-design/forks/variety-gate.md` D14 (operator: "These sites must not look the same"), `satellite-generated-design/forks/variety-scope.md`. Adjacent: `satellite-visual-design/forks/review-teeth.md` took "No standalone per-site plainness verdict", with B dissenting. `photo-sourcing-lane` excluded package artwork from the photo rule.

Where the miss is made: the plan unit, pushed by rules 3 and 4. Where it can be prevented: the same rules (4a, 5a).

Forks:

- M1 (signposts settle). Rewrite rules 3 and 4. Artwork and motifs named in a direction come from the site's subject or the site's job. Sites differ through the axes in M-6 plus composition and type treatment, not through a borrowed theme. Drop "mood" as a source of difference. The exact-duplicate refusal stays.
- M2 (open). Is there a second reader for fit?
  - O1: none. The human gate reads the residual.
  - O2: the designer. One sentence in `site-design.md`: artwork relates to the pages it reads, and where a direction names artwork from outside the subject, the subject wins. This also settles M-5. It edits a second model input in the same chain, so one re-record covers both.
  - O3: a per-direction reason field in the directions file. The rejected direction already carried its own reason ("suggesting nail and skin remedies"), so a recorded reason would have passed.
  - O4: a rendered-review line on package artwork, routed as a `design` finding. It runs after ten designs are built, and its repair receives the old direction (M-5), so the repair fights its own brief.
  - My pick: O2. It is a producer fix, not a check. Reject O3 and O4 for the reasons above.
- M3 (open, small). Give the plan unit the per-site subject. Today it must infer each site's subject from the raw config. Naming `working_title` and `target_keywords` in the unit text costs nothing extra once the file is edited. My pick: yes.

Pitfalls:

- P14. Fit-limited artwork converges. Ten sites of one subject may all draw a foot. `rendered-satellite-variety.md` sets `same_design` when "logos or favicons read alike", and `rendered-review-verify.md` turns each pair into a design request. That repair then pushes sites off the subject again, which is #870 returning through the judge. 5a is the operator's answer to this conflict. The variety unit should say that a shared subject alone is not a same design. This is unproven until a run. Editing it re-records variety cases (D2).
- P15. Whether a motif fits is a model's choice. No keyword list or score may stand in. The leaf's proof covers the gate still passing and the text being present, and states the choice as unproven until a real network run.
- P16. `network-plan.md` is a recorded stage input (`homepage-chain-spine.test.ts` runs the committed fixture directions through the real gate). The edit needs a paid re-record through `akrogon run-check`.
- P17. `check-design-instructions.ts` pins spread notes and constraint text in `network-plan.md`. Rules 3 and 4 are not pinned, so the edit breaks no pin. Do not add one.

## Questions a practitioner would ask

- Q1. Is a 15-site package still sold? If yes, F2 stands. If the largest is 10, removal alone works and L1 needs no renderer version. I read C6 as yes.
- Q2. Should live networks be re-judged under the new photo rule on their next cycle (G5)?
- Q3. Does the operator want a default hover colour change on links at all (H1 O2 vs O3)?
- Q4. Who writes the contact `section_intents` seen in the consumer briefs ("A short invitation to send a question")? I did not trace it. If a script template writes it, F1 is settled twice over. If a model writes it per site, C5 still holds on 10 of 10 pages.

## Not inspected

- The `blepsis` binary. That the audit's `extract_text_style_evidence` never hovers rests on its documented flags.
- The consumer's `.spec/` logs (gitignored): the site-6 `c6-r7` design log, the photo-gate run report with "Feet checked", the anatomy handoff, the hover probe script. The report's claims about them are unverified.
- Pre-fix built pages for sites 1 and 6, and the first `homepage-design-request.json` versions. The branch keeps one commit of each.
- `inject-context.ts`, so what else reaches the writer and designer sessions beyond the files named above.
- `write-review-copy` lane files beyond a grep for `contact`.
- Whether the rule text inside recorded review cases makes those tests fail on a bump (P12).

## Forks by status

| Fork | Report | Status | Pick |
|---|---|---|---|
| F1 pool has `message` only | #866 | evidence settles | yes |
| F2 replace the five profiles | #866 | evidence settles | yes |
| F3 old profiles stay resolvable | #866 | evidence settles | yes |
| F4 writer gets field list | #866 | scope choice | O1 no |
| F5 no copy check | #866 | evidence settles | none |
| H1 renderer hover rule | #867 | fix settled, shape open | O2 delete |
| H2 rendered hover measure | #867 | open (3a re-decision) | O1 none |
| G1 plausibility clause in the one rule | #869 | evidence settles | yes |
| G2 carry unchanged | #869 | evidence settles | yes |
| G3 no gate record | #869 | evidence settles | none |
| G4 other wording in the same bump | #869 | open | O2 |
| G5 live networks re-judged | #869 | open, operator cost | state it |
| M1 rewrite rules 3 and 4 | #870 | signposts settle | yes |
| M2 second reader for fit | #870 | open | O2 designer |
| M3 per-site subject in the unit | #870 | open, small | yes |
| D1 renderer version order | #866, #867 | evidence settles | L2 after L1 |
