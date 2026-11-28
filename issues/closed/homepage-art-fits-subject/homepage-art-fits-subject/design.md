# Design: homepage-art-fits-subject

## Binding decisions, verbatim

Copied from the chart `issues/chart/satellite-fit-checks/`. A's picks are A's under the operator's full-autopilot grant, never operator words.

### Signposts (issues/chart/satellite-fit-checks/forks/signposts.md, Taken)

Operator reply, door t1xr, 2026-11-24, verbatim: "1a | 2a | 3a | 4a | 5a | 6a | 6a | 8a | N1 no | n2 skip"

Question 1 of the printed round was the session mode (1a full autopilot), recorded in each chart's Mode record. Question 2 (2a) keeps the carried answers 1a, 3a, 4a, 5a (hook timeouts included) and 8a. Reading of the seventh answer, A's under full autopilot: the reply's seventh field "6a" sits in question 7's place, whose options are 7a and 7b, so A reads it as 7a (the page is the content lane's unit), the pattern of every other answer; other reading: a repeat of 6a leaving question 7 unanswered, which full autopilot would fill with A's pick 7a. Either reading gives 7a.

Session account: the session prioritizes fixing at the producer, fit over variety, verdicts bound to the text they read, page-level content state and reopening earlier rejections on new evidence; it gives up some visual variety between sites and pays research time on four reopened decisions.

Correction 2026-11-24 (A, after C, lost-stop-hook/slots/map-rebuttal-C.md 3): the Question list was numbered 2-7 while the printed round the operator answered numbered the same questions 3-8 with mode as 1 and the carried answers as 2. The list is renumbered to the printed round, so each reply field matches its question number; no answer changes.

### motif-fit (issues/chart/satellite-fit-checks/forks/motif-fit.md, Taken)

A's pick under full autopilot, 2026-11-24, not operator words.

1a: rewrite `network-plan.md` rules 3 and 4: every motif, illustration, icon or decorative image a direction or kind idea names depicts something from the site's subject, read from the client `industry` and the site's `persona_angle` and `target_keywords` in `network_config_path`; sites differ through composition, typography, nav treatment, lockup, pinning and arrangements, never through a theme borrowed from another domain; abstract geometric structure is allowed. Add one sentence to `site-design.md` only [corrected X10]: package artwork (hero art, inline SVG, icons, dividers, marks) relates to the site's subject and pages, and the subject wins over an off-subject motif a direction or idea names; a variety reason is met through composition, typography, nav, lockup and arrangement, never through off-subject art [corrected X11]. `check-homepage-directions.ts` exempts tokens of `client.industry` and of every site's `persona_angle` and `target_keywords` from the name denylist, and rules 3/4 keep the ban on naming the client, brand, business names and domains [corrected X9, C 4].

Reason: 4a and 5a: the planner and designer are the producers and the rule prevents the miss there; no paid re-record (fixture stages).

Binding avoidance: abstract-geometry carve-out; designer sentence stops a redesign rebuilding the old motif; no keyword list (model-choice line).

Rejected: 1b rendered-review topic-fit line (late judge after ten builds, shares #869's review file and recordings, repairs read the old direction; the photo-sourcing boundary stays); 1c one shared constant pinned by `check-design-instructions.ts` (planner and designer lines are different instructions and fit has no script checker, B R7).

Standing dissent: C on 1b and 1c.

### Final-shape check 2026-11-24 (slots/final-check-B.md, slots/final-check-C.md), A's pick

- X9 (B), C 4.1 accepted. Tier better-than-training, framework main 5351fc6f3f, 2026-11-24. `check-homepage-directions.ts` `validateHomepageDirections` builds the denylist from `client.name`, the primary-site hostname, `business_name_override` and `domain.preferred_name`, and exempts only `industryTokens`. So a subject word in a site name (for example "foot") would be refused. The exemption now covers the same subject sources the rule tells the planner to read (one home for "subject words"). Consequence: a city word that appears in `target_keywords` becomes allowed in a direction.
- C 4.2 accepted: the rewritten rules keep stating the name and domain ban, so writer and checker share the rule.
- X10 (B) accepted: `site-design-repair.md` stays unchanged, because repair applies only `repair.reasons`. A redesign through `site-design.md` gets the sentence.
- X11 (B) accepted: the sentence states how a `same_design` variety reason is met without off-subject art.
- Tier better-than-training, framework main 5351fc6f3f, 2026-11-24. Charting observation: `bun test homepage-directions design-instructions homepage-chain-spine` 60 pass, 0 fail.

Exclusions: the chart's other forks (of contact-profiles, hover-contrast, photo-plausibility and motif-fit, every one but this leaf's) bind their own leaves only; this leaf takes none of their mechanisms.

/home/ivan/.akrogon/releases/b39da300b2be6fcfe818016f280bf8b0c228d2c7/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: what a motif depicts and whether it fits is the model's choice (planner and designer), so no keyword list, count or match stands in for it and the choice gets no test. The denylist exemption has one right answer (a token is in the named subject sources or not) and is proven by the leaf's own test. Writer and checker share the name ban: rules 3/4 keep stating it.

## Held disagreements

- not a decision, the decision stands. Against forks/motif-fit.md Taken 1a. C: add a topic-fit line to the rendered review (1b) and one shared rule constant (1c), because the goal allows "a check reports the miss". State: settled by A's pick, dissent standing.

## Leaf architecture

Owned surfaces: `.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md` (rules 3 and 4), `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` (one sentence), `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` (`validateHomepageDirections` exemption set) and its test `homepage-directions.test.ts`.

Interfaces: the directions file shape is unchanged; the exemption set becomes the tokens of `client.industry` plus every site's `persona_angle`, `target_keywords` and `per_site_overrides[].overrides.target_keywords`.

Exclusions: `site-design-repair.md` is unchanged (repair applies only `repair.reasons`). The rendered review and `rendered-satellite-variety.md` are unchanged. No shared rule constant and no script check of motif fit.

State changes and consumers: the planner already reads `network_config_path` with `sites[].persona_angle` and `target_keywords`. `design-prep.ts` carries the existing direction into a redesign, which the new `site-design.md` sentence overrides when off-subject. Consequence stated: a city word in `target_keywords` becomes allowed in a direction. `homepage-chain-spine.test.ts` runs the plan and site-design stages in fixture mode and the `s2-network-design-plan` recording is deleted, so no paid re-record (chart finding, B R9). Open for the plan: whether `design-instructions.test.ts` pins any text the edit changes.
