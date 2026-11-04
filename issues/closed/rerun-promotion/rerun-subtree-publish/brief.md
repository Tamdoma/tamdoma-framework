# Brief: rerun-subtree-publish

## What

A passing re-run of a shared-owned phase publishes its new output. With `<rel>` the handoff's `deliverable_dir` below its promotion root (`deliverables/<category>/<name>`): when the shared root exists with a `promotion.yaml` naming this local root and local `<root>/<rel>` holds output, verification reads the local files, and promotion replaces shared `<root>/<rel>` with the local one, keeping sibling folders and the root `promotion.yaml` with its `consumers`. When `<rel>` is empty the local root takes the shared record and goes through today's first-promotion rename. One predicate in `shared-promotion.ts` decides "local holds output" for both verification and promotion. A record-less or foreign shared root stays refused.

## Why

After new page-speed data, `full-crawl-analysis` (test-audit-technical-seo, analysis route) was re-run into the same `deliverable_dir`. The hook reported a pass, `.spec/shared/` kept the old pack (5,134 findings) and the new pack (6,867) stayed in the workspace until the operator moved it by hand; `technical-seo-fix` reads the shared copy (Tamdoma/tamdoma-framework#541). The same-origin branch of `promoteSharedDeliverableForHandoff` checks obligations against the old shared files and returns `alreadyPromoted` without reading local output, and `validatedPromotionRoots` makes verification read the stale copy too. The same branch also blocks a first run for a second site under an already promoted root.

## Done-criteria

1. A re-run whose handoff writes `<root>/site-b/` with new files, over a shared root holding `site-a/` and an older `site-b/` and a `promotion.yaml` with a `consumers` entry and an origin naming this local root, passes; afterwards shared `site-b/` holds exactly the new files, shared `site-a/` and the `consumers` entry are unchanged, and local holds only the forwarding marker.
2. The same setup where shared has no `site-b/` (first run for a second site) passes and publishes `site-b/`.
3. With `deliverable_dir` equal to the root, a re-run with new files passes; shared holds exactly the new files plus `promotion.yaml` with the old `consumers`; a cut-off after the shared root is fully removed and before the rename completes on recheck with the same result; a cut-off during the shared-root removal that leaves a record-less partial shared root is refused, with the complete local payload and its carried record kept for the operator. (B)
4. A nested re-run cut off after shared `<rel>` is removed and before the rename completes on recheck with shared `<rel>` holding the new files.
5. On a re-run, a required file missing from local `<rel>` but present in the old shared `<rel>` blocks completion; the block does not say the promotion record fails to match. A re-run whose local root holds an entry outside `<rel>`, other than `promotion.yaml` and `promoted-to.txt`, blocks completion naming that entry, and nothing is moved. (C)
6. With a matching shared record and the required shared artifacts present, an absent or empty local `<rel>` takes today's repair path; when `<rel>` is empty, a local root holding only `promotion.yaml` and/or `promoted-to.txt` takes it too, while a nested `<rel>` holding files with those names counts as output. Repair keeps `consumers`. A shared root without a readable record, or whose record names another origin, is refused with both roots kept. (B)
