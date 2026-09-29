Two points.

1. 1a says product and category pages "keep rendering from `src/data`, which stays their only record, changed through code and Builds." That contradicts the runtime-shape lock: "After import, EmDash is the source of truth, and nothing syncs back" (forks/runtime-shape.md, Taken). The merge should name products and categories as the one recorded exception, so the writer skills and the content-authority update mode know that product edits go to `src/data` and code, not to REST. Without that line, a later product fix has two possible owners.

2. 3a makes each variant a `pages` entry the client edits. The blueprint's pre-deploy validation reads `variant-manifest.json`, which records each route's headline and CTA to detect drift (advertising-landing-page.md:771-773). A client edit to a variant's headline in EmDash makes the manifest stale, so the next Builds run fails validation or the check is dropped. Under 3b variants stay code routes and the manifest stays true. This pitfall belongs under 3a.

Facts checked and agreed: default seed creates `posts` (packages/core/src/seed/default.ts:1-21), seed discovery order (themes/seed-files.mdx:14-19), the islands example (islands-patterns.md:128-144).
