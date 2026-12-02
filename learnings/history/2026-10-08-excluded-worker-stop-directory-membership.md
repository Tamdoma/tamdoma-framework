# Directory membership during stillness checks

Date: 2026-10-08. Case: excluded-worker-stop, review-B N2.

The stop confirmation enumerates the declared output directory once with
windowTargets, then confirmStill re-stats that fixed file list after its
quiet interval. This detects changes to existing members but cannot notice
a newly created file that was absent from the first enumeration.

Evidence: `.claude/workflow/scripts/stop-excluded-worker.ts` at reviewed
head `125d2431fd2d17b0476d93fab460777be8de7327`; the off-target-write test
modifies an existing notes.txt. The real TaskStop recording proves that
its background Bash is stopped, so it supplies no real source of a late
new-file write. N2 remains a Nit, not a proven runtime defect.

Learning: a file-list stillness check does not establish unchanged
directory membership. Match claims to what is actually sampled. Require
a supported harness stop/completion trace leaving a late new-file producer
before promoting this concern to a blocking finding. The separate force
attestation bypass was repaired without expanding the directory-sampling
implementation.

Applied 2026-12-01 by commit 75915467fa, .claude/workflow/scripts/stop-excluded-worker.ts:82-110: the second sample re-lists the directory and refuses on any membership change
