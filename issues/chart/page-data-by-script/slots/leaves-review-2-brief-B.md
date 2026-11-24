# Leaf review brief, slot B (page-data-by-script, after the derivation-inputs pick, 2026-11-24)

You review six leaf drafts as the implementer who will build them, on framework main as it is now (HEAD cd021adb3d). They were reworked today against forks/derivation-inputs.md `## Taken` and forks/before-n3.md `## Taken`. Return disagreements only, each with evidence (path and what it shows) and the concrete consequence if the draft is built as written. No praise, no restating, nothing you already raised in the derivation-inputs exchange unless the draft got it wrong.

Drafts (read whole): /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/leaves/ (ISSUE.md and the six leaf folders: brief.md, design.md `## Leaf architecture`, state.draft.yaml).

Context you may read: /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/forks/derivation-inputs.md, forks/before-n3.md, forks/page-data-design.md, forks/signposts-2026-11-23.md.

Check:
- the new order (walk port, derivation, custom and status, spine re-record, build entry, removal; blocked-by in each state.draft.yaml): does each leaf pass verify on main plus the leaves before it, and does main stay coherent between leaves;
- each pick in derivation-inputs `## Taken` sits in exactly one leaf, and no leaf carries a withdrawn item (body check via Props, generator halt, STATUS_COPY narrowing, rewriteDataFiles change);
- each done-criterion is provable within the leaf's ownership by the cheapest sufficient test, needs no machinery main lacks, and model-facing guidance changes sit only in the paid leaf;
- signpost 5a: tests each leaf makes redundant and must delete.

Reading rule: read process text by named section for the step you answer. Locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. Sections not yet read, content changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges.

Return file: /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/leaves-review-2-B.md

Report step: after writing the return file, run
hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/leaves-review-2-B.md"
