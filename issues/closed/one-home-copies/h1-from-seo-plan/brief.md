# Brief: h1-from-seo-plan

## What

The SEO plan file (`meta-mapping.md`) becomes the derivation's only meta input. `--meta-mapping <path>` replaces `--meta-lookup <file>` on `dev-build-astro/scripts/build-entry.ts`, `derive-page-data.ts` and `extract-template-family.ts`, each reading the plan with `_shared/libraries/meta-slice/meta-mapping.js` `parseMetaMapping`; no `meta-lookup.json` is written or read, and `shared-data-prepass.md` Step 4 (an agent writing that file from prose) is deleted with the lines that point at it (A,B). Every website build call site and the blueprint steps that run them bind `meta_mapping_path` and pass it (B). With a plan given, every page kind the derivation writes takes its H1 from the plan's `h1` for the route, whether or not the writer page has a `#` line: a composition page's hero heading prop, a status page's `hero.title`, and a secondary (legal) page's content H1, replaced when present and inserted when absent (B,C). The derivation halts naming the route when the plan lacks that route's `h1`, and halts naming the manifest for a write-content manifest given no plan. The writer `#` line stays the H1 only for projects with no SEO plan.

## Why

An SEO plan H1 change never reached 19 built pages because page data took the H1 from the writer page's copy; shipping it cost an SEO run, a copy review run, 19 pages of agent re-extraction and a build, and every gate passed with the old H1s (Tamdoma/tamdoma-framework#832). The SEO plan is the H1's one home (signpost 1a); downstream reads it by script.

## Done-criteria

1. In a fixture project whose `meta-mapping.md` H1 for a route differs from that route's writer `#` line, the build entry command writes page data whose H1 is the `meta-mapping.md` H1, for one family page, one custom page, one status page and one secondary page, and also for one page of each of those kinds with no writer `#` line (B,C).
2. After one H1 row in that `meta-mapping.md` changes, rerunning only the build entry command changes that page's H1 in page data and in the built page, with no writer page, unit spec or extraction step touched (#832 Expected behavior: "A change to it reaches the built page through the build alone, with no copy review or agent re-extraction").
3. A plan that lacks a route's `h1` stops the derivation with a halt naming the route.
4. With no plan given, the derivation takes the H1 from the writer page for a manifest not written by write-content, and halts naming the manifest for a write-content one.
5. No framework file writes or reads `meta-lookup.json`, and `shared-data-prepass.md` no longer has an agent parse the plan; the reviewing seat reads the diff (A,B).
