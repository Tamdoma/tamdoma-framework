# Separate tree and manifest renames expose mixed revisions

Case: photo-intake-optimizer, slot B initial review, 2026-10-09. Reviewed head 0eb294a65bd62cac3e8f3ecdd2c587a791d69dd5, base 495ef81382c71efdce5e5c8152909bef77c7bf7b.

Mechanism: staging all outputs before publication does not make multiple live-path renames atomic. Moving the old tree aside, installing the new tree, and then installing its manifest leaves interruption windows with no live tree or a new tree paired with the old manifest. Recovery on the next successful run does not prove uninterrupted availability of the previous completed revision.

Evidence: criterion C3 explicitly required interruption safety. A probe generated a real PNG, completed intake, renamed the source, then ran a temporary optimizer copy with process.exit(77) immediately after the staging-tree rename. The subprocess exited 77. The old map remained published, its mapped output was absent from the live tree, the new derivative was visible, and photos.prev retained the previous tree. The probe was removed. Existing tests passed because they fabricated stale staging and inspected only a successful subsequent rerun. Full evidence is in issues/open/mockup-delivery/media-intake/photo-intake-optimizer/review-B.md, F1.

Learning: assess completed revisions as the whole tree plus manifest. Use one publication switch for that revision and test termination at publication boundaries before running recovery. A successful restart alone cannot establish the previous-revision availability contract.
