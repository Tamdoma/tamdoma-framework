# Leaf review B: batch-library-map

Draft reviewed: `brief.md`, `design.md` and `readiness.yaml` under
`/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/f47ceb42-3902-49dd-a17d-8dac87cd9482/scratchpad/leaf/batch-library-selection/batch-library-map/`.
Evidence below was inspected on 2026-11-11. Current HEAD is `8f33da9f14`.

## R1. Criterion 8 promises no handoff writes, but fitting requires them

`brief.md:Done-criteria`, criterion 8 says an oversized library stops the batch
“before any handoff is written.” That is stronger than the existing behavior
and conflicts with preserving the fit machinery.

Evidence: `.claude/skills/_shared/scripts/batch-size-fit.ts:fitSlot` writes
`<temporary stage>/handoff.json` before calling `buildSlotRender` and
`checkFit`. `batch-lane.ts:emitHandoffs` also stages every output handoff before
its shared/candidate size checks. Only after all checks pass does it copy the
staged files into `opts.handoffDirAbs`. Both functions remove their stages in
`finally`.

Write criterion 8 instead:

> An oversized library refuses the batch before any handoff is published to
> the requested handoff directory. Temporary handoffs used for fitting are
> removed. A library on the parent's always set retains the shared-overhead
> refusal `handoff-over-limit batch=shared`. An oversized selected-target
> library is refused by the existing candidate fit, including
> `unit-over-limit` for a singleton candidate.

This preserves the actual publication boundary without requiring a staging
rewrite outside the intended change.

## R2. Define the byte metric consistently

`brief.md:What` and criterion 10 call the figures “library bytes printed.”
`design.md:Literal interfaces` supplies 84,229 for assembly. That number is
source-file bytes, not the bytes of its rendered Library sections. An
implementer following the render-based proof could correctly report a different
number and still appear to miss the specified result.

Evidence: `context-build.ts:buildContext`'s `section` function prints the title,
blank line, trimmed file and terminating newline. I rendered the named schema
handoff today using the design's exact repo-relative command. Result:
150,386 full-render bytes, nine Library sections, 84,671 section bytes excluding
inter-section separators and page fingerprints. The recorded 84,229 is the sum
of the nine original library-file sizes, as the fork's Findings describes.

Write the metric in criterion 10 and Literal interfaces instead:

> Record the sum of the selected library files' UTF-8 byte sizes before and
> after, excluding rendered headers, separators and page fingerprints. This
> is the library-file byte metric used by the listed baseline and expected
> figures. Keep it separate from the whole-render byte comparison in
> criterion 3. State no token figure.

Use “library-file bytes” for the 33,040 and 54,340 figures in the observable
outcome too. This requires no additional measurement system.

## R3. The replay readiness proof incorrectly claims complete cleanup

`readiness.yaml`'s replay proof P4 says the script removed its temporary files
on exit. The current script leaves a third temporary sidecar. This also affects
criterion 7's planned replay invocations.

Evidence: `.claude/skills/_shared/scripts/replay-injection.sh` creates
`INJECTED` and `DECLARED`, installs an EXIT trap removing those two, and later
writes `"$INJECTED.list"` with `tee`. The sidecar is not included in that trap.
I inspected the script today and did not execute it or create more sidecars.

Write the readiness cleanup field instead:

> The script removes INJECTED and DECLARED but currently leaves
> INJECTED.list. Complete cleanup of the recorded probe must be accounted
> for before this readiness record claims no residue.

Add to the owned replay surface's proof cleanup instruction:

> Remove the generated injected-section sidecar as well as the two temporary
> files when the leaf runs its replay proofs.

The script is already an owned surface. This is a concrete cleanup obligation
for the required proofs, not an additional blocking check.

## R4. Keep the deliberate-break test instruction out of the outcome criterion

Criterion 4's final sentence specifies a test mutation and its failing
assertion: put back the old branch and make the universal case's check red.
The behavior portion of criterion 4 is sufficient as the done-criterion.
The mutation remains useful proof guidance in the design.

Evidence: `brief.md:Done-criteria`, criterion 4, and
`design.md:Standing design`, which already requires a deliberate break for
criterion 4. The inspected `context-build.ts:buildContext` old batch branch
loads all six packs, so the proposed break is well-defined.

Write criterion 4 instead:

> A universal-only batch and a quality-criteria-only batch render no rule
> packs. A category-rules batch, including one mixed with another check kind,
> renders all six packs once.

Keep the old-branch mutation and red-test requirement in the design's proof
instructions. This changes neither the required behavior nor its proof.
