# Surgical checksum update on a drifted base

## Case

bash-scan-spans (merge 2026-09-26). Plan D5 said regenerate
`.claude/hooks/checksums.json` via `generate-checksums.ts` as the last write.
The committed base file was already stale for 16 entries drifted on upstream
main, so a full regen diff touched 19 lines, committing 16 changes owned by
other leaves.

## Evidence

Implementer switched to a surgical update of only the 3 leaf entries
(`browser-policy.ts`, `classify-spec-bash-mutation.ts`, new test file) using
the generator's own exported `generateChecksum`. Review A verified all 3
entries sha256-match the file contents while `_generated`, `_version` and
every other entry stayed byte-identical.

## Learning

When a pinned-integrity file is stale for reasons outside the leaf, regenerate
only the leaf's own entries. A blanket regen bundles foreign drift into the
diff and either misattributes it or blocks the leaf. The existing lesson
"checksums-after-post-generation-edits" covers staleness created inside the
leaf; this covers staleness inherited from the base.

Applied 2026-11-17 by 70cb76dfcc: removed the hooks checksums manifest and its generator
