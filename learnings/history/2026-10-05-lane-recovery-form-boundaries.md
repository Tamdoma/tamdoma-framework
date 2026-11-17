# Lane recovery form boundaries

Date: 2026-10-05
Leaf: lane-orphan-check
Reviewed head: d87137bd2fc12512e3b7fe33220b2785f336521a

## Case and evidence

The scanner applies an unescaped pipe bound only to table directives, while laneCandidateCovers applies the same bound unconditionally during orphan target recovery. A temporary paragraph fixture containing Call, a known backticked target, action stage_1, a plain pipe, and the canonical lane sentence returned an orphan row with empty target and args. The blocking orphan finding still fires. Both reviewers classified this as a Nit because no current lane carrier has that shape. Four real carriers with only Invoke changed to Call retain correct target/args and make the CLI exit 1.

## Learning

When reusing forward adjacency for reverse recovery, share the form-specific delimiter bounds as well as the outer window. A delimiter meaningful in one Markdown form should not truncate another form. This remains an unimplemented Nit, not a new requirement for the merged leaf.

Applied 2026-11-17 by 40c6bcadcc: deleted orphan-lane reverse recovery (laneCandidateCovers) from scan-skill-shape.ts
