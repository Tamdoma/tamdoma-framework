# Effort table, slot A

## Findings
- Every skill is medium today, so on Opus 5.5 "medium everywhere" is the doc default, not a tuned choice.
- The docs name only two firm anchors: low suits simple speed-sensitive subagents, and xhigh/max need a measured gain. Everything else is "sweep on your evals".
- The framework has no eval harness for effort. The nearest real measure is a lifecycle run with per-phase usage and time.
- Rough workload groups by skill name (to verify):
  - Mechanical ops: admin-satellite-* status/help/approve/reject/resume, admin-project-status, dev-cf-*, dev-index-urls, dev-build-redirects, admin-schema-sync. Scripts and fixed steps.
  - Per-unit batch workers: write-batch, dev-extract-batch, dev-assemble-batch, design-compose-batch, design-variant-batch, test-*-batch, arch-template-build-batch, design-shape-extraction-batch.
  - Judgment and creative: design-create-mockup, design-create-design-system, arch-create-ia, arch-create-wireframe, write-content, write-draft-*-copy, write-satellite-content, arch-define-entity.
  - Review and audit: test-audit-*, test-verify, test-content-quality.
  - Framework authoring: meta-create-*, meta-update-skill-subroutines, admin-design-mini-blueprint.

## W1
- A (recommended): medium for every skill, set explicitly. It beats Opus 5 at high per the docs.
- B: high for everything, as a carry-over of "safe" quality. Docs say not to carry settings over, and cost rises.

## W2
- A (recommended): low only for mechanical ops that run scripts or fixed steps, where a wrong call is caught by a script or check. Batch workers stay medium because they write client-facing content.
- B: low for all batch workers too. Biggest savings, but they produce the deliverables.

## W3
- A (recommended): nothing above medium at ship time. high becomes a per-skill change only after a run shows medium failing on that skill. xhigh/max never without a measured gain.
- B: high for judgment, creative, audit and framework-authoring skills from the start. Safer on quality, no evidence it's needed.

## W4
- A (recommended): ship the doc-based table, then record per-phase usage, time and failures on the next real lifecycle runs. A skill moves up or down only with that evidence, recorded next to its pin.
- B: run an effort sweep (low/medium/high) on a fixed sample of skills before shipping. Matches the docs literally, costs a lot and needs a harness that doesn't exist.
