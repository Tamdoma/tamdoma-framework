## R1: Registry rewriting is conditional, not universal

The first shared fact says an external registry setting “rewrites tarball URLs whenever bun saves the lock.” B E6 supports that behavior for a public-registry-origin seed, not every lock. B E5 demonstrated the opposite for explicit local-registry tarball URLs: both `NPM_CONFIG_REGISTRY` and `BUN_CONFIG_REGISTRY` overrides left those URLs unchanged while Bun saved changed trust metadata. Project configuration can also cause the rewrite, so “outside committed project config” is not the mechanism itself.

Replace the claim with: “Registry overrides can rewrite public-registry-origin lock entries when Bun saves. The result depends on the seed entries and effective configuration.”

Evidence: better-than-training, real Bun 1.4.3 probes performed 2026-10-21, recorded in this slot's prior registry-env return as E5 and E6. All scratch directories were deleted. The merged notes, Shared facts, read 2026-10-21, omit the demonstrated seed-dependent limitation.

## R2: The CI conclusion exceeds the measured case

“So it cannot fail the #316 CI step” is broader than the evidence. The successful byte-stability probe establishes that this defect can pass that step silently. It does not establish that every affected lock, dependency shape, configuration change or Bun version must pass. B's actual run used Bun 1.4.3, while the incident names 1.4.2.

Replace the claim with: “The demonstrated URL rewrite can pass the CI lockfile check silently. No reproduction currently ties registry overrides to the reported #316 failure.” This supports keeping the registry policy outside this fix without claiming universal behavior.

Evidence: better-than-training, B E7's real two-run Bun 1.4.3 probe, performed 2026-10-21, retained in this slot's prior return. Its CI-like run left the lock byte-identical, including the synthetic override URL. Operator/imported incident evidence: `issues/chart/update-lockfile/INTAKE.md:41`, read 2026-10-21, specifies Bun 1.4.2. Current merged notes, Shared facts and Options O1, read 2026-10-21.
