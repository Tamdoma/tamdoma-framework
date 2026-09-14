# Brief: blueprint-package-snapshot

## What
`resolveBlueprint` in `.claude/hooks/infrastructure/blueprint-resolution.ts` computes the workspace package list (and their manifests) once per call and passes that snapshot into `resolveBlueprintInPackage` and `buildResolvedBlueprint`, so a bare-name resolution performs one readdir and one manifest read per package instead of up to 2+P scans.

## Why
Audit P1: O(P²) manifest parses per resolution.

## Done-criteria
1. Under a test with three fixture packages, an fs spy on readdir and file reads shows one packages-directory listing and at most one read per manifest path per `resolveBlueprint` call, including the read `buildResolvedBlueprint` performs today.
2. The invalid-reference early return performs no directory scan (asserted).
3. Active/global precedence, reserved names, ambiguous cross-package rejection and candidate order are unchanged: `.claude/hooks/tests/blueprint-resolution.test.ts`, blueprint-pack-refs, blueprint-call-refs, blueprint-checkpoint-cadence and validate-handoff-schema tests pass unedited except for the new counting cases.
4. `bun run hooks:parity` and `bun run contracts:verify` pass.
5. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after rebase; `.claude/hooks/checksums.json` matches the committed bytes of every touched file.

Credentials: none. This leaf reads no env value, key or login.
