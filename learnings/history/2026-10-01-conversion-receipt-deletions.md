# Conversion commit receipts must include deletions

## Case

emdash-conversion review B, 2026-10-01, head `63199cb94105b78da90cf3886186d74236930943`: write-profile removes the static `src/pages/about.astro`, but export builds its commit path receipt from existing files only.

## Evidence

- A real conversion of the committed static fixture exited 0 and removed `src/pages/about.astro`.
- `computeWrittenPaths` returned no entry for that path.
- The export completeness test inspected only the after snapshot, so it passed despite the missing deletion.
- The live `commitExactFiles` helper stages and commits only the supplied paths. An omitted deletion leaves the specific static route in the deployed repository, ahead of the CMS catch-all route.

## Learning

Record every repository mutation in receipts used for exact commits, including deleted paths. Verify completeness against the union of before and after paths. Enumerating surviving files cannot prove that a commit contains the full conversion.
