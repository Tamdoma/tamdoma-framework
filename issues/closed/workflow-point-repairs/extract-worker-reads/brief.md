# Brief: extract-worker-reads

## What
`compute-content-batch-assignments` Step 4.5 writes `context_paths` on each manifest unit:
- the page's composition map (`custom/<slug>.json` for CUSTOM, `templates/<family>.json` for a family, none for SECONDARY)
- `src/data/shared/meta-lookup.json`

`batch-lane.ts create` carries `context_paths` into `work.items`.

dev-extract-batch declares these reads:
- `reads.create: [spec_path, context_paths]`
- `reads.review: [spec_path, path, context_paths]`
- `reads.repair: [spec_path, path, context_paths]`

Its Turn 1 reads them. `check-batch-reads` validates that every declared read exists before dispatch.

The design extends the existing declared-read mechanism (L07). It does not grant open reads.

Outcome: each extraction worker reads the composition structure and the SEO meta it needs.

## Why
#156: dev-extract-batch workers may read only `spec_path` and `path`. But `phases/content-extraction` requires the page composition (section keys, component IDs, props, conditional sections, `merged_sources`) and `meta-lookup.json` (`meta.title`/`meta.description`). Batched extraction of CUSTOM pages runs without its composition, and every page misses the meta lookup.

## Done-criteria
1. `data-extraction-prep` on a fixture site with CUSTOM, family and SECONDARY pages writes manifest units whose `context_paths` name:
   - each CUSTOM page's composition
   - the family template map for the family representative
   - no composition for SECONDARY
   - `meta-lookup.json` on every unit

   `batch-lane.ts create` emits those paths in `work.items`.
2. `check-batch-reads` refuses a create, review or repair handoff whose declared `context_paths` entry is missing on disk, and it names the path. A manifest unit without `context_paths` fails `create` with a named error. The test fails first.
3. One real dev-extract-batch worker run on one CUSTOM unit, using the rendered handoff, writes page data whose component IDs and section keys match its composition and whose `meta` matches `meta-lookup.json`. It uses `launchSkillSession` with `skipPermissions: false` in the trusted consumer `.temp/proof-34b/consumer` rebuilt from the leaf commit, with the worker child on Sonnet 5.5, the launch mode proven in the 2.1.292 launcher proof (verifier-boundaries chart) (B). The report records the model, date, capture command and output. This proves the declared reads reach a real worker.
