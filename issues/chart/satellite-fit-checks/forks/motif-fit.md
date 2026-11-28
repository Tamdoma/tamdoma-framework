# Homepage directions and designs use subject-fit art (#870)

## Question

Q1. How do homepage directions and designs stop naming art unrelated to the site's subject?

### Carries

- Signposts 4a, 5a, 3a (`issues/chart/photo-sourcing-lane/forks/relevance-point.md` 3a boundary excludes package artwork from photo review); standing design model-choice line (no keyword list).
- Earlier variety decisions: `satellite-homepage-design/forks/variety-gate.md` D14 (operator "These sites must not look the same").

## Findings

- Merged notes: slots/map-merged.md (M13-M15, fork 4). Rebuttals: slots/map-rebuttal-B.md R6, R7, R9, slots/map-rebuttal-C.md 4, 5.
- Tier better-than-training, main 5351fc6f3f, 2026-11-24: `network-plan.md` rule 3 ("industry-derived design ideas: visual language, typography, mood, composition"), rule 4 (distinct directions "so the rendered pages diverge"); planner reads `network_config_path` with `sites[].persona_angle` and `target_keywords` (B,C); `site-design.md` steering `industry`, `direction`, `kinds`; `frontend-design/SKILL.md` "the brief's own words always win"; `design-prep.ts` keeps the old direction on redesign (B); `homepage-chain-spine.test.ts` runs plan and site-design stages in fixture mode, `s2-network-design-plan` recording deleted, so no paid re-record (A,C; B R9 withdrew P16).
- Consumer (B): the three rejected directions pair the subject with a borrowed theme; kept ones draw from the subject or the site's job.
- Pitfalls: abstract geometry is not an off-topic motif (C); fit-limited art may converge and the variety judge may push off-subject (B P14).

## Taken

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

- Leaf review (slots/leaf-review-B.md V13-V14, slots/leaf-review-C.md 4) accepted: paths under `subroutines/units/`; the exemption also covers `per_site_overrides[].overrides.target_keywords`; the spine criterion is dropped.
