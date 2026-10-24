# Slot B: fork disagreements and unresolved implementation decisions

## B1. D7, D12, D19: upgrading existing sites needs a copy migration path

D7 puts the new headline and display lines in the content lane. D12 requires every picked section's copy to have a binding target. D19 lets existing sites opt in after design acceptance. These decisions leave an implementer to choose how a site with already verified legacy copy obtains those new fields without rewriting its whole homepage or inventing copy inside the design unit.

The current home writer explicitly emits Markdown body only, forbids YAML front matter, and starts with opening prose under a renderer-owned h1. It has no headline field. Evidence: `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-home.md:5`, `:14`, `:20`. The existing hero takes the page title. Evidence: `.claude/skills/dev-render-satellite/scripts/render-page.ts:280`. The new design phase runs after content verification, and build/photo re-entry need not rerun that lane. Evidence: `issues/chart/satellite-homepage-design/forks/design-step.md:15`, `:46`.

**Required resolution:** name a bounded content-lane migration for selected legacy sites, including verification of new headline/display copy before design. State how unbound copy from a supplied pick reaches that owner. A missing target should produce an actionable content prerequisite, rather than leaving the design unit unable to satisfy its contract. Keep this conditional on design adoption so unchanged historical builds do not require the new field.

## B2. D8, D13, D19, D25: “accepted design” has no defined transition

D19 requires acceptance before entering the new renderer path, while D8 uses the design palette only for accepted designs. Acceptance must be judged on the frozen production render, including visual variety and functional checks. The forks do not explain how a first candidate reaches that render before it is accepted. Treating “saved” as “accepted” would instead let unreviewed output become the authority.

Evidence: `issues/chart/satellite-homepage-design/forks/upgrade-path.md:39`, `issues/chart/satellite-homepage-design/forks/model-scope.md:46`, `issues/chart/satellite-homepage-design/forks/variety-gate.md:37`. The current recorded render executes the frozen bundle and then writes a build record; it has no separate candidate/accepted design transition. Evidence: `.claude/skills/dev-render-satellite/scripts/render-sites.ts:321`, `:339`. The pipeline also clears its output directory before writing the new dist. Evidence: `.claude/skills/dev-render-satellite/scripts/site-dist.ts:882`.

**Required resolution:** define what acceptance means, which existing review/gate records it, and how a candidate is rendered and audited before promotion. State which renderer pin and accepted design remain authoritative on candidate failure. This need not add a human gate, but the initial render and later upgrade path must have a non-circular contract.

## B3. D13, D21: broken bindings are excluded by the skip rule

D21 says a broken binding routes the site to the design step. D13 skips an accepted site's unit unless an operator or a review repair names it. A build-time binding failure is neither, and can occur before rendered review exists. An implementer must invent a third dispatch trigger or the routed site will be skipped again.

Evidence: `issues/chart/satellite-homepage-design/forks/design-step.md:49`, `issues/chart/satellite-homepage-design/forks/upgrade-path.md:26`, `:41`. The current rendered repair procedure handles `kind: assignment`, merges a variant slot proposal, and rebuilds. It does not supply a homepage source-binding repair contract. Evidence: `.claude/skills/test-audit-design-impeccable/subroutines/repairs/rendered-satellite-repair.md:28`, `:40`.

**Required resolution:** include a named binding-repair request among D13's exceptions. Identify the dispatcher and the failed binding evidence it passes to the design unit. If the missing binding requires new copy or a photo, route to that input owner first. Do not rely on the existing assignment repair procedure to edit the saved design.

## B4. D12, D14, D16: repair selection must respect fixed supplied picks

D12 fixes a supplied pick's sections, order, and look. D14 fixes that site's direction and diverges others. D16 nevertheless allows a named pair to send either site back for design repair. If it selects the picked site, it can demand a visual change D12 forbids. If both sites have similar supplied picks, no site can satisfy both locks through automatic redesign.

Evidence: `issues/chart/satellite-homepage-design/forks/design-step.md:48`, `issues/chart/satellite-homepage-design/forks/variety-gate.md:36`, `:38`. This is a conflict between binding decisions, independent of whether the two unavailable private picks actually collide.

**Required resolution:** choose an unlocked site when one exists. When both directions are operator-fixed and cannot pass together, report the specific conflict and halt that repair rather than redraw a pick. Include this case in the network planner so it is surfaced before paid per-site generation.

## B5. D24: “per review pass” does not define a persistent repair bound

D24 allows one repair round per review pass and reports continued failure as blocked. A repair itself produces another review, so “pass” could mean the same repair cycle or a fresh allowance. Re-entering the blueprint could also reset the count. The policy therefore does not yet establish when automatic paid repair must stop across re-reviews and resumes.

Evidence: `issues/chart/satellite-homepage-design/forks/cost-budget.md:19`, `:27`, `:34`. Existing repair execution rebuilds, recaptures, and rewrites the review, so a second review is part of one repair rather than necessarily a new user request. Evidence: `.claude/skills/test-audit-design-impeccable/subroutines/repairs/rendered-satellite-repair.md:28`, `:48`.

**Required resolution:** attach the allowance to a persisted design/review cycle identity. A repair's re-review and an unchanged resume retain the spent allowance. Define the explicit event that starts a new allowance after a blocked result. This preserves the chosen one-round limit without turning every re-review into permission for another paid round.
