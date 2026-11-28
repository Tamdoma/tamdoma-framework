# Audit deliverable_dir (#930)

## Question

The audit walk's crawl and analysis steps need an output folder (`outputs.deliverable_dir`), and every run someone picks it by hand. Where should that folder be declared?

Research: better-than-training · `workspaces/seo/blueprints/live-site-audit.md:87` (house pattern "Bind `outputs.deliverable_dir` to ..."), `handoff-resolver.ts` output-key loop, `skills/test-audit-technical-seo/scripts/prepare-analysis-directory.ts`, charting proofs P2 and P3 (2026-11-28) · with the bound values the resolver leaves no deliverable key missing; crawl resolves with the pack root `/.spec/workspaces/seo/deliverables/seo/technical-seo-audit/`; the analysis folder is the one crawl step C4 prints · it made the bind lines the recommendation.

- 2a (recommended) Two bind lines in `technical-seo-audit.md`: crawl binds `outputs.deliverable_dir` to `/.spec/workspaces/seo/deliverables/seo/technical-seo-audit/`; analysis binds `inputs.deliverable_dir` and `outputs.deliverable_dir` to the folder `prepare-analysis-directory.ts` printed at crawl step C4. No code. The resolver still reports MISSING until the overlay supplies it, which is its contract (invoke-contract Step 5).
- 2b Teach the resolver to read phase `outputs:` from blueprint frontmatter, add a `[site_slug]` placeholder and mirror inputs to outputs. Resolves without an overlay, at about 20 lines of resolver code and a second mechanism for one blueprint.

Pitfalls avoided: different operators picking different folders (both options); a literal `[site_slug]` path on disk (2a has no placeholder); the crawl folder rejected for needing workspace state (P3: the `.spec` pack root resolves without it).

Reply `2a`.

Challenge check: C holds 2b: prose already names the paths, and the draft still says MISSING. Answer: the harm in #930 is the hand pick; a bind line is what the orchestrator follows today on live-site-audit, and B R6 shows 2b's mirror has nothing to mirror on crawl.

### Carries

Signposts 1a (fix once at the owning layer, remove before adding).

## Findings

Merged notes F2; map-rebuttal-B.md R6; map-rebuttal-C.md 2; charting-proofs.md P2, P3.

## Taken

A's pick under full autopilot, not operator words: 2a. Reason: signpost 1 (the blueprint owns its paths; add nothing removal cannot prevent) and the observed P2/P3 results. Rejected: 2b (resolver code for one blueprint, two mechanisms), making `outputs.deliverable_dir` optional per route (changes every skill's contract). Standing dissent: C (2b).

Correction 2026-11-28 (A's, leaf review B V3, C 1a; the pick stands): a setup draft for `seo-spider-preflight` reports the same missing `outputs.deliverable_dir` (required per skill `output-type: artifact`). The same mechanism applies: preflight gets the crawl's bind line, so the leaf adds three bind lines.
