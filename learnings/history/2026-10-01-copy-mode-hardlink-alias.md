# Copy modes can create writable aliases to protected originals

Date: 2026-10-01
Case: `info-gathering-business-writes`, initial slot B review.
Reviewed head: `e9aac949fc9e6b13154d72f345c590e607632b59`.

## Evidence

The real registered Bash hook allowed `cp -l` from a client-original file into
the writable business media folder during resolved info-gathering. Actual cp
execution created two paths with the same inode. A second independently approved
ordinary cp overwrote the media path and also changed the protected original.
Neither path contained a symbolic link. Full commands and results are recorded
as F3 in `issues/open/business-data-writes/info-gathering-business-writes/review-B.md`.

## Learning

Permission for a copy must cover its mode as well as source and destination
spellings. Hard-link creation leaves a writable alias to the source, so rejecting
symlink components alone does not preserve source immutability. Verify allowed
copy behavior with the real command, including a later permitted destination
overwrite. A test that substitutes copyFileSync cannot establish cp option safety.

## Repair round 2 evidence

At head `ed03ea30b683daab564e3983e7a36cc6de9bdebb`, a repair treated ln sources
as reads and authorized hard links out of business data. The real registered
Bash hook allowed ln from a client original into website/public, followed by cp
replacement bytes into that public path. Actual execution changed the original
during resolved information-architecture. The prior reviewed head blocked ln.
This is finding F8 in the same review-B.md.

Hard-link creation requires protecting its source inode even when the new link
name is outside the write-restricted tree. Classifying only the destination is
appropriate for an independent copy, but not for an operation that creates a
writable alias.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/961
