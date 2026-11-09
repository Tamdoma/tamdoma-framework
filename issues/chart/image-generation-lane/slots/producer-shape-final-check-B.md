# Final-shape check B

**B8 — The fixed constraint block imposes a treatment subject on every page.** Pick 3a puts “treatment or equipment visible” in the shared block, although C1 permits selected home, location and other page kinds. This conflicts with page-specific subjects: the existing relevance rule distinguishes a credible business setting on a home page and the named place on a landmark page from treatment/service imagery (**better-than-training**, `.claude/skills/_shared/libraries/satellite-review-records.ts`, `PHOTO_RELEVANCE_RULE_TEXT`; `.claude/skills/dev-render-satellite/scripts/photo-gate.ts`, `runPhotoGate`, whose eligible pages are not limited to treatments).

Smallest fix: remove “treatment or equipment visible” from the universal block and apply that subject instruction only to selected treatment/service jobs where the page supports it. Keep the other shared constraints and the existing byte-based placement/review judgment.
