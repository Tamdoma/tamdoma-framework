# recording notes, slot A (2026-11-14)

## Q1 rewrite case

- Pick: re-record the rewrite case once with the new walk (writer sync, then a write-review-copy session with `unit_ids`, then extraction) through `capture-website.ts --case rewrite`, after the leaf changes the driver to dispatch the review. Reason: the writer's model-facing input changed (write-batch rule removed, handoff loses `sibling_heroes`) and the walk gains a model session; a hand edit cannot produce a review session, and comparing minus the key leaves c4 asserting a removed part (signpost 3a). Cost: about USD 3 to 4 (recorded 2.93 for six sessions plus one opus medium review), about 12 minutes; run limit 2 invocations.
- Rejected: hand-edit (no review session exists to edit; standing design forbids patching), compare minus the key (keeps a recording of a walk that no longer exists).
- Pitfalls: the capture fails late; removed by running `bun test ./.claude/hooks/tests/website-rewrite.test.ts` and the batch-lane tests free first. c4 sibling assertions go; a new assertion reads the review log and the untouched-page hashes.

## Q2 other website review recordings

- Pick: no re-record; the leaf states why each stays valid. The selection text applies only with `unit_ids`, absent from all six handoffs. The precedence sentence covers cross-page repeats of required passages only; a second statement of a fact on the same page stays a repeat (the recorded ecommerce/good review removed a pantry-pack Features list repeating the page's own sale quantity, which must stay allowed). The leaf reads each recorded review log and lists any edit that removed the only statement of a required passage across pages; none found means the recordings stay; any found means that case re-records inside the same grant.
- Rejected: re-record all six (about 6 more opus sessions for a sentence that does not change their recorded edits).

## Q3 c2

- Pick: c2 asserts that a real writer `create` on the recorded final state emits exactly the selected units whose pages the recorded review log lists as edited, and nothing else. Reason: states the known stale-record limit as a fact the test pins, instead of dropping the check.
- Rejected: drop c2 (loses the untouched-pages-stay-current proof); record the create check before the review (the recorded artifacts are the final state).
