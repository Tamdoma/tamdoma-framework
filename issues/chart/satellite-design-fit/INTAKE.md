# Intake: satellite-design-fit

## Scope

A saved satellite design fits its header at 360px and keeps the operator's photos as directed, both known at design save rather than at rendered review.

Split at the session opening map (issues/chart/merge-suite-truth/slots/map-merged.md, 2026-11-23).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#857 (mirrored seed issues/seeds/857-satellite-design-repair-for-an-imagery.md)
- GitHub: Tamdoma/tamdoma-framework#863 (mirrored seed issues/seeds/863-satellite-site-design-headers-overflow.md)
- Operator: 2026-11-23 /chart-issues in door t1xr

## Source: operator 2026-11-23 /chart-issues

I just pulled 67 issues. I need you to consolidate them, categorize them, and then chart them out. The slot B consultant will be Claude Fable 5.2 high effort, and slot C consultant will be AGY Neon high effort. Simplicity, clarity, and elegance. Where you can remove code and redundancies to fix the problem, do that rather than adding new code. Only add new code when necessary. Look at all of the issues from the system's perspective. Look at all of the reinforcing and balancing loops and then the stock and flow analysis. See where the actual problem is and fix it and make it that nothing else breaks. Look at the previous merges and see what the mistakes were. Do not create flaky tests and any other redundancies, just for the sake of solving the current problems fast. You are a systems thinker first.The consultants should be as well. Full autopilot mode, even the signposts.
## Source: Tamdoma/tamdoma-framework#857

# Satellite design repair for an "imagery reads alike" finding put a grayscale filter on every photo, against the operator photo instructions, and all design checks passed

Source: Tamdoma/tamdoma-framework#857
URL: https://github.com/Tamdoma/tamdoma-framework/issues/857

Origin repo: MDConsultingNY/everis-aesthetic-medicine

Unverified intake.

## Observation

In network `everis-milpitas-ca-2026-11`, the rendered review's `network-variety` unit filed `imagery` reasons against site-1 and site-3 ("Both use rounded photos of bright clinical treatment rooms; treatments read alike"). The site-1 repair (cycle 1, revision 2) added `filter: grayscale(1) contrast(1.08)` on `figure img` in `site.css`, with a full-width grayscale photo band. Its check-site-design run and verification gates exited 0.

The operator's photo instructions for this network said photos must look natural and must not have brand colors forced on them. They were used at the photo step and nothing carried them into design. The orchestrator noticed the filter in the repair summary. Removing it by hand broke manifest coverage (site-1 went pending), so the hand edit was reverted and an operator redesign cycle plus a rebuild were needed. The redesign also introduced a list-link wrap defect that needed a further repair.

## Location

- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`
- `.claude/skills/_shared/scripts/check-site-design.ts` and `.claude/skills/_shared/libraries/site-design.ts`
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` (variety aspects)

## Reproduction

Run rendered review on two sites whose photos read alike, then the design repair for the `imagery` reason. Seen once (1 of 3 repairs in that round).

## Expected behavior

A repair for photos that read alike does not change how the operator's photos look unless the operator allows it, or the operator's photo instructions reach the designer.

## Urgency

Medium. It turns the operator's photos black and white on a site that passes the design checks. Workaround: search site.css for `filter` after each design repair, then run an operator redesign.

## Suspected cause

The designer receives `industry`, `direction`, `kinds` and `redesign` reasons as its only steering inputs, and is told to resolve every listed reason. An `imagery` reason names photo treatment, but the package can change only CSS and templates, not the photos, so a CSS filter is an available way to make the treatments differ. A search of site-design.ts at upstream main 093980a491 found no check on image filters, and the spec fields read carry no operator photo instruction.
Whose view: agent.
Files read: site-design.md, rendered-review-verify.md (variety paragraph) and site-design.ts (search hits), from upstream ref 093980a491; the site-1 repair reasons and log.
Not inspected or would disprove: check-site-design.ts in full, and the photo-gate handoff contract for a photo-style field that design could read.
Related reports: Tamdoma/tamdoma-framework#715 (closed, homepages converge on the same kind of photo), #726 (closed, operator redesign handoff carries only a generic objective); different mechanisms. Searched Tamdoma/tamdoma-framework for "grayscale", "black and white", "photo filter", "design repair photo", "duotone", "imagery variety", all states, limit 5-6.

## Source: Tamdoma/tamdoma-framework#863

# Satellite site-design headers overflow or break at phone width on 7 of 10 sites after passing check-site-design; the brand and labeled menu toggle do not fit at 360px

Source: Tamdoma/tamdoma-framework#863
URL: https://github.com/Tamdoma/tamdoma-framework/issues/863

Origin repo: MDConsultingNY/vein-center-doctor

Unverified intake.

## Observation

On network `vein-center-clifton-nj-2026-11` (renderer 1.18.1), the design phase saved packages for 10 sites and the phase closed after `check-site-design.ts`. Rendered review then found phone header defects on 7 sites:

- Sites 1, 3, 5, 6, 7 and 10: the header toggle ran past a 360px viewport by 40, 25, 42, 66, 25 and 56px, so every page scrolled sideways. Reported selectors include a fixed-width `.site-logo` and a `flex-shrink: 0` brand beside the labeled `.site-menu > summary`.
- Site 4: the wordmark broke mid-word ("Circulatio / n Notes") at 360px.

Labels included "Guide sections", "Prep lists", "Question desks", "Journal sections", "Comparisons" and "Symptom checks".

## Location

Blueprint `satellite-network-v2`, phase `network-homepage-design`. `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, `.claude/skills/_shared/scripts/check-site-design.ts`, `.claude/skills/_shared/libraries/site-design.ts`.

## Reproduction

1. Run `network-homepage-design` for a 10-site network.
2. Run `check-site-design.ts`. It passes.
3. Build and run the rendered review at 360px.

Frequency: 7 of 10 sites on one network.

## Expected behavior

A saved site-design package fits its header at 360px, or the design phase reports that it does not.

## Urgency

Moderate. Rendered review catches it, so it does not ship, but it spent the one design repair allowance on 7 sites. Sites 7 and 10 then had later defects recorded as `design-blocked`, which needed an operator redesign request. Workaround: let rendered review find it and run design repairs.

## Suspected cause

Supported hypothesis: nothing at save time measures phone width. A search for `360`, `overflow`, `viewport` and `phone` in `check-site-design.ts` and `site-design.ts` had no matches, and a search of `site-design.md` for `360` and `overflow` showed no header-fit rule. The final gate in `site-design.md` relies on `check-site-design.ts`, which also runs the frozen renderer in prepare mode. The renderer owns the labeled toggle while each package sets its brand width.

Whose view: agent.

Files read (installed consumer copies of cddfcc1, not the destination source): `site-design.md` in part, the searches above, `08-review/repairs.json`, and the rendered-review logs for rounds 1 to 5.

Not inspected or would disprove: the bundle's prepare-mode checks, shared design libraries the units load, and whether the packages were designed on an older framework release than cddfcc1.

Related reports: Tamdoma/tamdoma-framework#344 (closed, broken phone headers before the site-design phase existed), #334, #335 and #364 (closed, sideways scroll at 360px from other causes). Searched Tamdoma/tamdoma-framework for own reports since 2026-11-21 (limit 50) and by keyword "header overflow phone", "site-menu overflow", "horizontal scroll phone", "overflow 360", "check-site-design", "site-design phone", all states, limit 6.

## Agent findings

See issues/chart/merge-suite-truth/slots/map-merged.md and map-A/B/C.md for the HEAD evidence behind this chart's group.
