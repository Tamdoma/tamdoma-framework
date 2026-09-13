# Evidence files that a check needs but nobody makes sure exist

## Question
Hole 1: subroutine evidence named only in prose is invisible to the effective input manifest (resolveEffectiveInputManifest at validate-handoff-schema.ts:1169 reads YAML frontmatter only via subroutine-registry.ts:150); proper-noun-consistency.md:6 names proper_noun_evidence_path with no frontmatter, so it is never required and is absent from skill-dependencies.yaml. Hole 2: validate-handoff-schema.ts:868 treats any required path under outputs.deliverable_dir as a forward path with no existence check, while handoff-schema.md:178 promises the exemption only for an exact earlier in-route file producer.

### Carries
slots/map-merged.md, INTAKE.md.

## Findings
(both) partly closed by the effective manifest; both residuals reproduced by B with pure calls, verified by A. (B) prose inference cannot be a blocking scanner rule; declarations are agent-reviewed, mechanical checks cover schema, reference and admission. (B) no registered producer does not mean impossible input.

## Resolution
Operator 2026-09-13: "4a". Every check declares its evidence files in YAML frontmatter, reviewed per subroutine by an agent, with the scanner confirming only that declared keys resolve; narrow the deliverable_dir existence exemption to the declared destination itself plus exact earlier in-route producers, matching the doc. A missing required input stops dispatch at validation naming the file. Foreclosed: a degraded verdict state; a producer-registry check that treats operator-supplied inputs as errors; prose inference in the scanner.
