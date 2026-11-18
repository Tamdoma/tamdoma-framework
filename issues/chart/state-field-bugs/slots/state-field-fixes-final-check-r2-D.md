# Final-shape check D: state-field-fixes, round 2

Two problems. The other [r2] lines hold against the code I read (`pageBodySha256`, `parseMarkdownDocument`, `hashOf`, `MANIFEST_SCHEMA_INVALID`, `batch-lane.ts rewrite`, `manifestDirForRecords`, `resolveRepoPath`).

## P1 · Q2 line "They come from the dispatched `work.items[]` entry" conflicts with the evaluator's identity rule

Two comments in .claude/skills/_shared/scripts/unit-outcomes.ts state the rule the line breaks:

- `unitPathOf`: "The manifest unit is the only identity authority (#429/#439) ... handoff fields are never read here."
- `evaluateUnits`: "Unit identity comes from the manifest unit alone; the dispatched item only says which unit_ids this attempt ran."

#439 was the bug where repair units never read as current because a handoff-side path did not match. Reading page path and `evidence_path` from `work.items[]` brings that second source back. `revisionsMatch` later rehashes by the recorded keys and `inputPathsOf(manifestUnit)`, so a handoff path spelled differently from the manifest path gives a record that can never be current.

The line's reason is also weaker than stated. `evaluateAttempt` does not index the passed manifest. It calls `requestManifestFor`, which follows `request_manifest_path` to the request manifest, and `evaluateUnits` builds `manifestUnitIndex` from that. A repairs envelope that carries `request_manifest_path` therefore reaches the units.

Correction: take both paths from the request manifest unit (`path` via `unitPathOf`, `evidence_path` the same way). Add the `work.items[]` source only if the leaf's first test shows a repair envelope with no `request_manifest_path`, and in that case fix the envelope, not the reader.

## P2 · Q2 line "the completion check all call it": the shared parse throws, and a throw fails the whole attempt

`parseMarkdownDocument` (content-weaver-contract.ts) throws `FRONTMATTER_NOT_FOUND` or `FRONTMATTER_NOT_CLOSED` on a page without frontmatter. In the completion path `domainCheck` runs inside `evaluateAttempt`, and skill-completion.ts catches any throw as `unit-outcomes eval error` for the dispatch. One hand-written page would then leave every unit of the batch unrecorded, not one unit unresolved.

Correction: in `domainCheck` an unparseable page or evidence file is a failed check for that unit (`ok: false`, the page in `missing`), the same shape `rendered-review` uses for an unreadable artifact. The leaf's broken-case test should use a page with no frontmatter beside a good unit in the same attempt, and assert the good unit records complete.
