# Leaf review C: disagreements only

## site-design-contract, criterion 2

A dark-only package can pass this leaf and still fail downstream. The design owns the token schema and `generate-satellite-tokens.ts`, but not `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs`. Its `projectTokens` reads `tokens.semantic.colors.light.surface.base` at line 41, with no scheme choice. `design-bootstrap-image-slots/scripts/load-model.mjs:25` calls that loader for the OG surface. The criterion says dark-only passes the save check and token schema. It does not make the shared loader accept it, so the #414 class moves from schema to loader. Add `satellite-tokens.mjs` and its callers to this leaf, or narrow the criterion.

## site-design-contract design, “Open for the plan”, and renderer-package-cutover

The package hash has no owner, so build freshness and review acceptance will keep measuring the old homepage design. The contract leaves open whether `homepageDesignHash` generalises or a new `sitePackageHash` replaces it. Meanwhile `_shared/libraries/build-record.ts:92-95` hashes `variant-assignment.json`, `chrome-plan.json`, and `homepageDesignHash(siteRoot)` into every build record, and `test-audit-satellite-network/scripts/verify-rendered-review.ts:1183-1188` writes acceptance from `homepageDesignHash`. The renderer deletes variant assignment, chrome plan, and the homepage source path. A new site then gets an empty or stale design hash, and a changed site package does not by itself stale acceptance. No leaf accepts `build-record.ts`, its schema, or the acceptance writer. Assign them before the contract freezes manifest version 2.

## renderer-package-cutover, criterion 7

This criterion cannot pass when this leaf finishes. It says no source file outside `renderers/` reads `profiles.json`, `modules.json`, `header-measurements.json`, `variant-assignment.json`, or `chrome-plan.json`. `_shared/libraries/satellite-site-capture.ts:13` imports `loadProfilePool`, and `satellite-site-capture.ts:234-262` reads `variant-assignment.json` to build the capture stub. That file is owned by all-kind-design-review, which is blocked by this leaf. The renderer design only promises to trim `verify-rendered-review.ts` imports “as far as needed to keep the tree compiling.” Either move criterion 7 to the last leaf that removes capture and build-record readers, or give this leaf those files. The current blocked-by order makes the criterion false at leaf completion.

## renderer-package-cutover, criteria 1 and 7

The favicon path still runs through the catalog in a consumer this leaf does not own. The design lists `photo-gate.ts` only as a consumer that calls `commitFavicon`, and its owned surfaces do not include `photo-gate.ts`. But `photo-gate.ts:483-492` plans favicons and `photo-gate.ts:543-555` commits `favicon.png` and `favicon-assignment.json`. Leaving that untouched means a 1.12.0 site still receives a catalog mark before build, even if `site-dist.ts` later derives a dist favicon. The open rasterisation question makes this worse: `.claude/shared/favicon-marks/draw.ts:156-171` draws catalog recipes, not an arbitrary package `mark.svg`. Name the owner and mechanism for disabling catalog planning on package sites and rasterising `mark.svg`, or criteria 1 and 7 cannot both pass.

## renderer-package-cutover, criterion 1

The “box sized before the logo loads” guarantee has no contract input. The contract manifest lists `logo: path`, and contract criterion 4 checks SVG script, handlers, and external references. It does not require a `viewBox`, width, height, or aspect ratio. A valid package can therefore carry a logo with no intrinsic ratio for the renderer to reserve. Either the shared validator must require a usable `viewBox` and the renderer must emit that ratio, or this leaf must say it derives and halts on missing geometry through the one validator. As split, the renderer is asked to guarantee a fact the contract does not supply.

## all-kind-design-review, criterion 2

The criterion asks for proof the leaf is forbidden to produce. It says a planted same-look pair fails variety review and a planted different pair passes. The leaf design then states the reviewer model is not run under B-cost, and only routing, invalidation, and planted handling are proven from a hand-written review output. That proves the script routes a verdict. It does not prove the reviewer catches a look-alike. Split the criterion: script routing and invalidation in this leaf, reviewer catch recorded as unproven until the operator’s live run. Otherwise the leaf must either claim a model result it never ran or fail its own criterion.

## site-design-producer, criterion 1

The criterion drops a binding provenance field. The forks’ Taken section for design-skill requires the vendored copy to record source path, plugin version, and retrieval date. The brief requires only source path and retrieval date, and the design’s provenance file lists source path, author, licence, and retrieval date, again with no plugin version. Add plugin version to both, or the vendored copy cannot be matched to the official plugin copy it was taken from.
