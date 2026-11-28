# Facts final check: slot C

One disagreement. The universal re-pick itself I accept: the intake's expected behavior says "landable on every page of that site" verbatim, and `page-brief.ts` (line 121) copies every fact into every direction-carrying brief, so universal matches the mandate's letter. The correction is internally consistent and no criterion conflicts with the signpost locks.

## D1-facts: "every planned page" is undefined, and the natural reading misses the pending `new_article` pages that also receive the facts

The brief's stated result is: refuse "unless every planned page of that site may carry every proper noun in it (each brief receives every required fact)". The parenthetical is the binding constraint: the checked page set must equal the briefed page set. On main those sets are not the sitemap.

Evidence: `prepare-briefs.ts` writes briefs for pending `new_article` ideas that network-plan has not yet appended to the sitemap — the keep-set comment at lines 352 to 357 says exactly that, and lines 430 to 446 resolve the slug from `entry.planned_slug ?? idea.slug` for idea-driven units. `page-brief.ts:pageBrief` attaches the `direction` block (with `required_facts`) whenever the kind is not `dilutor_choice` and direction exists, with no sitemap-membership condition, so these pages receive every fact and their writers face the same assembly rejection. Their per-page allowlists differ from sitemap pages' because they carry their own title entities and topic-fact publishers, and theirs are exactly the extras the check cannot assume.

The draft's Leaf architecture enumerates inputs (providers.json, persona, sitemap, topic facts, citations, dilutors) but never defines which pages are checked, and the "Open for the plan" item frames input loading as reuse of a `prepare-briefs` helper without saying the helper must cover the update-cycle page set. If the plan enumerates `sitemap.pages` — the obvious reading of "planned pages", and what the loaded input list implies — a fact passes whenever its nouns are covered across all sitemap pages, including through per-page extras the unenumerated new-article page does not share, and the batch for that page hits the same `unknown_proper_noun` rejection #876 reports.

Consequence is bounded but real: the false-pass window is narrow (the noun must be covered on every sitemap page yet absent on the pending page), so this does not reproduce #876's region-name shape, but it leaves the mandate's letter unmet for exactly the pages the parenthetical names.

Exact correction: state in the binding mechanisms that the checked page set is the same set `prepare-briefs` writes briefs for — sitemap pages plus live pending `new_article` slugs — and have criterion 1 or 2 include one fixture pending `new_article` page whose allowlist differs from the sitemap pages'.
