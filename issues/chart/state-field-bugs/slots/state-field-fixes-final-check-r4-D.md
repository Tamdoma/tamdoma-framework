# Final-shape check D: state-field-fixes, round 4

One trap. No [r4] line conflicts with the code or the signposts.

Checked and holding:

- Dropping the completion-side stamp check leaves a stale stamp (body edited after assembly, stamp kept) uncaught by finalize. `verify-network.ts` already catches it: the block that adds `generation_missing` also compares `evidence.generation.body_sha256` and the manifest entry's value to the body hash. So the "name what already catches the failure" reason is true for that case.
- The `unfinishedUnits` refusal agrees with phase close. `coverageMissingUnits` in .claude/workflow/scripts/advance-phase.ts calls the same `unfinishedUnits`, so finalize cannot refuse a manifest that content-writing just closed clean.
- `batch-lane.ts rewrite` takes `--units <id>[,<id>...]` and `selectUnits` refuses only unknown, empty or duplicate ids. It accepts units that sync has set to `pending`.

## P1 · Second halt group (keep-set slugs outside the manifest): the named recovery cannot run when the draft is gone

The line says recovery is `assemble-page.ts <spec> <body>` on each slug. The block being removed in finalize-network.ts `main` already handles the case where that is impossible: it fails `EVIDENCE_UNCOMMITTED ... no body draft at <bodyPath>` when `briefs/<slug>.json` or `bodies/<slug>.body.md` is missing. A retained page from an earlier cycle is the likeliest slug to have no body draft left.

After the leaf, such a slug would get a halt whose recovery command fails on a missing file, and the operator has no next step.

Correction: the halt splits that group by whether both the brief and the body draft exist. For slugs that have them, it prints the `assemble-page.ts` command. For slugs that lack them, it says so and names the only route left: add the slug to the cycle as a unit and rewrite it. The fixture proof for this group needs one case of each.
