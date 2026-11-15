# Brief: rubric-content-pin

## What

Each rendered-review recording binds the rubric it was judged under by the rubric's content id (`rubric_blob`, the git blob id of its bytes), not by a commit. The unit-outcome proof driver writes that id when it records a rendered-review case. The pin check compares the recorded id with the current rubric file's id, without resolving any commit. The four committed rendered-review recordings carry the id of today's rubric.

## Why

#622: all four recordings bind `re_derived.revision` `97d9a9ebb51d`, a commit on no branch. The pin passes only where that dangling object happens to be in the local store and fails in a fresh or shallow clone. Each merge rebase orphans the next commit binding (label-lines needed two re-binds on 2026-11-13). The check only ever compared rubric bytes, which a content id states directly.

## Done-criteria

1. In a fresh `git clone --depth 1` of the leaf head, the rubric pin check passes for all four rendered-review recordings. It also passes in the framework main checkout.
2. Changing one byte of the rubric (`rendered-satellite-review.md`) makes the pin check fail, naming each recording whose `rubric_blob` no longer matches and telling the author to re-derive and update `rubric_blob`. A recording whose `rubric_blob` is wrong or missing also fails.
3. The four recordings (`stub`, `distinct-15`, `photo-carry`, `nav-wrap`) carry `rubric_blob: c3b6e4e18895dad26b9838b61fb03c225b0f9c43`. Their `source_revision` and `re_derived` fields are unchanged.
4. A rendered-review run of the unit-outcome proof driver writes `rubric_blob` into its `evidence.json`, computed from the consumer's rubric bytes immediately before the session launches. The id function is one exported pure function used by both the driver and the pin check. It returns the same id as `git hash-object --no-filters` for the same bytes.
