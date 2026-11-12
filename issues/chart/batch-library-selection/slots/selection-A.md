# Notes A: fork selection

Slot A, 2026-11-11, HEAD `a791482f02`.

## Q1. Source of the list

- Pick 1a. One list for one fact. It restores the operator's lock L1 ("the single subroutine-to-libraries map") and the fix is a deletion: the batch branch in `buildContext`, the `batch.libraries` key in six worker skills and in the `Frontmatter` type, the repeated branch in `replay-injection.sh`. Cost: the parent map has to be right, because both paths now read it.
- Reject 1b: it keeps two sources and adds a registry per worker. `batch.units` and `batch.repairs` already turn work into parent subroutines.
- Reject 1c: the two lists already disagree four times and nothing compares them.
- Evidence: better-than-training, `.claude/skills/_shared/scripts/context-build.ts` `buildContext`, read 2026-11-11. Operator, `issues/closed/skill-lane-rebuild/skill-injection/injector-and-routes/design.md`, read 2026-11-11.
- Pitfall: a new worker skill written from old guidance brings the key back. Removed by deleting the key from the type and from every authoring text that shows it (lesson 2026-09-18).
- Pitfall: a subroutine with no parent entry prints no library, silently. That is today's behavior for design-compose-batch and write-satellite-batch, and equals their empty lists.

## Q2. Which list wins

- Pick 2a. For subroutines only batch workers run, today's worker text is the tested one: the recordings and every real site were built with it. Moving it into the parent map changes no run. Cost: the parent entry for `phases/page-assembly` grows by two files that nobody else reads.
- Reject 2b: it drops the fidelity library the assemble worker's own Work section requires, drops prohibitions against L3, and adds 8,469 bytes to extraction. It also ages nine recordings.
- Reject 2c: it keeps 33,040 unused bytes on two of three check workers and would need the check entries to grow, which changes the non-batch default route's meaning for no gain.
- What changes under 2a: check workers for `universal` and `quality-criteria` lose six rule packs neither subroutine names. A site-annotations repair batch gets the set the non-batch `site-annotations` route already runs with, unless its units also carry `unit_type: page`, in which case the union keeps today's text.
- Evidence: free renders 2026-11-11 with `inject-context.ts --render meta-batch-slot-1` against `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/handoff.json` (9 library sections, 150,386 bytes) and `.claude/hooks/tests/fixtures/writer-proof/recordings/extract/handoff.json` (2 library sections, 80,286 bytes). Routes of dev-build-astro read from its frontmatter.
- Pitfall: a recording goes stale without anyone noticing. Removed by a done-criterion: the rendered text for the recorded assemble and extract handoffs is byte-identical before and after.
- Pitfall: the coverage file for the parent map goes stale. Removed by regenerating it in the leaf; `scan-context-loading.ts --check` passes today.

## Q3. Category-rules packs

- Pick 3a. One pack by category needs the category in the handoff at render time, and it is not carried there. Making the entry empty (3b) changes the non-batch default route too and rests on the worker reading a library path, which the batch Work rules forbid for assemble workers and may forbid here. Cost of 3a: one check worker in three keeps 33,040 bytes.
- Reject 3b for now: it is a second, model-facing change with no free proof.

## Q4. Proof and measurement

- Pick 4a. The behavior that changes is which sections are printed, and a render shows that exactly. The saving is recorded in bytes per worker kind from the same renders. Cost: no billed-token figure and no live proof that a check worker without rule packs behaves the same.
- Reject 4b: the two check subroutines never name a rule pack, so the paid run would test that unrelated text was not helping by accident. Recovery if it was: add the pack back to one parent entry.
- Evidence: `test-audit-deliverable/subroutines/checks/universal.md` and `checks/quality-criteria.md`, Process sections, read 2026-11-11. standing-design: cheapest sufficient test.

## A question the fork does not ask

- Whether the chart is worth a leaf at all. The saving is two check workers per audit and some repair batches. The assemble worker's 84,229 bytes stay. The case for the leaf is the deleted second list.
