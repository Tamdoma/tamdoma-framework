# Leaf review, chart redirect-continuity, slot C

You are slot C, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. Round: leaf-review exchange, 2026-11-12, under full autopilot. A drafted four leaves in three issues from the Taken sections. Review each draft as the implementer who must build it.

Read:
- Drafts under /home/ivan/Work/infra/tamdoma/framework/issues/chart/redirect-continuity/slots/leaf-drafts/: supplied-url-inventory/ (ISSUE.md, supplied-url-inventory/{brief.md,design.md,readiness.yaml,state.yaml}), reasoned-map/ (same under reasoned-map/), deployed-redirects/ (ISSUE.md, exact-final-urls/ and deployed-redirect-check/, same files).
- Decisions they must match: /home/ivan/Work/infra/tamdoma/framework/issues/chart/redirect-continuity/forks/url-sources.md, map-judgment.md, exact-final-urls.md, deployed-check.md, retention-recrawl.md, sections "## Taken".
- Final-shape check: deployed-check.md "## Taken" ends with a correction (A, leaf drafting) after a finding added under "## Findings" ("Contribution gate" and "Contribution merge in a real run"): the go-live contribution stays and the manifest check in .claude/hooks/tests/extension-verify-gates.test.ts narrows to "target phase exists in at least one attaching blueprint", joining that fork's N4 late item. Check it against the code and say whether you accept it.
- Leaf shape and standing design: /home/ivan/.claude/skills/chart-issues/assets/shapes.md (leaf files) and /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Return, under 50 lines, per leaf: each done-criterion that is unprovable, untestable as written, contradicts a binding decision or the code at HEAD, or misses a binding decision; each place an implementer would have to guess; anything wrong in readiness.yaml (proofs, limits) or state.yaml; then one line on the final-shape correction (accept, or the change you propose). Give evidence (tier, path or URL, date read) and the exact change you propose. "none" is valid per leaf.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/redirect-continuity/slots/leaf-review-C.md, then run:

hc send t3k "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/redirect-continuity/slots/leaf-review-C.md"
