# Position

Implement D1-D14 as one boundary-first repair, not as separate preservation and consumer-hardening patches. The safe order is: declare the owned-region and provisioning types; add regression tests that prove the current erasure; add the region-scoped reader and pure merge; make prep fail before writes and commit atomically; then add the provisioning fact, structured consumer halt, documentation, and full verification.

The planning contract is executable with one concrete correction: deleting the module-local `writeYaml` also removes the only `dump` use, so the `dump` import must be removed while `load` remains for YAML reads. D6's statement that both imports remain is inconsistent with the live import and helper usage. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`writeYaml`, `readYaml`, imports)

Three implementation details are load-bearing:

1. The region manifest must carry machine-usable property paths, not only display names, so the same entries drive value extraction, schema-fragment lookup, merge placement, and owner/writer assertions.
2. The preservation reader must derive required-versus-optional presence from the parent schema. `builds` is root-required, while `review` and `go_live.config_sync_smoke` are optional; treating every missing region the same would either reject every fresh optional region or silently turn an unreadable required region into empty state. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` (`required`, `properties.builds`, `properties.go_live`, `properties.review`)
3. `builds.provisioned` must be stamped by a dedicated whole-builds write after all four resolved identifiers are in hand. Widening the existing string-valued `persistBuildResource` key lane to accept the boolean marker would weaken the type boundary and obscure the point at which the discriminated union becomes provisioned. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`persistBuildResource`, `runBringUp`)

The configured reference index correctly points to the deploy skill and shared atomic writer, but it has no direct rows for `deploy-core.ts`, `contracts.ts`, or `project-deploy.schema.json`; implementation must continue to use those live files directly, without expanding this issue into index maintenance. `.claude/docs/reference-index.md` (deploy rows 181-190; atomic-write rows 345-346)

# Recommended Direction

**1. Make ownership and provisioning states explicit in `contracts.ts`.**

- Replace the single all-optional `builds` object with a union whose unprovisioned arm has `provisioned?: never` and optional identifiers, and whose provisioned arm has `provisioned: true` plus all four required identifiers. The current type permits every partial combination and has no durable completion discriminator. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`ProjectDeployConfig.builds`)
- Export one `PROJECT_DEPLOY_OWNED_REGIONS` manifest with entries for `builds`, `go_live.config_sync_smoke`, and `review`. Each entry should contain a readonly property-path tuple, `owner: DeployAction`, and readonly `writers: DeployAction[]`; derive the region-name union from `keyof typeof PROJECT_DEPLOY_OWNED_REGIONS` rather than maintaining another union.
- Use `bring_up` as owner and sole downstream writer for `builds` and `go_live.config_sync_smoke`; use `review_deploy` as primary owner and `[review_deploy, go_live]` as writers for `review`. Those assignments match the live mutation sites in `persistBuildResource`, `persistConfigSyncSmoke`, `runReviewDeploy`, and `turnReviewModeOff`. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`persistBuildResource`, `persistConfigSyncSmoke`, `runReviewDeploy`, `turnReviewModeOff`)
- Keep the deliberate exclusions beside the manifest: `worker.workers_dev_post_go_live` and `go_live.durability_model` are prep literals and later actions only read them. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`projectConfigFromPrep`, `runBringUp`, `assertConfigSyncSmokeSettled`)

**2. Keep the preservation machinery local and path-driven.**

- Add a small local path resolver in `deploy-core.ts`; do not create a framework-wide merge abstraction. For each manifest entry, traverse both the parsed document and `projectDeploySchema.properties` by the same tuple.
- Read the file once. Only `ENOENT` means no prior artifact. Translate YAML parse failure to `halt("INVALID_CONFIG", ...)` with `config_path` and the named read boundary; propagate other filesystem errors unchanged.
- For each present owned region, validate its extracted value against the schema fragment reached by the manifest path. If a parent is present but cannot be traversed, or a required region is absent, halt with the dotted region name, config path, and `validateForHalt` errors. Omit an absent optional region from the projection.
- Return a narrow immutable projection. Construct the prep baseline first, then overlay `builds`, the nested smoke value, and `review` from that projection. Do not mutate either the parsed document or the handoff.
- Resolve every manifest path against the schema during the read. A bad or newly added path must halt or fail a test rather than produce an `undefined` fragment; this makes the manifest-to-fragment test meaningful instead of a tautological comparison of two key lists derived from the same object.
- Continue using the existing Ajv 2020 validator, whose `allErrors: true` behavior supports one diagnostic containing all missing dependent identifiers. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts` (`ajv`, `validateForHalt`)

**3. Reorder prep around a fail-first, atomic commit.**

- After artifact-authority validation, read and validate the preserved projection before `installReviewWrapper`, `wrangler.jsonc`, or deploy-config writes. This is stricter than merely moving the read above `wrangler.jsonc` and avoids an unnecessary wrapper replacement on a known-invalid artifact.
- Pass the projection explicitly to `projectConfigFromPrep`; keep the function pure and return the baseline with the three regions overlaid.
- Preserve the existing full-schema check, write `wrangler.jsonc`, and replace the deploy config through `writeYamlAtomic`. The shared writer validates before a temp-file rename and retries rename failures without exposing a partially written target. `.claude/skills/_shared/libraries/atomic-write/index.ts` (`writeAtomic`, `writeYamlAtomic`)
- Delete `writeYaml` and remove `dump` from the `js-yaml` import. Keep `readYaml` for registry validation and factor only the minimum shared YAML-loading primitive needed by the preservation reader and `readProjectConfig`.
- Change `readProjectConfig` to parse once, call `validateForHalt`, and raise `INVALID_CONFIG` with `config_path` and the error text. The current path delegates to `assertValidSchema`, which throws a plain `Error`; the module already uses `validateForHalt` plus `halt` for external handoff validation. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`parseHandoff`, `readProjectConfig`); `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts` (`assertValidSchema`, `validateForHalt`)

**4. Stamp provisioning without changing crash recovery.**

- Add `provisioned: { const: true }` and `dependentRequired.provisioned` listing all four UUID fields under the existing `builds` schema. Keep `_schema_version` at `2.0.0`. The schema currently requires the `builds` object but none of its identifier members. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` (`properties._schema_version`, `properties.builds`)
- Narrow `BuildResourceKey` to identifier keys only. After preview-trigger persistence, construct the provisioned arm from the four resolved local UUID variables and persist it atomically before `triggerBuild`.
- Marker-absent partial state continues through the existing `?? create...` sequence, reusing recorded values and creating only missing ones; marker-absent complete legacy state reaches the same final stamp without new resource creation. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`runBringUp` identifier coalescing)
- Marker-present incomplete state fails in `readProjectConfig` before Wrangler or Cloudflare mutation because config validation is the first operation inside `runBringUp` after handoff parsing. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`runBringUp`)

**5. Lock behavior with staged tests, then update the contracts.**

- First add only the preservation behavior tests and run them against the untouched source: current enriched re-run, legacy-version enriched re-run, malformed YAML, and malformed owned region must fail; the greenfield control must remain green. Record that failing run before implementing the source changes.
- Then add schema/type and lifecycle tests: provisioned-with-missing-identifiers rejects with all missing names and zero mutation; marker-absent partial resumes; marker-absent complete stamps; already provisioned stays idempotent; the manifest paths all resolve to schema fragments; and the manifest owner/writer values match the four named mutation symbols.
- Extend the existing fixture helpers instead of creating a second test harness. The current suite already centralizes prep, bring-up, review, and go-live handoffs and has behavioral coverage for atomic writes, build-resource reuse, config-sync smoke, review state, and go-live gating. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (`createFixture`, `prepareReviewDeployFixture`, atomic-write test, bring-up tests, review-deploy tests)
- Update the skill-shape contract beneath the existing `skill-md-allowed-content` anchor, add the four-term glossary row to the main concept table only, and put the concrete preserve-or-halt rule in the deploy skill invariant and prep subroutine. The current contract assigns skill-wide invariants to `SKILL.md`, and the deploy skill currently states sole-producer status without a regeneration obligation. `.claude/workflow/skill-shape-contract.md` (`#skill-md-allowed-content`, `## SKILL.md Ownership`); `.claude/skills/dev-cf-workers-deploy/SKILL.md` (`## Invariants`); `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`
- Leave `## Phase-Boundary Contract Coverage` unchanged because it describes blueprint phase-contract rows and their enforcement layers, not this skill-local artifact regeneration rule. `.claude/docs/concepts.md` (`## Phase-Boundary Contract Coverage`)

# Risks

1. **Required/optional confusion can recreate the bug.** If missing `builds` is treated like absent optional `review`, a present but structurally incomplete artifact becomes indistinguishable from a greenfield file. Derive presence rules from the schema and test both cases. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` (`required`, owned-region properties)
2. **A generic key writer can invalidate the discriminated union.** Keep identifier persistence and completion stamping separate so `provisioned: true` is constructed only with all four UUIDs available.
3. **A preservation failure after any output write creates torn prep state.** Perform the preservation read before output mutation and assert byte-for-byte non-modification of both target files on malformed YAML and malformed-region cases. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`runPrep`)
4. **Manifest/schema checks can be falsely reassuring.** Comparing two maps generated from the same keys proves nothing; path resolution must fail when a manifest path has no actual schema fragment.
5. **Future downstream regions remain a residual policy risk.** This issue should not add forward-schema archives or index maintenance; the explicit manifest, owner test, documentation obligation, and fail-closed current-region validation are the approved boundary.
6. **The schema-version decision is operationally sensitive.** Changing the `const` would make every current consumer reject existing configs before prep can migrate them, so verification must explicitly diff all `_schema_version` occurrences. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` (`properties._schema_version`); `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`ProjectDeployConfig._schema_version`)

# Simpler Alternative

The smallest acceptable implementation is local to `contracts.ts`, `deploy-core.ts`, the deploy schema/tests, and the four approved documentation surfaces. A handwritten three-region merge without a typed manifest is shorter but fails D3/D5/D13 because ownership, extraction, and validation can drift independently. A generic framework preservation library is unnecessary because no existing primitive models region ownership; the shared primitive to reuse is the schema-validating atomic writer, not a new cross-skill merge framework. `.claude/skills/_shared/libraries/atomic-write/index.ts` (`writeYamlAtomic`)

# Checklist

- [ ] Add the discriminated `builds` union and typed path-based ownership manifest in `contracts.ts`. `Basis: D3, D4, D8, D9, D11`
- [ ] Add preservation tests first and record the pre-fix failing run. `Basis: D14`
- [ ] Implement one-read, `ENOENT`-only absence handling and region-scoped validation driven by manifest paths. `Basis: D2, D5`
- [ ] Make `projectConfigFromPrep` accept the projection and overlay all three regions immutably. `Basis: D2, D4, D6`
- [ ] Move preservation validation before prep writes; use `writeYamlAtomic`; delete `writeYaml` and the `dump` import. `Basis: D6, D7`
- [ ] Add `provisioned` plus `dependentRequired` without a schema-version bump. `Basis: D8, D9`
- [ ] Keep identifier writes string-only and add a dedicated provisioned-state atomic write before the first build trigger. `Basis: D8, D11`
- [ ] Convert `readProjectConfig` schema failures to `INVALID_CONFIG` with path and Ajv errors. `Basis: D10`
- [ ] Add behavioral tests for current/legacy preservation, fresh output, both malformed-input classes, marker inconsistency, partial resume, legacy stamping, and normal idempotence. `Basis: D2, D5, D9, D11, D14`
- [ ] Add manifest path-resolution and owner/writer assertions tied to the named mutation symbols. `Basis: D5, D13`
- [ ] Update only the approved contract, glossary, skill invariant, and prep subroutine documentation. `Basis: D1, D12`
- [ ] Run `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, `bunx tsc --noEmit -p tsconfig.skills.json`, `bun run skills:scan`, `bun run framework:verify`, and `git --no-pager diff`. `Basis: D1-D14`

## Rebuttal Addendum

### Rebuttal Round 1

Slot A found two real verification defects and several integration details that should be adopted, but I do not accept its proposed precondition reorder or its package-script expansion.

**Accepted — repair the verification commands.** The raw project typecheck is not a satisfiable pass gate: this pass reproduced 157 diagnostics, 31 under `dev-cf-workers-deploy`, while the isolated strict `contracts.ts` command exits zero. The implementation plan must therefore replace "project typecheck passes" with (1) an isolated strict check for `contracts.ts`, where the manifest and discriminated union live, and (2) a no-new-diagnostics comparison for the broader project check. The comparison should normalize away line and column numbers before set comparison rather than require byte-identical output; the planned edits move lines, so literal byte equality would report harmless location drift while a normalized `path + TS code + message` delta still catches new failures. `tsconfig.skills.json`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`ProjectDeployConfig`)

Slot A is also correct that every test command needs the `./` path prefix, and my own independent-position checklist's bare-path command is withdrawn. One factual refinement matters for the synthesized brief: on Bun 1.3.4 the bare path does not produce a false green; it exits 1, says the filter matched no test files, and tells the caller to use `./`. The corrected command runs 91 tests with 91 passing. The defect is an unusable gate, not a success-shaped no-op. `package.json` (test-command conventions); `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (91-test baseline)

**Accepted — retain the concrete integration safeguards.** Synthesis should carry forward all of the following from slot A:

- `go_live.config_sync_smoke` is owned and written by `bring_up`, despite the region's path; `review` is written by `review_deploy` and `go_live`. The stable evidence is the named mutation symbols, not a mutable line number. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`persistConfigSyncSmoke`, `runBringUp`, `runReviewDeploy`, `turnReviewModeOff`)
- `BuildResourceKey` must be the four identifier keys and exclude `provisioned`; the marker needs its own write that fires for complete legacy records even when every identifier-persistence guard is false. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`BuildResourceKey`, `persistBuildResource`, `runBringUp`)
- The preserved smoke value requires a nested `go_live` merge, while `builds` and `review` can be whole-region overlays. The prep baseline always supplies `go_live.durability_model`. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`projectConfigFromPrep`)
- Keep the pre-write full-schema `assertValidSchema` even after adopting `writeYamlAtomic`; it protects `wrangler.jsonc` from being written when the merged deploy config is invalid, whereas the atomic writer validates later at the deploy-config commit. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`runPrep`); `.claude/skills/_shared/libraries/atomic-write/index.ts` (`writeYamlAtomic`)
- Reuse `INVALID_CONFIG`; no new halt code is needed. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` (`HALT_CODES`); `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`packageScriptName`, `readPackageScripts`)
- Remove the W5 claim that this run proves a configured per-skill line budget. `skills:scan` is still required for shape and the hard 500-line threshold, but `package.json` invokes it without `--tracker`, so no operator-supplied line budget is active. `package.json` (`skills:scan`); `.claude/hooks/scripts/scan-skill-shape.ts` (`HARD_THRESHOLD`, `scanRepo`)

**Rejected — do not move preservation validation ahead of artifact-authority validation.** Slot A is right that the preservation read must precede `installReviewWrapper`, because that function copies a file. It does not follow that the read should become the first operation in the `try`. `assertArtifactAuthority` performs read-only finalizer and package-script checks, and it is already prep's first validated precondition. Moving the new reader ahead of it changes which `INVALID_CONFIG` halt wins when both the build closure and existing deploy artifact are invalid, without improving the no-write guarantee. Preserve current precondition precedence: `assertArtifactAuthority` → preservation read/validation → pure config construction → `installReviewWrapper` → pre-write full-schema validation → both target writes. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`assertArtifactAuthority`, `installReviewWrapper`, `runPrep`)

This is an observable policy fork, not wording: slot A prioritizes existing-artifact integrity before the producer's existing eligibility proof; I prioritize the established eligibility proof and introduce the new boundary immediately before the first mutation. Both prevent torn writes, but only the latter preserves prep's current failure ordering.

**Rejected — do not add `test:cf-workers-deploy` to `package.json` or `framework:verify:core` in this issue.** D1-D14 and W1-W8 define a direct deploy-suite execution gate; they do not authorize a root verification-graph change. `framework:verify:core` deliberately names selected test commands rather than discovering every `*.test.ts` file, so absence from that chain does not make a checked-in regression test nonfunctional. Adding the script would change root CI/runtime cost and a second execution surface outside the approved deploy, schema, test, and documentation files. The synthesized plan should require the corrected direct command and record its test count. Automated graph registration can be a separate issue if the operator wants every deploy integration suite in the framework-wide gate. `package.json` (`framework:verify:core` and existing named test scripts)

**Narrowed — red-first applies to the preservation regressions, not every W7 case.** D14 specifically requires the preservation tests to fail against unfixed behavior. Greenfield byte-equivalence and existing idempotence are unchanged-behavior controls and should stay green. Marker tests that import a not-yet-existing type or schema member should be added with the contract/schema work rather than counted as behavioral red proof merely because the fixture cannot yet compile or validate. The execution order should be: add current-version, legacy-version, malformed-YAML, and malformed-region preservation cases; run and record their expected failures plus the greenfield control; then implement types/schema and add marker/resume/idempotence cases. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (`createFixture`, prep and bring-up tests)

**Rejected — do not put mutable line citations in the ownership manifest comment.** D13 requires owner attribution to be verified and recorded, but a source comment pointing to `deploy-core.ts:1078` becomes stale as soon as this patch inserts code above it. Record stable symbol locators (`persistConfigSyncSmoke` called by `runBringUp`) in the implementation brief/checklist and assert the manifest's values in tests. Keep the manifest comment for the D4 semantic exclusion of the two producer-owned constants, as planning requires. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`persistConfigSyncSmoke`, `runBringUp`); `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`ProjectDeployConfig`)

Finally, slot A was right not to recommend its merged-config-only simpler alternative. It is not an available implementation fallback under the approved contract: D5 requires validation of manifest-named regions at the preservation boundary and a manifest-to-fragment join. Full-schema validation after overlay remains a second, pre-write check, not a substitute for determining whether carried-forward state was trustworthy.

### Rebuttal Round 2

I answer all three choices in the shared frozen brief without relying on the peer's round-2 response.

**F1 - Keep artifact-authority validation first, then perform preservation validation before the first mutation.**

The execution contract should require `assertArtifactAuthority` → preservation read/validation → pure config construction → `installReviewWrapper` → pre-write full-schema validation → target writes. `assertArtifactAuthority` is prep's existing first precondition and performs only reads; `installReviewWrapper` is the first mutating operation because it creates a directory and copies the wrapper. Inserting the new preservation boundary between those symbols preserves established halt precedence while still ensuring that a preservation failure replaces none of the wrapper, `wrangler.jsonc`, or deploy config. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`assertArtifactAuthority`, `installReviewWrapper`, `runPrep`)

This is safer than preservation-first because it changes only the behavior required by the issue. If both inputs are invalid, prep is not yet eligible to regenerate anything: the existing artifact-authority failure remains the first actionable halt. Reversing the checks would create a new error-priority policy unrelated to preventing writes. The implementation test should use a dual-invalid fixture, assert that the artifact-authority halt wins, and also assert that all three output surfaces remain byte-identical.

**F2 - Halt when an existing artifact omits a manifest-owned region that the current region schema marks required.**

The issue's governing distinction is not merely present versus absent; it is trustworthy emptiness versus state this run could not observe. No config file means a greenfield project and permits a fresh `builds: {}` baseline. A config file that exists but omits root-required `builds` is structurally incomplete, so replacing that absence with a fresh empty object would convert unknown prior state into "this project has none" — the exact ambiguity the planning intent forbids. `builds` is root-required, while `review` and the nested `go_live.config_sync_smoke` leaf are optional in the live schema. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` (`required`, `properties.builds`, `properties.go_live.properties.config_sync_smoke`, `properties.review`)

This remains region-scoped migration rather than validation of the old artifact against the full current schema. The reader ignores `_schema_version` and producer-owned fields; it consults requiredness only for each manifest path and validates only a present or required owned region against that region's fragment. A synthetic earlier-version artifact with a valid `builds` region therefore still migrates, while an existing artifact with no `builds` halts instead of silently fabricating emptiness. The implementation tests should lock all three branches: absent file succeeds as greenfield, absent optional regions are omitted, and absent required `builds` halts naming both the path and region. This satisfies planning D2 and D5 without turning every old file into a current-schema validation.

The future-schema coupling is real but preferable to silent state invention. If a future schema changes an owned region's requiredness, that is an observable regeneration-contract change and its migration fixtures must change with it; hiding that change behind unconditional omission would make the transition invisible.

**F3 - Keep the deploy suite as a direct execution gate and explicitly record that it is not registered in `framework:verify:core`.**

The implementation plan should require `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, require a nonzero reported test count, and preserve that command in implement/check evidence. It should not add `test:cf-workers-deploy` or alter `framework:verify:core` in this issue. The root chain is an explicit selected-command list rather than test-file discovery, and it currently contains neither a deploy-core script nor this test path. `package.json` (`framework:verify:core`)

Registration would change a repository-wide verification policy and runtime surface beyond D1-D14's deploy repair and narrow documentation obligation. No evidence in this issue establishes the root gate's inclusion criteria or acceptable runtime increase. The safer bounded decision is therefore direct execution plus an explicit accepted-gap note in the synthesized plan; a separate issue can evaluate root registration against the whole verification graph. Verification should assert that the direct suite runs and that `package.json` is unchanged.

**Round-2 disposition for synthesis:** F1 keeps existing precondition precedence; F2 halts on absence of a required owned region in an existing artifact; F3 uses a mandatory direct suite command and records, without closing, the root-registration gap.

## Fidelity Audit

Pending.

## Addendum Log

- 2026-08-07: Slot B wrote the independent implementation position from planning decisions D1-D14 and the live deploy, schema, atomic-write, test, skill-contract, and vocabulary surfaces. The position records the D6 `dump`-import correction and preserves reference-index maintenance as an explicit non-goal.
- 2026-08-07: Slot B rebuttal round 1 accepted the corrected test/typecheck gates and slot A's integration safeguards; retained existing artifact-authority-first precondition order; rejected package-script/framework-gate expansion and mutable line citations; narrowed red-first proof to the preservation regressions required by D14.
- 2026-08-07: Slot B rebuttal round 2 answered frozen forks F1-F3: retain artifact-authority-first precondition precedence, halt when an existing artifact omits required `builds`, and keep the deploy suite as a mandatory direct gate with the root-registration gap explicitly recorded.
