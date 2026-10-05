# Worker report — brief-3 (route-required U4)

Commit: c3b06e94e feat(contracts): require route on routed-skill phases in contracts-verify

## Changed files and reasons

- `.claude/hooks/infrastructure/phase-contracts-coverage.ts` — AC3: `CoverageFindingKind` union gains `phase-route-missing` and `phase-route-unknown`.
- `.claude/workflow/scripts/contracts-verify.ts` — AC1/AC2: new `RoutePhaseRef`/`RouteSkillInfo` types; `routePhaseRefs` shared mapper; `readRoutePhases` (blueprint frontmatter phases); `readExtensionManifestPhases` + `discoverExtensionManifests` (walk `.claude/extensions/*/extension.yaml`, yaml only, root-parameterized — no extension-registry import); `loadRouteSkillInfo` (per-root SKILL.md frontmatter cache; absent SKILL.md, `batch:` key, or absent/empty `routes:` map all return null = exempt); `checkPhaseRoutes` emits the two findings naming file + phase; wired into `runBlueprintCoverageChecks`, which now reads each blueprint file once for both the existing coverage parse and the route parse.
- `.claude/hooks/tests/contracts-verify.test.ts` — AC5: `blueprint()` refactored onto shared `blueprintFromPhaseYaml`; new helpers `routedPhasesYaml`, `routedSkillFile`, `extensionManifest`, `routedTree`, `routeReport`; tests T54–T60 covering blueprint missing-route, extension.yaml missing-route, blueprint + extension unknown-route, all exempt classes (manual/internal/absent-SKILL.md/batch/map-less), a `_template.md`-shaped blueprint, and a clean routed-phase pass. Failing cases assert the finding names file and phase.
- `package.json` — AC4: `hooks:verify:core` chain gains `contracts:verify` between `hooks:parity` and `hooks:verify-libraries`.

## Tests run

- `bun test ./.claude/hooks/tests/contracts-verify.test.ts` — 61 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (AC6 green; only pre-existing warnings about malformed `outputs_written` in test-audit-backlink-portfolio subroutine docs).
- `bun run hooks:typecheck` — clean.
- `AKROGON_BASE=11b0b9270bc47c82587ebdf49b9751a5c4e276e7 bun run hooks:parity` — 17 pass, 0 fail.
- `bun run hooks:verify:core` — ran end to end; the new `contracts:verify` step ran and printed `contracts: ok`; overall chain exits 1 on one pre-existing selftest failure: `inject-context.test.ts` "blueprint handoff on a routeless phase refuses, even with handoff.route set".

## Known limitations

- Pre-existing failure (verified on clean HEAD via stash): the U1 test uses phase `information-architecture` of `website/local-business-website` as its routeless-phase fixture, but U2 legitimately gave that phase `route: default`, so the refusal expectation no longer holds. Fixing it means a fixture/blueprint change outside U4's owned paths; reported per brief §5, not fixed.
- A blank `route: ''` is reported as `phase-route-missing` (matching validator D4's absent/blank rule) rather than `phase-route-unknown`.
- Findings carry `line: null`; file and phase are named in the message, consistent with `unclassified-phase`/`parallel-barrier-missing`.

## Unverified criteria

- None. AC1–AC6 verified. AC7: `hooks:verify:core` was run fully and includes the contracts step, which passed; the chain's non-zero exit is the pre-existing inject-context failure described above.
