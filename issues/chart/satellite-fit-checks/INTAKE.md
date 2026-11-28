# Intake: satellite-fit-checks

## Scope

Destination: framework (registered key `framework`). Proposed grouping at open 2026-11-24 (A): #866, #867, #869, #870, grouped by shared mechanism; the map may change the split. Goal: Satellite output fits its subject and stays usable: contact forms fit their copy, hover text stays readable, photos show plausible anatomy and objects, homepage motifs relate to the topic, or a check reports the miss.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#866
- GitHub: Tamdoma/tamdoma-framework#867
- GitHub: Tamdoma/tamdoma-framework#869
- GitHub: Tamdoma/tamdoma-framework#870
- Operator: door message 2026-11-24 "We'll chart them" (the seeds #864-#871 listed by A), then "Ok, I'm back, do it." and "and restart the two consultants in this tab. The panes are still there."

## Source: Tamdoma/tamdoma-framework#866

# Satellite contact field profiles without a message field are drawn for contact pages whose copy asks readers to send a question; every check passes

Source: Tamdoma/tamdoma-framework#866
URL: https://github.com/Tamdoma/tamdoma-framework/issues/866

Origin repo: MDConsultingNY/essex-union-podiatry

Unverified intake.

Network `essex-union-rahway-nj-2026-11` (blueprint `satellite-network-v2`, 10 sites, renderer 1.18.1, installed release cddfcc1).

## Observation

Three of 10 built contact forms had no message field while their copy invited a question: site-1 `split_callback` (first name, last name, phone), site-6 `split_basic` (first name, last name, email), site-9 `callback` (name, phone). Site-9's copy said to "Put down the injury, the advice you received and the part you would like tested." Content-verify, the build audit, two rendered reviews and deploy readiness passed. A rendered-review worker mentioned sites 1 and 6 only as an observation outside its criteria, and the operator asked for a fix at the human gate.

## Location

`.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` (`CONTACT_FIELD_PROFILES`), `.claude/skills/_shared/scripts/site-draws.ts` (`drawContactPair`), `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md`.

## Reproduction

1. Plan a network where a site draws `callback`, `split_basic`, `split_callback`, `commercial` or `email_only`.
2. Write its contact page.
3. The copy invites a question and the form has no place to type it.

Frequency: 3 of 10 sites on this network.

## Expected behavior

The contact copy and the form fields fit each other.

## Urgency

Moderate. Visible to any visitor and found late. Workaround: change `contact_pair.field_profile` in the sitemap and contact brief to an unused profile that has a message field, then rerun content, photo gate, design, build and review.

## Suspected cause

Supported hypothesis: 5 of the 16 profiles carry no `message` field, the draw is a hash with no relation to the copy, and the contact page instructions forbid statements about what the form does but never bind the invitation to the drawn fields. `site-design.ts` checks the template against the profile, so the mismatch is always internally valid.

Whose view: agent.

Files read (installed copies in the consumer; compared with `tamdomasource/main` 31ce50938 on 2026-11-23 where stated): `satellite-vocabulary.ts`, `site-draws.ts` lines 380-400, `page-kind-contact.md` (all same on main), the three built contact pages.

Not inspected or would disprove: whether the writer's brief kit shows the resolved field list to the writer; the brief carries only `contact_pair`.

Related reports: Tamdoma/tamdoma-framework#469 (closed, introduced varied field sets), Tamdoma/tamdoma-framework#440 (closed, copy denying the form). Searched Tamdoma/tamdoma-framework, all states, full title and body text of all 861 reports on 2026-11-23, plus the filing account's reports since 2026-11-21.

## Source: Tamdoma/tamdoma-framework#867

# Satellite nav text disappears on hover over a dark header: .text-role-link:hover overrides the package's color and no check measures rendered hover contrast

Source: Tamdoma/tamdoma-framework#867
URL: https://github.com/Tamdoma/tamdoma-framework/issues/867

Origin repo: MDConsultingNY/essex-union-podiatry

Unverified intake.

Network `essex-union-rahway-nj-2026-11` (blueprint `satellite-network-v2`, 10 sites, renderer 1.18.1, installed release cddfcc1).

## Observation

On site-6 the header is a navy band. Hovering a nav link made its text unreadable against the band. The site passed design check, build audit and six rendered-review rounds, and the operator found it at the human gate. A Playwright probe of hover and focus states written for this session reproduced it; the repair gave the header links, summaries, menu toggle and brand link explicit hover, focus and active colors "with selectors that outrank .text-role-link:hover". After the repair the probe passed about 10,900 states on 10 sites.

## Location

`.claude/skills/dev-render-satellite/templates/styles.ts` (the `.text-role-link:hover` rule, line 127), `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` (`SATELLITE_COLOUR_PAIRS`), `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`.

## Reproduction

1. Build a site-design package with a dark header band that uses its own color for nav links carrying `text-role-link`.
2. Hover a nav link on the built page.

Frequency: 1 of 10 sites.

## Expected behavior

Text stays readable in hover and focus states, or a check reports it.

## Urgency

Moderate. It hides the main navigation and is invisible to every gate. Workaround: package CSS that outranks the renderer rule.

## Suspected cause

Supported hypothesis: the renderer emits `.text-role-link:hover` with the accent-hover color for every link, with higher specificity than a package's single class color. The hover rows in the pair table compare token colors with the token surfaces only, so a package band color is never compared. Captures and measured fields cover rest states; the review phase file has no hover criterion.

Whose view: agent.

Files read (installed copies in the consumer; compared with `tamdomasource/main` 31ce50938 on 2026-11-23 where stated): `styles.ts` lines 118-132 (same on main), `contrast-core.ts` lines 385-440, `rendered-satellite-review.md` and `prepare-rendered-review.ts` searched for hover (no matches), site-6 design log c6-r7.

Not inspected or would disprove: whether the rendered audit measures any interactive state outside the files searched.

Related reports: Tamdoma/tamdoma-framework#490 (closed, rest-state background measurement), Tamdoma/tamdoma-framework#388 (closed, pair table at design time). Neither covers rendered hover. Searched Tamdoma/tamdoma-framework, all states, full title and body text of all 861 reports on 2026-11-23, plus the filing account's reports since 2026-11-21.

## Source: Tamdoma/tamdoma-framework#869

# Satellite photo checks have no anatomy or physical-plausibility criterion: generated photos with broken feet, stairs and wounds passed photo gate and six review rounds

Source: Tamdoma/tamdoma-framework#869
URL: https://github.com/Tamdoma/tamdoma-framework/issues/869

Origin repo: MDConsultingNY/essex-union-podiatry

Unverified intake.

Network `essex-union-rahway-nj-2026-11` (blueprint `satellite-network-v2`, 10 sites, renderer 1.18.1, installed release cddfcc1).

## Observation

Generated photos that a viewer sees as wrong passed the photo gate, the rendered review and review-verify: impossible stairs (site-1 stretching page), a malformed foot merging into the floor (site-4), a wrong ankle (site-6) and a broken wound and foot image (site-10). The operator found them at the human gate and rejected the network; 19 photos were replaced. Photo-gate logs for that round carried the same templated line for each photo, "Feet checked". When the replacement handoff asked for anatomy and plausibility explicitly, the checker rejected several candidates.

## Location

`.claude/skills/_shared/libraries/satellite-review-records.ts` (`PHOTO_RELEVANCE_RULE_TEXT`), `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`, `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`.

## Reproduction

1. Place an on-topic generated photo with a malformed foot or hand.
2. Run the photo gate and rendered review.

Frequency: 4 of the operator's listed images; further weak ones were found on re-inspection.

## Expected behavior

A photo with visibly impossible anatomy or objects is reported before the human gate.

## Urgency

High for medical clients. Workaround: name anatomy, object counting and plausibility in the photo-gate handoff objective.

## Suspected cause

Supported hypothesis: relevance rule 1.0.0 judges only topic, setting and claims. The only image-defect wording, "visibly broken on the rendered page (missing, distorted, covering text)", concerns rendering. A search of the three files for anatomy, finger, toes, plausible and malformed found no criterion. Passing verdicts then carry over by hash, so one miss stays for all later rounds. Contributing: the images came from an image model run by the operator's agent outside the gate, which makes such defects likely.

Whose view: agent.

Files read (installed copies in the consumer; compared with `tamdomasource/main` 31ce50938 on 2026-11-23 where stated): `satellite-review-records.ts` line 40 (same on main), `photo-gate.md`, `rendered-satellite-review.md` lines 88-100.

Not inspected or would disprove: the generation lane's own checks, which this network did not use.

Related reports: Tamdoma/tamdoma-framework#576 (closed, off-topic stock photos), Tamdoma/tamdoma-framework#616 (closed, flipping verdicts), Tamdoma/tamdoma-framework#715 (closed, converging rooms). Searched Tamdoma/tamdoma-framework, all states, full title and body text of all 861 reports on 2026-11-23, plus the filing account's reports since 2026-11-21.

## Source: Tamdoma/tamdoma-framework#870

# Satellite homepage directions use motifs unrelated to the site topic (pressed leaves for foot care, wave dividers, street maps) and no gate judges topic fit

Source: Tamdoma/tamdoma-framework#870
URL: https://github.com/Tamdoma/tamdoma-framework/issues/870

Origin repo: MDConsultingNY/essex-union-podiatry

Unverified intake.

Network `essex-union-rahway-nj-2026-11` (blueprint `satellite-network-v2`, 10 sites, renderer 1.18.1, installed release cddfcc1).

## Observation

The network plan gave a podiatry network directions such as site-4 "Botanical apothecary calm ... pressed-leaf motifs suggesting nail and skin remedies" with a "pressed-leaf illustration" hero, site-7 "Coastal clinic freshness ... light wave dividers" and site-8 "hand-drawn street-map vignettes". The sites were built with a plant hero, leaf icons, waves and a street map. Directions validation, design check, rendered review and variety review passed. The operator rejected the plant art at the human gate as having nothing to do with foot care, and all three designs were redone.

## Location

`.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md` (rule 3), `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts`, phase `network-homepage-design`.

## Reproduction

1. Run the network-plan unit for a medical network of 10 sites.
2. Read `00-network/homepage-directions.json`.

Frequency: 3 of 10 directions on this network.

## Expected behavior

Artwork on a site relates to the site's subject.

## Urgency

Moderate. Found only by the operator, after build and review. Workaround: `homepage-design-request.json` with `operator_reasons`, then redesign, rebuild and review.

## Suspected cause

Supported hypothesis: rule 3 asks for "industry-derived design ideas", but the same rule and rule 4 push every site toward a distinct visual mood, and the directions check only refuses client names and duplicate ideas. The review judges variety between sites and rendering, not whether illustrations fit the topic.

Whose view: agent.

Files read (installed copies in the consumer; compared with `tamdomasource/main` 31ce50938 on 2026-11-23 where stated): `network-plan.md` (same on main), `check-homepage-directions.ts` lines 250-300, `rendered-satellite-review.md` searched for motif, artwork, illustration and decorative (no matches), `homepage-directions.json`.

Not inspected or would disprove: the design unit's own impeccable checks on illustration meaning.

Related reports: Tamdoma/tamdoma-framework#575 and Tamdoma/tamdoma-framework#536 (closed, design convergence, the opposite problem). Searched Tamdoma/tamdoma-framework, all states, full title and body text of all 861 reports on 2026-11-23, plus the filing account's reports since 2026-11-21.

## Source: operator door message 2026-11-24 (signposts reply, switch-on)

1a | 2a | 3a | 4a | 5a | 6a | 6a | 8a | N1 no | n2 skip

## Agent findings

- 2026-11-24 (A, map slots/map-merged.md): #866 has five no-message profiles in a 16-profile catalog whose draw is unique per network; #867 has a renderer hover rule `.text-role-link:hover` that out-weighs package link colors and reads the light scheme in dark mode, with no hover or focus measure; #869 has one photo rule that judges topic only; #870 has planner rules 3/4 with no subject limit on motifs. #872 arrived in the 2026-11-24T13:01:04Z pull after the operator's "We'll chart them"; A includes it as a seed of the same uncharted set.
