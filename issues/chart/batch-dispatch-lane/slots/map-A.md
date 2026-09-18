# Map A: batch-dispatch-lane

Destination: a bounded batch dispatched from the standard prep scripts starts, every worker reads the spec it is assigned, its log lands on the log lane, and the pending-log gate clears without hand edits.

## Forks

### F1 Log naming (seed 24)
Evidence: `make-batch-handoffs.sh:90-94` builds `id="$P-r$R-b$bid"` and `log="$l_rel/$id.md"`; the log lane at `validate-spec-path.ts:172` requires `[YYYY-MM-DD]-[task].md`. The usage comment (line 12) shows a prefix that starts with a timestamp, so the lane holds only when callers follow the example.
Options: (a) the script prefixes the run date itself and validates the resulting path against the lane before writing any handoff, exit 1 with the offending path otherwise; (b) the script only validates the prefix and fails fast, callers fix their prefix. Recommend (a): the handoff id can keep the caller's prefix, the log basename becomes `<date>-<id>.md`, and validation runs in the script so no worker ever starts with a bad path. Pitfall: the id and the log basename diverge; keep the id inside the basename so the log is still findable from the handoff.

### F2 spec_path per work item (seed 26)
Evidence: `write-batch/SKILL.md:57` instructs "Read every work.items[].spec_path"; the script emits `unit_id, unit_type, path, route, title, batch_id, batch_sequence, output_path` and no spec_path. `init-manifest.md:10-12` takes `spec_path` (the unit-specs dir) as an input, and `extract-unit-specs.md:18` writes `unit-specs/<unit_id>.yaml`. Options: (a) manifest `units[]` rows carry `spec_path` written by the prep that writes the spec, and the script passes it through verbatim, failing when a non-review unit lacks it; (b) the script derives `<manifest spec_dir>/<unit_id>.yaml` from a new top-level manifest key. Recommend (a): the writer of the spec names its path, no convention to keep in sync, and the other three batch families (wireframe, mockup, composition) that have no spec file are unaffected. Pitfall: those families' manifests must not be forced to carry the field; make it required only when the batch skill's units read a spec.

### F3 allowed-tools on startup lines (seed 27)
Evidence: three batch SKILL.md files declare `allowed-tools: [Read, Write]` (line 9) and run `!\`bun … inject-context.ts\`` (write-batch:50). Parents that dispatch fine declare Bash (`arch-create-ia:15`, `test-verify:18`, `write-content:12`). The worker rule at write-batch:55 forbids reads outside work.items, which is why Bash was left out. Options: (a) add Bash to the three declarations and keep the read boundary as a prose rule, plus a shape test that any SKILL.md with a `!` startup line declares Bash; (b) move injection out of the startup line so the fork needs no Bash. Recommend (a): (b) has no other injection point in a forked skill. Pitfall: granting Bash to a worker widens what it can do; the boundary rule stays prose either way, so the test is the durable part.

### F4 Pending log entries that cannot clear (seed 25)
Evidence: `pretool-skill.ts:65-80` only rejects a DONE log collision; `posttool-read.ts:51-53` returns false for a bounded read when `splitFrontmatter` is null. Case 1 disappears when F1 validates the lane at prep, but any handoff written by hand can still carry a bad path. Options: (a) pretool-skill validates `outputs.log_path` against the spec-path lane before dispatch and blocks with the lane pattern, so no pending entry is ever registered for an unwritable path; and batch logs carry frontmatter like every other log so the existing clear rule applies; (b) add an operator command to drop stale entries. Recommend (a) and reject (b): a drop command is the hand edit the gate exists to prevent. Pitfall: the harness may skip a repeated Read and never fire PostToolUse; that is outside the hooks and needs no change once frontmatter-less logs stop existing.

## Pitfalls
- The manifest contract is shared by six prep subroutines (wireframe, components, compositions, mockup, dev-build-astro, write-content); a field made required for all breaks four of them.
- A shape test for allowed-tools must read the SKILL.md startup lines, which is new territory for scan-skill-shape.

## Off route
- Reporter's seed 29 (legal source fields) does not exist on main; not charted.
- The harness's skipped-repeat-Read behavior.
