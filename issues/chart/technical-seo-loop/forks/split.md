# Split

## Question

How are the five outcomes handed off?

- 6a (recommended) One epic `technical-seo-loop` with five issues, one leaf each; each issue owns its reports so each closes when its leaf lands: `seo-fix-finalize` (#926), `seo-audit-paths` (#930), `seo-schema-required` (#928), `pagespeed-cause` (#929 #931), `meta-row-change` (#938). No dependencies.
- 6b One issue with five leaves: every report waits for all five leaves.
- 6c Fewer leaves by bundling #926 with #930: two unrelated files in one leaf (C rebuttal 6).

Pitfalls avoided: a report held open by unrelated work (6a, one owner per outcome).

Reply `6a`.

Challenge check: B split pagespeed scripts and text only because of a paid recording that 4a does not take.

## Findings

Merged notes F6; map-rebuttal-C.md 6.

## Taken

A's pick under full autopilot, not operator words: 6a. Reason: signpost 2b (one leaf per shared cause, one owner per outcome); independent outcomes run side by side. Standing dissent: none.
