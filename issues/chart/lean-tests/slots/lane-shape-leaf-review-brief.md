# Leaf review brief: lean-tests lane-shape drafts (slots B, C, D)

Review the two draft leaves under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/lane-shape-leaves/` (`verify-area-lanes/`, `verify-area-collapse/`: brief.md, design.md `## Binding decisions` lane-shape and merge-gate entries and `## Leaf architecture`, state.yaml). They supersede `issues/open/lean-tests/test-trim/verify-lane-split/` and `verify-collapse/`; compare against those. The decision is `forks/lane-shape.md` `## Taken`.

Answer only, under 350 words:
1. Concrete defects: a done-criterion a leaf cannot pass or check, a criterion that contradicts lane-shape Taken, flaky 1a or wiring Taken, a missing consumer or owner, a wrong dependency. Give the line and the fix.
2. Anything the old briefs required that the new ones dropped by accident.
3. Verdict: hand off, or hand off after named fixes.

Edit no file except `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/lane-shape-leaf-review-<your slot letter>.md`, then run `hc send t4vv "done <your slot letter>: <absolute return path>"`.
