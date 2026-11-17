# Mutation classifiers must preserve read-only source operands

Date: 2026-10-01
Case: info-gathering-business-writes, slot B repair re-check, finding F7.
Repair head: `85a9898dddd1e567bfa3a8acb812c9e4f4e55e12`.

## Evidence

A repair added install command handling that treated every positional operand as
a mutation target. The registered Bash hook then blocked an asset export from
read-only client material into website/public. The prior classifier allowed the
same request. Actual install execution on disposable files left the source bytes
unchanged and created an independent destination inode. Commands and verification
are in the leaf's review-B.md repair-round section.

## Learning

A path operand is not necessarily a mutation target. Classify each command's
source and destination roles before applying write permission, and verify both
blocked writes and permitted source-only reads. Blocking every referenced path
can silently turn a write restriction into a read restriction.

Applied 2026-11-17 by 79465165dc: removed the Bash enforcement surface, including classify-spec-bash-mutation.ts
