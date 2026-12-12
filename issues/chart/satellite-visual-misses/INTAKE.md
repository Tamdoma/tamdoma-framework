# Intake: satellite-visual-misses

## Scope

What a satellite network's visual checks let through: a photo with a wrong foot (#1017), a site design whose sticky header covers its sections (#1019), and a menu below the first screen (#1050). No report holds an operator decision.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1017
- GitHub: Tamdoma/tamdoma-framework#1019
- GitHub: Tamdoma/tamdoma-framework#1050
- Operator: door message 2026-12-10, t4vv

## Source: operator door message 2026-12-10 (switch-on)

I just pulled another set of issues. You need to look at them, consolidate them, categorize them, and then you need to chart them out. When you're done, use Akrogon OOntext to start the pipeline. The watcher agent is in the w-framework tab. Use AGY Neon High as a slot B consultant, and also use Fable 5.2 Medium Effort as a slot C consultant. Full autopilot mode. Elegance, simplicity, and clarity. Be a systems thinker. Think about all the issues from the systems perspective. Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on. Look at all of the reinforcing and balancing loops, their targets, and all the signals. Look at how we can improve all of that.

## Source: Tamdoma/tamdoma-framework#1017

# Photo relevance rule 1.2.0 has no left/right check: a raised left leg ending in a right foot passed photo gate and four rendered-review rounds

Source: Tamdoma/tamdoma-framework#1017
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1017

Origin repo: MDConsultingNY/good-gene-medical

Unverified intake.

## Observation

Network `good-gene-chester-nj-2026-12` (satellite-network-v2, renderer 1.19.0, release d49e419). The site-4 page `acute-versus-chronic-inflammation` carried a generated hero photo in which a man's raised left leg ended in a right foot. It passed photo-gate placement (native-pixel crops of every foot), rendered review rounds 1 to 4, and review-verify. The operator found it on localhost at the human gate. A re-audit that named the side of each visible hand and foot caught it; the photo was regenerated with the side written into the prompt. 1 of 71 placed photos failed that re-audit.

## Location

`.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` lines 56-57, `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` line 97, `PHOTO_RELEVANCE_RULE_TEXT` in `.claude/skills/_shared/libraries/satellite-review-records.ts` (line 39).

## Reproduction

Place a generated photo where a hand or foot is the wrong side for the limb it attaches to; run photo-gate placement and the rendered review. Seen once in 71 placed photos.

## Expected behavior

Placement and review name which limb each visible hand or foot attaches to and fail a hand or foot that is the wrong side for it.

## Urgency

Medium: the defect reached the human gate on a medical client's network. Workaround: add a laterality audit to the photo-gate handoff objective.

## Suspected cause

Supported hypothesis: rule 1.2.0 fails "a malformed, missing, extra or merged body part" and requires a crop of each hand, foot and face, but never asks which side a hand or foot is or which limb it attaches to. A mirrored foot is well formed, so a crop alone passes it. Passing verdicts then carry over by hash, so later rounds never judge it again.
Whose view: both (operator found it; agent traced the rule).
Files read: the three files above, installed copies at release d49e419 in the consumer, not the destination source.
Not inspected: upstream `photo-relevance-rule.test.ts` fixtures.
Related reports: Tamdoma/tamdoma-framework#869 (closed; added the anatomy clause, no side check), Tamdoma/tamdoma-framework#1009 (closed; impossible object use, a different clause). Searched Tamdoma/tamdoma-framework, all states, limit 8 each: "laterality", "left foot", "mirrored hand", "photo relevance anatomy", "left right hand foot", "photo crop hand foot"; plus the filing account's reports since 2026-12-02.

## Source: Tamdoma/tamdoma-framework#1019

# Satellite site-design save check does not require scroll-padding on sticky headers; 3 of 10 sites failed rendered review on covered anchors, one spending its repair budget

Source: Tamdoma/tamdoma-framework#1019
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1019

Origin repo: MDConsultingNY/good-gene-medical

Unverified intake.

## Observation

In network `good-gene-chester-nj-2026-12` (satellite-network-v2, release d49e419), sites 5 and 9 (first design round) and site 3 (after its variety redesign) saved `position: sticky` headers with no `scroll-padding-top` or `scroll-margin-top`. `check-site-design.ts` exited 0 each time. Each defect surfaced only after build and rendered review (`covered_by_pinned true` on the anchor capture). That cost 3 extra rebuild-and-review rounds, and site-3 had spent its repair budget, so the fix needed an operator-named redesign request.

## Location

`.claude/skills/_shared/scripts/check-site-design.ts` (reads pinning around line 185; no scroll-padding check) and the `design-satellite-homepage` site-design unit, neither of which mentions scroll-padding. Only `.claude/skills/_shared/libraries/page-measure.mjs` measures it, after build.

## Reproduction

Save a site-design package with a sticky header and no scroll padding: the save check and build pass, then the rendered-review anchor capture fails. 3 of 10 sites here.

## Expected behavior

The save check or the design unit's instructions require scroll padding for a sticky header, so the defect never reaches build.

## Urgency

Low to medium: each miss costs a rebuild and review round, and can exhaust a site's repair budget. Workaround: add scroll-padding in a design repair.

## Suspected cause

Supported hypothesis: pinning is validated only as sticky or static; nothing ties a sticky choice to the anchor offset it needs, and the only check runs at render time.
Whose view: agent.
Files read: `check-site-design.ts`, `design-satellite-homepage/SKILL.md`, grep for scroll-padding across `design-satellite-homepage` and `_shared/libraries`; installed copies at release d49e419 in the consumer, not the destination source.
Not inspected: whether header height is knowable before render.
Related reports: none found. Tamdoma/tamdoma-framework#463 and #497 (closed) are different anchor-capture bugs. Searched Tamdoma/tamdoma-framework, all states, limit 8 each: "scroll-padding sticky header", "covered_by_pinned", "sticky header anchor design save"; plus the filing account's reports since 2026-12-02.

## Source: Tamdoma/tamdoma-framework#1050

# Rendered satellite review passes a desktop side-rail whose menu sits at the bottom of the rail; header capture does not measure menu position

Source: Tamdoma/tamdoma-framework#1050
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1050

Origin repo: MDConsultingNY/first-step-foot-care

Unverified intake.

## Observation

Network `first-step-foot-care-arlington-heights-il-2026-12` (satellite-network-v2, framework release 2621e58ce). site-10 uses a right-hand desktop side rail. At 1024 and 1440 px its menu (`nav.site-nav`) rendered at the bottom of the rail, below the first screen, with the logo and wordmark alone at the top.

The round-2 rendered review (commit 52fed8310) recorded site-10 `result: pass`, including the 1440 `default` and `header` states for `/`. The operator found the defect on a localhost preview after the gate.

`site-10/08-review/capture/home-1440-header.json` `header_fit` was identical before and after the fix:

```json
{"form":"inline","wrapped":false,"broken_labels":0,"label_lines":[],"overflow_px":0,"links":5,"rows":5}
```

After the package fix (brand no longer grows, rail content sticky), a scroll of 1843 px left the first menu link 139 px from the top of the viewport.

## Location

- `.claude/skills/_shared/libraries/page-measure.mjs` (`EXPR_HEADER_FIT`, header-fit eval)
- `test-rendered-satellite-batch` site review of the desktop `header` and `default` captures
- design-satellite-homepage site packages that use a column-direction desktop rail

## Reproduction

A site package whose desktop media block sets `.site-header { flex-direction: column }` while the base rule keeps `.brand { flex: 1 1 auto }`. The brand grows to the rail's full height and pushes `.site-nav` to the bottom. Run review-prep and the rendered review: the desktop header capture and the site review pass.

Seen on 1 of 10 sites in this network.

## Expected behavior

The desktop header capture records whether the menu is inside the first screen at 1024 and 1440 (and, for sticky rails, still in view after scroll), and the review fails a desktop menu that sits outside the first screen.

## Urgency

Medium. A desktop visitor sees no menu without scrolling to the bottom of the page. Workaround: operator inspection of a preview before approval.

## Suspected cause

`EXPR_HEADER_FIT` measures form, wrap, label lines, links, rows and horizontal overflow (`overflow_px` compares link left and right edges against the nav bound and viewport). No field records the vertical position of the menu links, so a rail whose menu is pushed below the first screen measures the same as a correct rail. The reviewer passed the 1440 capture without flagging the missing menu.

Whose view: both (operator found it, agent traced it).

Files read: `.claude/skills/_shared/libraries/page-measure.mjs` (header-fit eval comment and expression); site-10 `08-review/site-review.json` and `08-review/capture/home-1440-header.json` at commit 52fed8310 and after the fix; site-10 `05-design-system/site-design/site.css` diff.

Not inspected: the rubric text in `test-rendered-satellite-batch` for the header state.

Related reports: Tamdoma/tamdoma-framework#498 (rail header_fit rows count, a different defect). Searched Tamdoma/tamdoma-framework, state all: "header_fit rail", "header_fit first screen", "menu below the fold", "nav not visible desktop", "rail navigation position", "desktop menu off screen", "header_fit nav position", "sidebar nav bottom".

## Agent findings

From the session map (issues/chart/verify-signal/slots/map-merged.md and map-rebuttal-C.md, map-rebuttal-B.md there), not yet checked again:

- R8, #1019: A, the renderer sets the header space for any sticky header; B agrees (`renderers/1.6.1/render.js` already sets `scroll-margin-top`); C, a rule can't know the header's height, so the site design declares one property the renderer uses.
- R9, #1050: A and C, record the menu's position and the reviewer judges; B, `EXPR_HEADER_FIT` in `.claude/skills/_shared/libraries/page-measure.mjs` fails when desktop menu links sit below the first screen.
