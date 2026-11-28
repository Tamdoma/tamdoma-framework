# Split

## Question

How are the thirteen reports handed off?

- 6a (recommended) Epic `emdash-launch-fleet`, five issues of one leaf each, no dependencies: `r2-list-cursor` (#891), `fleet-app-root` (#892 #895 #906 #907), `gate-token-proof` (#901 #902 #903 #904), `launch-doc-rules` (#899 #911), `first-boot-acceptance` (#908 #909).
- 6b Four leaves with #899 #911 inside first-boot-acceptance: main stays red until the two largest changes pass review (B D4, C).
- 6c B's nine leaves: more seats for the same outcomes.

Pitfalls avoided: red main held by unrelated work; file overlap treated as a dependency.

Reply `6a`.

## Findings

map-merged.md split; map-rebuttal-B.md D4; map-rebuttal-C.md split.

## Taken

A's pick under full autopilot, not operator words: 6a. Reason: signpost 9a (the red test lands first) and one owner per outcome. Standing dissent: none.
