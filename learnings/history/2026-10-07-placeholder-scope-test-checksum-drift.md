# Generated test hash after schema repair

Date: 2026-10-07
Case: placeholder-binding-scope, review head c1d5e1ce8346202bdc65d56067c7a66df5d635cf.

The schema-version repair updated validate-yaml-frontmatter.test.ts after the last hook manifest generation. Recomputing the generator's hashes found exactly that file mismatched. The schema gate and all 15 targeted tests passed.

The hook-tree manifest has no runtime reader in the inspected hooks or factory-update paths. Runtime checksum utilities read .spec/checksums.json instead. This test-only stored hash was therefore a Nit, with no current enforcement failure established.

Regenerate generated hashes after final edits, including fixture/test edits. Before treating drift as blocking, identify the real consumer and the current consequence. This repeats the mechanism recorded in 2026-09-13-checksums-after-post-generation-edits.md.

Applied 2026-11-17 by 70cb76dfcc: removed .claude/hooks/checksums.json and generate-checksums.ts
