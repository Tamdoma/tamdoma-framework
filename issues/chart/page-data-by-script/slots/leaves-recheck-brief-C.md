# Leaf recheck brief, slot C (page-data-by-script, 2026-11-24)

You review three leaf drafts as the implementer who will build them, on framework main as it is now (HEAD cd021adb3d at writing). The drafts were written and reviewed on 2026-11-22 (main 154753429c, 251 commits ago) and corrected today. Return disagreements only, each with evidence (path and what it shows) and the concrete consequence if the draft is built as written. No praise, no restating.

Drafts (read whole):
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/leaves/page-data-derivation/ (brief.md, design.md, readiness.yaml, state.draft.yaml)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/leaves/custom-and-status-page-data/
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/leaves/page-data-build-entry/

Context you may read: /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/forks/page-data-design.md (the taken design and today's charting observation), forks/seed-835.md, forks/seed-837.md, forks/signposts-2026-11-23.md, and INTAKE.md sections "Source: Tamdoma/tamdoma-framework#835" and "#837".

Today's corrections to check:
1. #835: build-entry criterion 3 and 5 now say image-prop-wiring Step 5 and site-media-publisher.ts rewriteDataFiles stop writing page data, and compute-content-batch-assignments.md assigns no unit to a derived page, so no extraction outcome record exists.
2. #837: derivation criterion 5 (no title-only sentence cards; H3 groups stay items).
3. The Buffalo snapshot is copied from Buffalo's working tree, because Buffalo's .spec/ is gitignored.
4. Only these three leaves are handed now. section-reader-walk-port, page-data-spine-rerecord and remove-agent-extraction wait on N3 (operator verification of the Buffalo walk) and go to a later issue that takes #806 and #821. Check that the three leaves leave the framework coherent while the later issue waits, possibly for a long time.

Check, with evidence from main now:
- every file, function, CLI form, script name and test the drafts name still exists and does what the draft assumes (several leaves landed since: review-edit-guards changed check-review-edit.ts, website-at-source and others may touch the same files);
- the intermediate state: after page-data-build-entry lands and before the later issue, a new walk assembles pages with today's dev-assemble-batch guidance and kit reader over derived typed-prop data at the _approved/ path. Does that render every unit, or does it break? Name the reader and the field it needs;
- each done-criterion is provable within the leaf's ownership by the cheapest sufficient test, names no test file or count, and needs no machinery that main lacks;
- signpost 5a (forks/signposts-2026-11-23.md): which existing tests each leaf makes redundant and must delete.

Reading rule: read process text by named section for the step you answer. Locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work (the drafts and the code they change are). Name sections, never line ranges, when citing process text.

Return file: /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/leaves-recheck-C.md

Report step: after writing the return file, run
hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/leaves-recheck-C.md"
