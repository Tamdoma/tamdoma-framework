# Slot B: blind nav-contract notes

Independent position, 2026-10-29. Read the intake, Question and Carries, my opening map and rebuttal, and the named implementation surfaces. No other slot's notes or this fork's Findings/Taken were read. These are recommendations, not settled operator choices. No implementation changes.

## Q1: package navigation contract

### Pick, reason and cost

**D1: Pick 1a.** Add an optional renderer-owned `{{{nav_links}}}` list while retaining exactly one `{{{nav}}}` disclosure. Both use the same selected routes and labels from `packageNav`. The package owns desktop placement and appearance. The renderer continues owning disclosure behavior. This supports bars and rails without making each design session implement keyboard behavior or introducing a second script API.

Cost: one additional binding, shared list emission, synchronized validator/instruction changes, a new frozen renderer and measures for the new list. Packages using both forms duplicate a small list in HTML. Their CSS must remove the inactive form from layout, keyboard focus and accessibility exposure. This is a bounded cost, not a reason to maintain a closed disclosure whose contents are forced visible.

Make chrome identification an explicit package contract shared by validation and measurement. The new list needs a renderer-owned hook. Its enclosing chrome must also have an unambiguous hook supplied by the package and checked at save time. Do not locate it by the first `header`, first `nav`, or `details:has(nav)`. Preserve existing recognized hooks for older frozen outputs. A new renderer version does not repair custom consumer `1.12.1-local` output automatically.

### Rejected options

- **O1b: CSS-only forced-open contents.** MDN now records `::details-content` as Baseline 2025, so claiming it is unsupported in current browsers would be wrong. However, support does not establish correct keyboard and accessibility behavior when closed disclosure contents are forced visible and their trigger is hidden. It retains the structural restriction and spends verification effort on overriding it. Use the plain list instead.
- **O1c: replace the required disclosure with package-owned disclosure markup.** This removes more structural ownership but leaves this fork's contract incomplete: package scripts are forbidden, current capture requires a working phone disclosure, and the existing Escape/focus-leave behavior is renderer-owned. Supporting arbitrary package controls would require an explicit behavior/hook contract and broader capture changes. That cost is unnecessary for the requested desktop freedom.

### Evidence

- **E1, practitioner, checked 2026-10-29:** [Adrian Roselli, Details / Summary Are Not [insert control here]](https://adrianroselli.com/2019/04/details-summary-are-not-insert-control-here.html), updated 2024-10-02, section Menu Navigation. Roselli is an accessibility practitioner documenting tested navigation patterns. He favors simple lists and warns that native disclosure does not supply every navigation interaction. [Scott O'Hara, The details and summary elements, again](https://www.scottohara.me/blog/2022/09/12/details-summary.html), 2022-09-12, documents browser/assistive-technology behavior and explains how `open` communicates state. His native-disclosure description is narrower than Roselli's navigation recommendation, not an endorsement of every navigation use. Together they favor plain links where possible and testing the interactions retained for constrained screens. Retaining today's phone disclosure is a compatibility choice despite Roselli's preference, not practitioner confirmation of that implementation.
- **E2, better-than-training, checked 2026-10-29:** [MDN, ::details-content](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/::details-content), describes the pseudo-element and Baseline September 2025. This establishes current availability, not accessibility of the reported workaround.
- **E3, better-than-training, inspected 2026-10-29:** `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:111–188,413–441`: binding grammar excludes `nav_links`; `packageMenuHtml` owns markup and Escape/focus-leave script; `packageNav` already owns route/label selection. `.claude/skills/_shared/libraries/site-design.ts:64,648–666` permits only the current bindings and requires one `nav`. `design-satellite-homepage/subroutines/units/site-design.md:109–110` prohibits package scripts and describes renderer-owned menu hooks.

### Pitfalls and what removes them

- **R1:** Two visible/focusable navigation copies. Remove it through mutually exclusive responsive visibility and a real keyboard check at phone and desktop widths.
- **R2:** Unrelated article/FAQ markup selected as chrome. Remove it through validated contract hooks, retaining the existing hooks for shipped older renderers.
- **R3:** A declaration-only release that still fails capture. Prove a bar, rail and phone disclosure through the frozen renderer and existing capture/review path before handoff. Include one mixed-version network. Reuse measurement freshness rather than adding another invalidation mechanism.

### Missing question

**Q1a:** Does compatibility include unsupported consumer `1.12.1-local` packages, or supported frozen framework versions only? Those are different obligations. My pick covers supported versions and a new package rebuild, not arbitrary historical custom markup.

## Q2: desktop navigation measurement

### Pick, reason and cost

**D2: Pick 2a with explicit limits.** Report what is actually usable: visible inline links, a visible operable collapsed toggle, or no usable navigation. For inline links, measure label line breaks, clipping/overflow and the proposed mixed-row wrap condition. Fail missing navigation and demonstrated defects. A visible toggle must not excuse clipped inline links that are also exposed. A present but occluded or unreachable element does not establish usable navigation.

A single-column list is not proof of an intentional side rail. A top bar can wrap to one item per line, producing the same geometry. Let the existing screenshot review compare the rendered arrangement with its direction and flag that case. Do not add another orientation field solely to pretend geometry establishes intent. Label wrapping should use text line boxes, not anchor height, because padding changes height without breaking a label.

Cost: a new measured shape and synchronized capture, rubric and verifier behavior. Crucially, wire desktop captures into the verifier's real caller. Preserve support for older rendered markup while refreshing measurements with the existing source hash. No new per-site capture version service is needed.

### Rejected options

- **O2b: add columns and keep zero rows passing.** It preserves an empty success and still treats a one-link-per-row wrapped top bar as a rail. It also misses a label split inside one row.
- **O2c: screenshots alone.** Reviewer judgment remains necessary for intent, but removing measurements discards cheap, repeatable evidence of missing nav, label breaks and overflow. Keep judgment for the ambiguity measurements cannot resolve.
- **O2a-unqualified:** The proposed mixed-row heuristic is useful evidence, not a complete classifier of deliberate versus accidental layout. An intentionally multi-column nav could also satisfy it. Keep this limitation visible in the rubric rather than describing the heuristic as intent detection.

### Evidence

- **E4, better-than-training, inspected/executed 2026-10-29:** `.claude/skills/_shared/libraries/page-measure.mjs:228,422–453` resolves legacy chrome hooks, selects the first rendered list and counts `li.offsetTop`. It returns nulls for unidentified chrome and zero rows when recognized chrome has no rendered list. Direct execution of `measuredStateFailures('header', {rows:4, overflow_px:0})` returned `["rows is 4"]`; zero rows returned `[]`. This proves helper behavior, not browser geometry or end-to-end enforcement.
- **E5, better-than-training, inspected 2026-10-29:** `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:251–257,303–313,343–349`: the desktop rows branch exists, but `requireMeasuredJudged` skips desktop header captures and projects phone fields for header captures it does handle. Therefore the Question's wording overstates current executable desktop enforcement. Changing the helper alone will not enforce the new desktop rule. The rubric at `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:74` does impose the desktop rows rule.
- **E6, better-than-training, inspected 2026-10-29:** `.claude/skills/_shared/libraries/satellite-site-capture.ts:92–106,582` hashes measurement sources into capture identity. Reuse this owner for recapture.

### Pitfalls and what removes them

- **R4:** Correct helper, unused desktop branch. Remove it by exercising actual desktop capture-to-P1 verification, including a deliberately broken capture/review pair.
- **R5:** Hidden or empty lists pass as zero rows. Remove it by distinguishing usable collapsed nav from no usable nav and measuring the renderer-owned list actually exposed at that width.
- **R6:** Geometry becomes a new prescribed design. Keep screenshot judgment for intent and test a rail, wrapped bar, one-item-per-line wrapped bar, broken label, missing nav and collapsed toggle. The first must pass and each actual defect must be caught by measurement or the named visual review.

### Missing question

**Q2a:** Is deliberate multi-row or multi-column desktop navigation valid? If yes, the mixed-row wrap condition cannot be an unconditional failure. That product boundary needs an answer before implementation.

## Q3: avoiding another shared desktop default

### Pick, reason and cost

**D3: Amend 3b using the existing network direction owner.** Teach site-design the supported forms, and have the existing network-plan session describe each site's navigation treatment in its existing `direction` prose while considering the sites together. Site-design follows that direction. Use the existing cross-site rendered comparison to judge actual convergence. No new enum or equality checker is needed.

Cost: two instruction changes and a focused addition to the existing comparison's judgment criteria. This does not guarantee that ten probabilistic designs are all unique. It provides coordinated steering and checks the delivered result. Two sites can both use a top bar yet have materially different navigation treatments. Forcing three form names cannot establish ten different results.

### Rejected options

- **O3a: required form field plus all-same rejection.** It validates category labels, not rendered difference. Nine identical bars plus one collapsed menu pass, while two useful distinct bars fail. It adds schema and propagation work and can incentivize hidden desktop navigation solely to satisfy a quota.
- **O3b-unamended: each site chooses independently.** Listing choices fixes lack of awareness but gives no coordination against the reported network-wide convergence.
- **O3c: no lane change.** Availability alone does not address the authoring instructions that currently teach only disclosure styling.

### Evidence

- **E7, practitioner, checked 2026-10-29:** [Raluca Budiu and Kara Pernice, NN/g, Mobile First Is NOT Mobile Only](https://www.nngroup.com/articles/mobile-first-not-mobile-only/) reports research with 179 participants and recommends visible desktop navigation, including top and left arrangements. [Kate Kaplan, NN/g, The Hamburger-Menu Icon Today](https://www.nngroup.com/articles/hamburger-menu-icon-recognizability/), 2025-06-13, finds improved recognition but explicitly does not establish improved task performance. The studies agree that hiding navigation adds interaction cost. Space constraints can justify disclosure, but cross-site novelty alone does not. This favors distinct useful layouts without a collapsed-menu quota.
- **E8, better-than-training, inspected 2026-10-29:** `design-satellite-homepage/subroutines/units/network-plan.md:26–41` already assigns distinct directions and per-kind ideas jointly, with targeted repair of violations. `scripts/check-homepage-directions.ts:74–115` checks presence and normalized duplicate text, not visual distinction. `subroutines/units/site-design.md:110` currently describes only disclosure hooks. `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:29` explicitly assigns cross-site sameness to the existing variety unit. The proposed division of responsibility follows these existing owners.

### Pitfalls and what removes them

- **R7:** Different declared forms, identical outputs. Judge captured navigation in the existing variety review, not form strings.
- **R8:** Novelty degrades navigation. Prefer visible readable links when they fit, and permit shared conventional arrangements when their actual treatments differ. Functional checks remain independent of variety judgment.
- **R9:** A new direction field becomes another stored contract. Use existing direction prose and its repair route. Add no new schema merely to carry an already expressible design choice.

### Missing question

**Q3a:** Does “different” mean distinct useful treatments across the network, or must every site have a unique structural form? My pick targets the first. The three proposed form labels cannot satisfy the second for ten sites.
