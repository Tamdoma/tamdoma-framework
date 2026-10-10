# Brief: section-content-authority

## What
Each composition section states its content authority explicitly and every reader reads it the same way:
- `content_source` (custom) and `content_mapping` (template) take one writer section ID or an ordered nonempty list.
- A props-only marker is a third exclusive branch beside `dataSource`.
- One shared normalizer turns every declaration into one union (writer sources, props-only, canonical). Every reader uses it.
- A props-only section gets a normal component entry, and Gate 8 Props validation covers it.
- Every local writer or props-only section gets a stable consumer ID, unique per page or template. Extraction, coverage, vocabulary and assembly store and read by it.

## Why
#139, #153, #154, #157: a section fed by two writer sections, or by props alone, cannot be declared today. Readers each parse the declaration their own way, and data keys move when sources change. Builds halt or drop content that the approved composition shows.

## Done-criteria
1. A component declared with two writer sources renders both bodies in the listed order, and reversing the list flips them.
2. An unknown source ID, a duplicate source ID, an empty list and a declaration mixing writer and canonical sources each fail composition validation with a named error.
3. Removing a section's assignment makes the orphan check report that section.
4. A props-only stats band beside a real writer consumer counts as zero consumers, so the writer source keeps exactly one consumer. A props-only stats entry with an empty payload fails Props validation, which names the missing item fields or count.
5. A writer section with an override stays a writer consumer. A combined consumer that shares a source with another consumer needs a resolved slice binding, and an ambiguous slice is reported before projection. Two instances of one component on one page keep distinct consumer IDs. A stale vocabulary mapping fails.
6. A conditional combined section with one source present and one missing reports a named problem and is never silently skipped.
7. Existing compositions with simple section keys pass unchanged, and those keys are their consumer IDs.
8. Rules 13 and 19, Gate 11, the orphan check, vocabulary emission, composition-slot-audit, extraction, coverage and assembly return the same verdict for the same declaration. composition-slot-audit reports a missing source and a conflicting source as different findings.
9. The normalizer stage (3) runs in the composition spine (`bun run hooks:selftest`). This leaf creates the spine test if no earlier leaf has. (B)
10. One real dev-assemble-batch worker run on the fixture family, given entries keyed by consumer ID under the changed input contract, writes pages that place each entry in its declared section. It is recorded through `launchSkillSession` with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort (Sonnet 5.5), and replayed as spine stage 10. A page-data join without the worker does not meet this criterion. (B)
