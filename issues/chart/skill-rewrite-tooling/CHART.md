# Chart: skill-rewrite-tooling

## Destination
The code and test repairs the skill-model-rewrite pilot and rollout depend on are on main: two silent readers fail loudly, prose-anchored and size-sensitive tests can no longer pass or fail falsely, a rewrite proof harness compares base and head, and a permission-safe model-run harness runs a skill at a named revision with caps.

## Forks taken
- [Tooling scope](forks/tooling-scope.md) (operator 2026-10-05, skill-model-rewrite round 8 answer 4a): split from skill-model-rewrite and handed off ahead of its K5, K7, K11. Binding decisions are those of skill-model-rewrite's protected-text, contradictions, conservation-proof and leaf-shape forks, copied into each leaf design.
- [Run harness proof](forks/run-harness-proof.md): live launch proof recorded 2026-10-05.
- Rewrite dropped (operator 2026-10-05, skill-model-rewrite "o1"): `rewrite-proof-harness` and `model-run-harness` are dropped with the rewrite and removed from issues/open. The other leaves stay because they fix real tests and readers.

## Open forks

## Fog

## Off route
- The IA output checker stays in skill-model-rewrite. It needs the pilot's C10 fix commit first.
- The design-create-components local verifier stays in skill-model-rewrite as an open fork. Which page field it reads is not decided.
- Silent frontmatter readers (`skill-registry.ts`, `subroutine-registry.ts`, `context-build.ts`, `check-batch-reads.ts`) are a separate seed (skill-model-rewrite protected-text 2a).
- Auditor calibration (skill-model-rewrite leaf-shape 5a) is a pilot acceptance step, not code.

Handed off 2026-10-05
