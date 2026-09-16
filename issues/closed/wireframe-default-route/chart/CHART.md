# Chart: wireframe-default-route

## Destination
A default-route `wireframing` handoff validates without pre-existing files the same run produces: the manifest the finalizers read is written by a producer on the default route, and every declared output sits where the validator expects it.

## Forks taken
- [route-producer](forks/route-producer.md): add `prep/compute-template-batches` to the default route as the manifest producer; do not move artifacts or broaden the output contract to pass parity.

## Forks open
- [artifact-containment](forks/artifact-containment.md): output parity (`validate-handoff-schema.ts:297`) skips `outputs_written` in the `context` spec-path family; manifest.yaml and ia-sections.yaml stay in `unit-specs/` (placement settled earlier by closed leaf `issues/closed/wireframe-context-lane/unit-specs-lane`). route-producer is not sufficient alone.

## Fog
None.

## Off route
- Broadening deliverable_dir or the output contract so parity passes: foreclosed by route-producer (expands output authority without creating a producer).
- Changing the validator's provenance model (`validate-handoff-schema.ts:338,:353`): it already models ordered in-phase provenance, no change needed.
- Gate order mismatch (SKILL.md:186 table says traceability before merge, route at :145 lists merge first): folds into the same leaf as a doc/route alignment, not a separate decision.

## Territory map
See INTAKE.md agent findings and /tmp/915ee1dd-chart/map-merged.md (Chart 2), map-rebuttal-B.md R3.

Handed off 2026-09-16
