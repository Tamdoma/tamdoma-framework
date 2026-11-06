# Seat B: publish set map

## System
Stocks: variants folder, `_lens-publish/round-NNN`, mirrored remote upload, `publish.json`, and session round row. Flows: `intendedHtmlFiles` and gallery `--files` independently choose pages; staging copies pages and dependencies (`localAssetRefs` for gallery, `mockupDependencyFiles` for pages); evidence and font gates precede upload with remote prune, ensure-review-link, and state writes. When gallery and stager disagree, mirror pruning removes unstaged pages; hand staging and state writes become the reinforcing workaround outside the skill.

## Material forks
F1. Authority: independently derive pages or record one round set for all consumers? Pick one recorded set, derived once from `intendedHtmlFiles` plus explicit additions, consumed by gallery, staging, gates and `publish.json`. Cost: input/schema and reader changes. Separate `--files` inputs can drift again; an unvalidated record could falsely authorize unreviewed bytes. Preserve round 1 active-set and loop `final.html` defaults, including existing sessions on the next round.
F2. Source and served paths: require copies within variants, or explicit source root plus served relative path? Pick explicit root and served-path mapping for outside pages. Cost: containment, collision and dependency mapping rules. Copies force manual staging; unrestricted roots, `..`, absolute paths, symlinks or duplicate destinations can escape or overwrite content. Relative page assets must resolve to the same served paths, including shared assets and nested CSS dependencies; reject unsatisfiable mappings rather than silently omit files.
F3. Evidence: accept all declared additions by declaration alone, or apply the existing round-specific gate to each page and its dependencies? Pick the latter without weakening existing criteria. Cost: path-aware checks and fixtures. Round 1 must match accepted reviewed hashes; loop currently requires `final.html` and records `review: none`, so do not claim accepted review for loop additions. Missing or extra staged HTML must fail set equality, not merely be recorded as hashes.
F4. Font coverage: keep current directory scan or scan the actual declared staged pages? Pick actual pages plus gallery with existing font rules. Cost: adapt interface and nested page asset-root handling. Current `checkDir` only scans top-level index, final and variant names; arbitrary or nested HTML would evade it. A blanket recursive scan may accidentally broaden checks to non-page HTML assets.
F5. Set lifetime: recompute on each command or persist a round-specific record before generation? Pick a single round record shared throughout the invocation and preserve published hashes in `publish.json`; avoid altering old session records. Cost: failed-round cleanup and consistency handling. Mutable source bytes or record edits between checks and upload can create stale evidence; ensure recorded checked bytes match uploaded staged bytes.

## Practitioner questions and pitfalls
Q1. How are extra page roots and served paths supplied in an existing session, and does the normal handoff producer carry them to publish without requiring session migration?
Q2. What are the exact dependencies and base paths of the reported product/category pages, including CSS imports, font notes, cross-page links and root-absolute URLs? Are there destination collisions with gallery furniture or `final.html`?
Q3. Can restyle's existing gallery `--files` consumer still repaint an already published set after this change? Test round 1 selection, missing planned output, next loop of an existing session, nested pages, collisions, missing/stale evidence, font failure and prune-sensitive exact staged set.
Q4. External operations: `integration lens upload` mirrors and prunes; `ensure-review-link` creates or reuses a link; Step 5 fetches served gallery. Any changed external operation needs a real proof call before handoff, with an operator grant for live upload. Do not fake remote success; if grant is absent, report proof blocked.

## Evidence (read 2026-11-05)
- Operator: `INTAKE.md`, Source operator and #560 observation: full autopilot systems request; reported workaround and expected result are unverified intake.
- Better-than-training, inspected code: `scripts/stage-publish-set.ts`, `intendedHtmlFiles`, `localAssetRefs`, main: loop selects only existing final; page dependencies use `mockupDependencyFiles`; staging replaces the output directory.
- Better-than-training, inspected code: `scripts/generate-gallery.ts`, main and `galleryVariantFiles`: `--files` overrides card list with validated relative HTML paths; default loop derives separately.
- Better-than-training, inspected code: `scripts/check-review-evidence.ts`, main: round 1 checks accepted summary hashes; loop only checks final exists, then hashes staged files and declares no review.
- Better-than-training, inspected code: `_shared/scripts/check-font-delivery.ts`, `checkDir`: only top-level index/final/variant HTML is scanned; note roots are resolved from the scanned directory.
- Better-than-training, inspected process: `subroutines/connectors/publish.md`, Steps 1–6: session scan, gates, mirror/prune, link, identity fetch, and state writes; `data/lens-connector-handoff.schema.json`, inputs forbids unspecified fields and has no extra-page input.
- Practitioner: none consulted. Model-knowledge: path collision and time-of-check risks are engineering inferences, not observed incidents.

## Fog
Actual client files and their evidence were not inspected; exact root mapping, dependencies, and suitability of existing evidence remain unknown. The concrete runtime writer for `publish.json` and compatibility of consumers beyond gallery/restyle need tracing before choosing the record shape.
