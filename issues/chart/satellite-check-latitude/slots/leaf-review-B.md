# Seat B leaf review

## declared-pair-parse

No disagreement.

## renderer-pair-release

- F1 draft line: `design.md`, Owned surfaces, lists `scripts/render-sites.ts` (`RENDERER_VERSION`) and the new frozen directory, but omits the source `dev-render-satellite/modules.json`. Its Consumers section leaves version selection open for planning.
  Correction: explicitly include the source `modules.json` version field in ownership and require it to match the new renderer version before freezing. This is already a necessary release change, not an optional discovery. Otherwise the new frozen directory contains a module table declaring 1.11.0 and cannot satisfy criterion 1.
  Evidence [better-than-training]: `.claude/skills/dev-render-satellite/modules.json:2` declares 1.11.0. `scripts/freeze-renderer.ts`, `main`, copies that file unchanged into the new version directory. `scripts/variant-assignment.ts`, `loadVariantModuleTable` (:124–127), halts `RENDERER_MODULES_MALFORMED` when the file's version differs from the requested version. `seededAssignment` consumes that loader.

## content-length-caps

- F2 draft line: `design.md`, Owned surfaces, names two scripts, instructions and tests, but excludes `write-satellite-content/data/`. `brief.md` criteria 1 and 2 require successful assembly for descriptions over 180 characters and two marked disclaimer sentences.
  Correction: add `data/page-frontmatter.schema.json` and `data/page-evidence.schema.json` to ownership. Remove `properties.meta_description.maxLength` from both and `properties.disclaimer_sentences.maxItems` from the evidence schema, retaining required fields, types, minimum lengths and the disclaimer hash dependency. Include the schema tests in the acceptance proof. Without these changes both criteria remain unfulfillable even after removing the script findings.
  Evidence [better-than-training]: `.claude/skills/write-satellite-content/data/page-frontmatter.schema.json`, `properties.meta_description`, has `maxLength: 180`. `data/page-evidence.schema.json` has the same maximum and `disclaimer_sentences.maxItems: 1`. `scripts/assemble-page.ts`, `main`, compiles these schemas at :71–75 and rejects final frontmatter at :656–657 and evidence at :672–673 with `FRONTMATTER_SCHEMA_INVALID` or `EVIDENCE_SCHEMA_INVALID`. `test/content-batch-schemas.test.ts`, test “page-evidence schema gates disclaimer_sentences on disclaimer_body_sha256”, also pins rejection of two sentences and needs its count expectation updated while preserving the hash requirement.
