# Rebuttal: same-workspace-call merged notes (slot C)

Disagreements only. Everything not listed is accepted.

## 1. My pick (c) does not stand. It flips to (b)

Merged, Picks: "(c) refuse and inline five phases into three builders (C)."

The redeploy evidence removes the strongest leg of my rejection of (b). I rejected (b) on three losses: indexing before fixes, the in-walk review gate, and the fix depending on operator memory. First leg, as now evidenced: no phase after `apply-approved-fixes` deploys, step-commit commits locally and never pushes, and Workers Builds deploys on push. I verified the commit half in source: `step-commit.ts` is the only git-commit entry point and calls `gitCommitOnly`; no push exists in the file. So under (a) and (c) too, `url-indexing` runs against the pre-fix live site. Fixes go live only on a push that happens outside any phase, under every route. The fix-before-indexing sequence inside the walk therefore does not deliver what my notes claimed for it.

What remains for (c) is the completion guarantee (the walk cannot finish until the fix phases resolve) and June's locked mid-walk ordering. Against that, (c) pays a permanent price: four homes for the five phases, an identity test to hold them together, and the loss of `redirect-continuity` after apply in builders. (b) keeps `technical-seo-fix` in one home with its own checkpoints, extension point and EmDash branch intact, deletes a phase from three builders, and adds nothing. Under the operator's stated values for autopilot picks (simplicity, removing over adding, speed and price), that now wins.

Evidence: [better-than-training] `.claude/hooks/infrastructure/step-commit.ts`, header and `commitStepOutputs` (`gitCommitOnly`, no push); `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md`, Constraints (focused modification, no deploy step); `.claude/workspaces/website/blueprints/technical-seo-fix.md`, phase list (no deploy phase after apply). Read 2026-10-21.

## 2. The redeploy evidence line is imprecise about what indexing does

Merged, Evidence lines: "So `url-indexing` indexes the pre-fix live site under every route (A)."

`url-indexing` does not index page content. The sitemap subroutine fetches the live `sitemap.xml`, validates canonical-host URLs, and submits the URL list to Monkey Indexer; the runner never fetches or expands sitemaps itself and stores no snapshot. What is pre-fix under every route is the submitted URL list, not indexed content: whatever crawls later sees the site as live at crawl time. So A's inference in "Where slots differ" that the order is nominal is also too strong. The sequence still has one real, narrower value: URL-set correctness. Fixes that add, remove or redirect routes change the sitemap set, and a pre-fix submission misses new URLs and spends credits on dead ones.

This narrower loss does not save (c), because it has a cheap removal under (b): after the fix walk and its push, re-submit changed URLs through `dev-index-urls` Direct Mode, which accepts operator-provided URL lists from any source. My (b) pick in point 1 is conditional on the (b) leaf naming that re-index step, not on the order being worthless.

Evidence: [better-than-training] `.claude/skills/dev-index-urls/SKILL.md`, description and subroutine table (fetch sitemap, submit URLs; Direct Mode any-source URL input; "the runner never fetches or expands sitemaps"). Read 2026-10-21.

## 3. A's forgetting-removal is placed at the wrong checkpoint

Merged, Pitfalls: "Operator forgets the fix after the audit under (b): the `seo-audit-call` return checkpoint names the next walk (A)."

Under (b) the builder still has `url-indexing` to run after the audit return, so a reminder there is two steps before the moment the operator is free to start the fix walk, and is followed by an unrelated indexing checkpoint asking for its own review. The removal only works if the next-walk instruction sits at the builder's last operator gate: the `url-indexing` checkpoint presentation in each builder should name starting `website/technical-seo-fix` next (and the re-index from point 2 after its push). With that placement I withdraw my optional-by-forgetting objection; without it, it stands.

Evidence: [better-than-training] `.claude/workspaces/website/blueprints/{local-business-website,ecommerce-website,national-brand-website}.md`, phase order (`seo-audit-call`, `seo-fix-call`, `url-indexing`) and the after-`url-indexing` checkpoint lines. Read 2026-10-21.

## 4. June's ordering lock should not carry the weight merged gives it

Merged, Where slots differ: "B and C weigh the gate and the operator-locked June ordering."

Speaking for C: I no longer weigh it that way. June rejected the later-walk fallback while believing mid-walk return cost a hand-written tuple restore and zero hook code. The fork's own carries record that the restore was never proven and the September guard refuses it. A lock taken on a false cost premise is evidence of what the operator wanted when it was cheap, not a binding answer now that the real prices are a hook-state primitive (a) or permanent three-way duplication (c). The fork exists to re-ask the question at true cost, and at true cost my answer is (b) per point 1.

Evidence: [operator] `issues/chart/seo-fix-call/forks/same-workspace-call.md`, Carries (June pin on no hook enforcement changes, hand tuple restore never proven, afe70c7c6 refuses it, no operator correction on this chart). Read 2026-10-21.
