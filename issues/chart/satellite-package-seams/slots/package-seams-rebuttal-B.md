# Package seams rebuttal, Slot B

Disagreements only. Evidence date: 2026-10-29. Live source at HEAD `4561e7959c`; merged notes were the only slots file read for this exchange.

## B-R1. Q4: inbound anchors do not guarantee reachability

**Point:** A,C prefer any inbound anchor from another route, excluding self-links.

**Why:** A disconnected pair satisfies that rule. Home links to neither `/contact` nor `/about`, but contact links to about and about links to contact. Both have inbound links and remain unreachable from home. This preserves the reported failure class while deleting the stronger home-based section-root check. Excluding self-links fixes only its smallest example.

**Evidence:** `operator`, intake #473, 2026-10-29: the operator could not find built contact pages. `better-than-training`, `verify-network.ts::checkChrome`, inspected 2026-10-29: the existing check requires omitted section roots to have home-body links, with the stated purpose that visitors can find them. `checkPackagePagesRender` already produces every page's HTML map, so the proposed evaluator has the inputs needed for traversal. The disconnected-pair example is a direct counterexample to the proposed rule, not a runtime measurement.

**Write instead:** “One pure rendered-HTML evaluator resolves same-site anchors into route edges and traverses from home. Every indexable sitemap page must be reachable; home itself, noindex targets and generated 404 are exempt from the required target set. Save check and audit share the evaluator. Delete the narrower markdown check. Include an isolated-cycle failure case.” The cost beyond collecting inbound edges is one traversal, with no extra artifact or checker.

## B-R2. Q3: build-time preparation does not replace a placement-time preview

**Point:** A drops preparation for every package-era site because build later regenerates inputs and commits its favicon.

**Why:** Photo placement happens before build. For an existing package, a fresh no-photo preview supplies the actual layout while the agent chooses placements. A later build cannot supply that information to an earlier decision. For a package-less site, markdown/catalog placement is necessary. Extending that limitation to existing packages removes useful feedback and changes an otherwise working repair path. The preview and favicon have different purposes, so the duplicate favicon commit does not establish that the preview is redundant.

**Evidence:** `better-than-training`, inspected 2026-10-29: `dev-render-satellite/subroutines/phases/photo-gate.md`, “Placement agent instructions”, requires viewing `06-images/preview/<slug>.html` beside markdown so placement matches real content. `design-satellite-homepage/SKILL.md`, “Phase lane”, invokes photo-gate for `needs_photo_gate` during design. `photo-gate.ts::runPhotoGate` prepares package previews before consuming placements. `site-package-render.ts` uses `photos: []` in prepare mode. The blueprint's Workflow puts build after photo-gate and design.

**Write instead:** “Package-era sites without a package collect and validate without rendering. Existing package sites retain `prepareSiteDist` for placement previews. Pooled sites retain frozen preparation. Instructions require a fresh preview where the package exists and markdown/catalog inspection otherwise. Remove package favicon planning/commit from photo collection where the preview does not require it; build owns final favicon delivery.” This narrows my earlier keep-both position: retain the useful preview, not the duplicate favicon commit. It costs one existing per-site distinction and avoids removing the repair lane's layout feedback.

## B-R3. Q5: redesign is not the only explicit upgrade path

**Point:** The release pick says pins move “only through design-prep's emitted-unit upgrade”.

**Why:** That describes design-prep's automatic selection, but excludes the renderer's existing explicit upgrade input. It would make the release guidance imply that an operator must redesign a valid package merely to adopt these fixes. Preserving pins does not require that restriction.

**Evidence:** `better-than-training`, `render-sites.ts::resolveRendererVersion`, inspected 2026-10-29: when `input.upgrade.site_ids` includes the site, the function returns `input.upgrade.to_version` before reading its build-record pin. `design-prep.ts` separately writes that upgrade shape for emitted design units with older pins. The resolver does not require that design-prep produced it.

**Write instead:** “Fresh sites resolve `1.13.1`. Existing sites keep their build-record pins unless named in an explicit renderer upgrade, including the upgrade intent design-prep emits for redesigned sites. This leaf performs no automatic rollout.” This preserves the current mechanism and adds no migration work.
