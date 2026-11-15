# Brief: parity-test-fold

## What

Delete the old-copy comparison test "assembled pages and evidence drafts are byte-identical to the pre-extraction assembler" in `.claude/workspaces/seo/satellite-network/test/body-binding.test.ts` (it checks out commit `c13538d8c` into a temporary worktree and compares page bytes), with the helpers only it uses (`parityInputs`, `writeParityContent`, `writeParityPage`). Before deleting, show that three planted defects each turn a named current test red: a wrong written body or body hash, wrong swap bytes or the old URL back, and a wrong client link placement or target. Where a current test computes its expected result with the code under test (`expectedFinalBody` calls the production link injector), that test first gets an independently written expected result.

## Why

The test proved one past extraction changed nothing. Today any intended change to page output turns it red, it needs an old commit and a temporary worktree, and it timed out once at 61 s against a 60 s limit. The operator chose to fold and delete it (forks/named-removals.md Taken 6a). It also fails in every consumer repo, which lacks commit `c13538d8c` (Tamdoma/tamdoma-framework#626).

## Done-criteria

1. Each of three planted defects in the page assembler turns a named current test red and the test is green again after the plant is removed: (a) a wrong written body or body hash, (b) wrong swap bytes or the old URL restored, (c) a wrong client link placement or target. The implementation report names the plant, the red test and its output for each.
2. The current test that covers (c), "body-position client link replaces the sentinel and stays judged", checks an expected body written by hand, independently of the production link injector. (D)
3. The old-copy comparison test and the helpers used only by it are gone, and `test:satellite-network` no longer creates a git worktree or reads commit `c13538d8c`; the real-assemble acceptance test "the check accepts the page the real assemble just wrote" stays.
