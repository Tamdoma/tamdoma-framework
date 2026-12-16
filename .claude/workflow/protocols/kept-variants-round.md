# Kept Variants Round

## Scope

Use these steps when, after a Lens review, the client keeps several mockup variants instead of picking one. All steps run while the `lens-client-review` checkpoint waits. The walk to a single pick is unchanged.

## Steps

1. **Keep the named variants.** The operator says which variants stay. Each kept path must match the active round's published path and hash, as a pick does. Run `select-mockup.ts select` with those paths and the operator's words, for example `bun .claude/workflow/scripts/select-mockup.ts select variant-01-a.html variant-03-a.html --variants-dir "<variants_dir>" --words "<verbatim>"`. Several paths are allowed only while variants are what the client is looking at, not after a refined page was published. The others retire, and no pick is recorded.
2. **Pull the comments**, as today, through `route: pull`.
3. **Sort the open comments on pages the active round published.** The pull also returns closed comments and comments on other pages of the project. Leave those alone. Sort the rest: on a kept variant, one repair item for that variant; for all variants, one item on each kept variant; on a dropped variant, close by operator reason; an id already in an earlier round's snapshot, to the operator; unclear, or two kept variants wanting different wording of one text, to the operator before any edit.
4. **Apply wording changes to the shared writer page first**, through the writer's existing apply-change route with an objective, since there is no manifest. The objective gives the exact new text. When the words are the client's own, it says so and gives the comment id and date, so the writer marks them approved as it does after a refine. Read the new text back from the writer page and make it an item on every kept variant. There are no separate copies of the text per variant.
5. **Repair the kept variants from `functional` findings.** With items to apply, write each item as a `functional` finding with a fail verdict and the accepted audit's handoff id, in its own files in `_variant-review/` beside the accepted audit's (`client-findings.json` and `client-repairs.json`). The audit's own findings, repairs and summary stay untouched. Run `gate-repairs.ts emit` and `batch-lane.ts repair` with `design-variant-batch`. Each item names the comment id, the concrete target and the change, because the worker does not see the snapshot. With no change to make, skip the repair.
6. **Run the content check, then the audit.** Always, also after a drop with no changes, run the content check with the original `mockups-prep` handoff as `phase_handoff_path`, then the audit. Both still run because the live set changed.
7. **Close the handled comments by operator reason** (the `resolve` step with `--operator-reason`, confirmed by the operator), before the next publish.
8. **Publish the next round through the normal route.** The next publish holds exactly the kept variants, and it requires an accepted review of their current bytes.

A comment already in an earlier round's snapshot and still open is never applied again by itself. It goes to the operator, also in the refine pass after the pick.
