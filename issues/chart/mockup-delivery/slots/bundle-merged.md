# bundle merged round (A + B)

Sources: slots/bundle-A.md, slots/bundle-B.md. Framework HEAD 09f8b8047, Lens HEAD 84f6433a3, read 2026-10-06.

Evidence (A,B): builders compute photo paths back to shared media (page-builder.md:160-166); assemblers require src under media_path (variant-assembler.md:145-146, page-assembler.md:108-109, whole-skill-page-mockups.md:215, SKILL.md:206); review serves only the mockup dir (review-variants.mjs:203); staging drops outside paths (stage-publish-set.ts:44-60). Lens: 10 MiB per file, 200 files and 50 MiB per batch (lens mockups.ts:17-19; integrations/lens/shared.ts:579-581, 662-666). Stopsol originals ~10 MB. No image tool in package.json (sharp 0.35.4 only transitive) (A).

## Q1 · Photos inside the mockup folder, or served from a mapped outside folder?
- 1a (recommended, A,B) Self-contained: each mockup's photos live under its own folder (assets/), referenced with prefix-safe relative URLs; shared media stays the source with a source path/hash to delivery path/hash map. Review, refine, publish use the delivery copy. Cost: storage and revision ownership.
- 1b (B) A declared, revision-bound outside root with a mount map in review and staging. Cost: every consumer needs the map; a moved or changed source breaks an unchanged HTML file.
Surfaces that must follow (B table): variant/page prep and builders, both assemblers and the inline page flow, rendered review files[], staging and Lens, refine image swaps (materialize hosted replacements), components and compositions (keep photo identity), site build image wiring (image-prop-wiring.md:82-89, 130-137) translates the approved delivery identity to a build asset, or reuses an original only when proven to be the same photo; it never overwrites an approved derivative (B rebuttal 1). media-delivery keeps its own copy ownership and must not overwrite an approved photo.

## Q2 · Prepare photos before the workers build, or fix paths after?
- 2a (recommended, A,B) One prep step stages the declared photo pool before parallel builds (variant-planner.md:198-205 already copies logo and fonts); workers write delivery paths and never write binaries. Direct builds use the same prep entry. Cost: unused candidate photos are copied locally (never uploaded, staging follows references).
- 2b (B) Source inputs are frozen before workers start; workers reference sources; one serial normalizer copies and rewrites after build and before assembly checks, selection admission and review (B rebuttal 2). Cost: rewriting output (Stopsol's raw replaceAll broke on %20 names), output hash differs from worker record.

## Q3 · A photo is bigger than Lens allows (10 MiB). What happens? (held disagreement)
- 3a (B recommends) Copy bytes unchanged; check sizes before review; stop with file, size, limit and the action to supply a smaller version. Cost: the operator resizes by hand and retries; heavy pages for the client.
- 3b (A recommends) Prep makes a smaller delivery copy for oversized photos (recorded recipe, source hash, delivered hash and size), originals untouched; the derivative is what review and the client judge and is the approved input the site build carries forward (B rebuttal 1: source hash alone cannot authorize swapping back to the original; the website copier mirrors originals into public/images/, media-asset-preparation.md:82-98). Cost: adds sharp to package.json; a derivative can lose detail, so review judges it; a recipe change changes reviewed bytes.

Pitfalls avoided (A,B): reference resolution through one provenance map with URL encoding, query/fragment kept, basename collisions detected, CSS and module references included, missing files refused; materialization finishes before review evidence; a failed copy leaves the last admitted revision untouched; sizes checked against MiB with equality allowed; no optimization during upload; video and format list stay with their forks; no Lens simulation added.
