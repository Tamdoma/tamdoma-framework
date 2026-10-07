# Role-fields rebuttal B

## F1 · Change the requirement policy without deleting unrelated functional checks

`role-fields-merged.md:7` says the role-field reader and finalize Step 4.1 are “Removed together.” My round said to change those readers together with the schema, preserving their functional guarantees (`role-fields-B.md:17,55`).

The reader checks every declared role, not just hero and CTA (`.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js:134-142`); stats still has a required payload (`.claude/skills/_shared/schemas/section-shape-contract.ts:53-59`). Finalize also checks unreadable data and missing required hero entries (`subroutines/finalize/coverage.md:75-78`). Replace the blanket hero/CTA policy and key-based lookup with the chosen page-specific contract. Do not remove unrelated payload checks, input validity or approved hero presence. If the new shared checker replaces these functions entirely, name the guarantees it takes over before retiring them.

The generated-map change must cover CTA as well as hero: CTA text and href remain required in `kit/emdash/block-map.json:221-229`. Removing those requirements only from extraction leaves another consumer enforcing them.

## F2 · Already implemented literals must not become manufactured props

The merged 2a at `role-fields-merged.md:12` omits my explicit exception: an approved static literal already implemented in the component need not be duplicated into an unused prop (`role-fields-B.md:27`).

Carry literals through props when the selected component actually consumes those props. For a label or action already implemented in the approved component, retain that implementation as the binding's source and check the real render/action. Do not demand a new prop merely to make every visible value appear in the extracted entry. HEAD's enrichment contract already requires every extracted value to map to a known component prop or image slot (`.claude/skills/design-create-compositions/subroutines/build/page-composition.md:141`). Otherwise a valid static submit label can become another impossible required-field repair, or invite a component change forbidden by the brief's lock (`role-fields-brief.md:16`).

## F3 · A's site-level action source is not covered by family literals

`role-fields-merged.md:16` gives the wrong reason for dropping A's 2b. A proposed a new business input supplying a site-level default whenever a shown button lacks a per-section value (`role-fields-A.md:21`). My 2a permits a shared family literal only when that value is already approved for that family (`role-fields-B.md:29`).

Those are different source and precedence policies. A family prop does not create a site-level business input or authorize filling missing section decisions from it. Dropping A's option is reasonable if the round avoids that new source/default policy, but record that reason rather than claiming 2a already includes it.

## F4 · A separate leaf in this chart does not itself create a dependency

`role-fields-merged.md:20` describes 3b as coupling unrelated work without preserving my distinction between chart scope and execution dependencies. My alternative explicitly keeps an independently deliverable route leaf and separate done-criteria (`role-fields-B.md:45`).

The cost is adding workflow ownership to this chart. Neither sharing the chart nor editing the composition skill makes field delivery depend on routing. The route fix is a prerequisite only for a repair flow that uses the narrow route (`role-fields-B.md:43`). Keep 3a recommended, but do not give 3b an execution dependency it does not inherently have.
