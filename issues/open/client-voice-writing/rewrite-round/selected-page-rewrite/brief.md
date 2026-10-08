# Brief: selected-page-rewrite

## What
The operator can rewrite a chosen set of website pages in an existing project. Only those pages are written again, and every page downstream reads the new text.

Changes:
- `batch-lane.ts` accepts a declared subset (:90-109). Today the partition must cover every manifest unit, or it fails with `unassigned manifest units`.
- `batch-size-fit.ts` (:83-105) keeps skipping existing files on a create, and writes a selected unit again even when its file exists.
- extract-unit-specs records `outputs_written` provenance (which prep run wrote which spec). `init-manifest.md:19-21` keeps an existing manifest and marks the selection instead of rebuilding it.
- Rewrite inputs are complete. A rewrite item carries every read a create item carries, built by the same code, plus the hero text of sibling pages under the same hub so the rewrite does not repeat them. Fields other leaves add later (`source_paths`, `area_facts[]`) reach rewrites with no extra work.
- A rewrite that changes only the markdown syncs its JSON through the existing apply-change and extraction owners. No second writer of the JSON is added.
- The worker log (write-batch/SKILL.md:72) names each rewritten unit and its inputs.

The real run and its recording use the writer brief and `source_paths` from website-writing-brief. (C)

## Why
#187 and #189 show that fixing a few pages meant a full rerun or hand edits that never reached the rendered site. Without a subset rewrite, every voice or fact fix costs the whole site and the new stance cannot be applied to existing clients.

## Done-criteria
1. A declared subset of 2 units in a 6-unit manifest is written through the real batch lane. The other 4 files stay byte-identical, and the partition check still refuses a dangling or duplicate unit.
2. A create run over the same manifest still skips existing files.
3. Prep provenance names the run that wrote each spec, and a rewrite leaves untouched siblings' specs byte-identical.
4. A rewrite item and a create item for the same unit carry the same reads. The worker log lists the unit's spec, its reads and its sibling hero texts. The rewritten text repeats no sibling hero passage.
5. One real run on a scratch consumer goes from the saved source, through the worker log and extraction, to the rendered values. The new text appears in the extracted JSON and the rendered page, and no untouched page changes.
6. Spine stage 3 subset: the selftest replays a rewrite of one spine page and checks the same four links. The stage joins the blocking spine and its diagnostic stand-in is deleted. (B)

Slow run: the real run in criterion 5 is live. A bug found in another leaf's code is fixed in-branch only when no locked decision, feature or acceptance rule changes, with a fail-first test in the owning code. The final run must come from the final commit.
