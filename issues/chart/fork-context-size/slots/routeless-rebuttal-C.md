# Routeless rebuttal: slot C

2026-10-04, HEAD 89714d0ae. Disagreements only. Read routeless-merged.md, routeless-A.md, routeless-B.md.

## Withdrawn (B is right)

- W4: I drop "may also need whole-skill-crawl". `prep/redirect-inventory.md:23-31` runs one command that does the pull itself. Route is `prep/redirect-inventory` alone, 6.4K.
- W6: I drop "unsure". `test-audit-design-impeccable/subroutines/phases/whole-skill-default.md:48-50` sends `composition-maps-impeccable-audit` to `composition-slot-audit.md`. B's separate `composition-slots` route is correct, with the log and prose fixes B names.

## Y1 Prevention home

Disagree with B's home as stated, and I amend mine.

- B's `runBlueprintCoverageChecks` has the right coverage: `discoverBlueprints` finds every blueprint, where my test file lists 6 of 12 by hand (`blueprint-phase-split.test.ts:22-29`).
- But `contracts:verify` is not part of `hooks:verify`. `package.json:164` runs typecheck, selftest, parity, verify-libraries, verify-mojibake and image-prop-wiring. `contracts:verify` is a separate script (`package.json:10`). The project CLAUDE.md names `hooks:verify` as full verification, and the chart destination asks for a check that catches a regression. A check outside that command will be skipped.
- Resolution: put the rule in the `contracts-verify.ts` blueprint coverage function (B), and assert it from `hooks/tests/contracts-verify.test.ts`, which already exists and runs in `hooks:selftest`. One rule, B's coverage, inside `hooks:verify`. A new assertion in `blueprint-phase-split.test.ts` is then not needed. Its hand-kept list should not become the owner.

## Y2 Runtime fallback

I hold that the fallback must go, and I correct where.

- The fallback is in three places, not one: `inject-context.ts:109`, `subroutine-registry.ts:160-162` (`routeOverride ?? phase?.route ?? 'default'`), and `validate-log-route.ts`. `handoff-schema.md:162` documents it as intended ("a phase without `route:` resolves the `default` route").
- A commit check alone leaves the fallback live for anything the check does not see: a consumer repo's own blueprint or extension, or a state file composed from a stale definition. The failure there is silent, which is the property this chart exists to remove.
- Better home than my earlier injector line: `resolveRouteEntries` is called by the handoff validator at `validate-handoff-schema.ts:1375`, which runs in pretool before the fork starts. Refuse there when the handoff is blueprint mode, the skill has `routes:`, and neither the handoff nor the phase names a route. The operator sees a named validation error, not a host abort message. The injector and the log validator then follow the same resolver. This also settles B's inconsistency point (unknown route gives empty entries in the registry and an error in the injector).
- A's "explicit `route: default` stays allowed" is compatible. I agree with it.

## Y3 W1 route set

Disagree with all three sets, mine included. None is supported by evidence, because the question is wrong: it assumes the component-build phase only builds components.

Evidence, new this round. I listed every dev-build-astro subroutine against every non-default route and both batch unit maps. These reach a fork in a blueprint run only through the whole default:

`phases/font-setup`, `phases/plugin-dependency-setup`, `phases/component-library-analysis`, `phases/mockup-analysis`, `phases/component-build`, `phases/media-asset-integration`, `phases/image-prop-wiring`, `phases/team-data-integration`, `phases/verification-gates`, `phases/build-verify`.

Plus the sections with no subroutine at all (C L1): Setup, Tailwind setup, Content Collections, Layouts, Islands, Fidelity check.

So today the routeless component-build phase is the only place a blueprint run is told to set up fonts, install plugins, build layouts and islands, wire image props, run the verification gates and run the build. Some of that may be repeated inside `finalize/page-assembly-finalize` (84.8K) or `finalize/content-extraction-finalize`. I did not check, and neither A nor B cites it.

- A's set (component-build alone, 79K) drops plugin setup, which the whole default marks blocking before page assembly (`whole-skill-default.md:846`), as B says.
- B's set (90.8K) and both of mine (88.9K, 131.6K) still drop some of the list above. All of A, B and my first set omit `phases/font-setup`.
- `phases/mockup-analysis` needs `mockup_path` (`mockup-analysis.md:9-10, 30`). Whether the component-build handoff carries it is unchecked. B may be right to leave it out.

Position: the W1 set is the output of an ownership ledger, not a pick. The ledger assigns each of the 18 whole-default phases and each unowned subroutine above to one blueprint phase. It needs one real component-build run log and one page-assembly-finalize read to fill in. Until then, any narrow route removes work as well as text.

## Y4 W1 boundary

I change my position. In routeless-C I called this a move of sections and said it belongs here. The Y3 evidence makes it larger: it decides which blueprint phase owns fonts, plugins, layouts, islands, gates and the build. That is a process decision for the operator, not a file move.

- W1 should be its own leaf with the ledger as its first step, sequenced after the other rows.
- It does not block this chart's delivery. 207,300 fits the taken 280,000 limit, so the phase starts with full context once paging lands.
- What stays wrong until W1 is fixed is X3: the phase is told to run the whole build while extraction runs in parallel. That should be stated as a known open defect, not left implied.
- Disagree with B's "place their checks in the foundation phase" as a default answer. The foundation phase is test-verify `foundation` (8.9K, content-extraction and component coverage). It verifies, it does not build layouts or install plugins.
- If the operator sends W1 to skill-model-rewrite, the unowned-subroutine list above is the learning to file there.

## Y5 Extension `subroutines:`

No real disagreement with B. One addition: after phases move to `route:`, the extension manifest validator should reject a phase-level `subroutines:` key, as blueprints do (`blueprint-phase-split.test.ts:116`). Otherwise the ignored key returns. Contribution-level `subroutines` are Z1 and stay open.

## Rows

- W2: add a caution. `phases/build-verify` and `phases/verification-gates` are in the unowned list. If redirect-rebuild is the only phase that rebuilds after the redirect file lands, the `build-verify` route is right and sufficient (B F2). I agree with the route. I disagree with A's "(+ verification-gates?)": that subroutine pulls nine libraries and makes the route 163K for a rebuild.
- N3: unchanged, still fog. Nobody found a substrate verify subroutine.
- N5 count: 17 phases is right (16 in journey-strategy-audit plus `journey-strategy-distill` from the journey-strategy-buildout extension in three website blueprints).
- Merged pitfall "(C) `handoff.route` may already be set": still unchecked by anyone. It decides whether N1, N2 and N5 are live defects or only misleading blueprints. It should be a fog item, not a pitfall.
