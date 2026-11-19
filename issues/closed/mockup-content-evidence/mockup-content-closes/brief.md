# Brief: mockup-content-closes

## What

A mockup review's `applied_content` closure resolves with both surfaces checked. `resolve` and `verify-closures` take `--content-dir`, the writer folder refine received as `content_path`, with its own containment. For `applied_content`, non-rendered paths read under the content root; rendered paths and every `applied_design` path read under the deliverable root. Observed content is keyed by root and path. On a two-root closure each `present` literal must match under each root. An entry pairing a rendered and a non-rendered path with no `--content-dir` halts naming `--content-dir`. The four blueprints put `content_dir` on the mockup resolve handoff, the Lens handoff schema gains optional `inputs.content_dir`, and connector `resolve.md` and `verify-closures.md` pass it.

## Why

A mockup text annotation cannot close: E4 requires a non-HTML writer path, and resolve refuses any path outside the one mockup deliverable root, while the writer file lives in a sibling tree (Tamdoma/tamdoma-framework#708). The one-replacement-per-annotation part of #708 is owned by mockup-content-syncs-every-string.

## Done-criteria

1. On the refine fixture's sibling `content/` and `deliverable/` layout: resolve and verify-closures close an `applied_content` annotation with both roots; refuse it without `--content-dir`, naming the flag; refuse an evidence path escaping either root; refuse a writer file that lacks the applied text; accept an `applied_design` asset path under the deliverable root. Built-site content and design closures behave as before. Proof: the leaf's own cases in `bun test ./integrations/tests/lens-closure-proof.test.ts ./integrations/tests/lens-verify-closures.test.ts`, red first, with the existing single-root mockup cases moved to the sibling layout.
2. The four blueprints' mockup resolve dispatch, the Lens handoff schema and the connector `resolve` and `verify-closures` steps name `content_dir`, and the leaf states its four known limits. Read by the reviewing seat.
