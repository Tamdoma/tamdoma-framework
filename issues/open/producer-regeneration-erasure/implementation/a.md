# Position

The planning decisions D1-D14 are executable as written. The execution risk is not in the decisions; it is in the checklist's verification commands and in four concrete integration points the planning pass named at the level of intent but not at the level of the line that has to change. This position records those, each verified against live code in this pass.

## Baseline facts established in this pass

**I1 - The typecheck command named as `Verify:` in W1 cannot pass, before or after this change.**
`bunx tsc --noEmit -p tsconfig.skills.json` currently reports 157 errors across the tree, 31 of them inside `dev-cf-workers-deploy`: 15 in `scripts/deploy-core.ts`, 7 in `test/deploy-core.test.ts`, 6 in `scripts/libraries/github-rest.ts`, 2 in `scripts/libraries/repo-provision.ts`, 1 in `scripts/libraries/env-resolver.ts`. The `deploy-core.ts` errors are pre-existing and structural — TypeScript will not narrow through `halt(...)` because `halt` is a `const` arrow without an explicit annotated `never` type on the declaration, so `assertConfigSyncSmokeSettled` reports `'smoke' is possibly 'undefined'` four times (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` lines 396-404) and `requirePrepHandoff` and its three siblings each report an unnarrowed `Handoff` (lines 107-125). None of this is caused by the planned change and none of it is in scope. The planning brief's `## Doc/Code Tensions` already noted there is no wired typecheck for this skill; what it did not establish is that the raw command it substituted also fails. Four checklist items in W1, W2, and W4 hang off it.
`scripts/libraries/contracts.ts` typechecks clean in isolation (exit 0, no diagnostics). That is where the D3 manifest and the D9 union live, so the manifest work *is* gateable — just not through the project-wide command.

**I2 - The test command named throughout W2, W3, W7, and W8 does not run the tests.**
`bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` matches zero files: Bun reads a bare argument as a name filter, not a path, and reports `280 files were searched`. With the `./` prefix it runs: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` → **91 pass, 0 fail, 385 expect() calls, 1356 ms**. That is the pre-change baseline every W7 item is measured against. An executor that copies the checklist command verbatim gets a green-looking exit on a suite that never ran.

**I3 - Nothing in `framework:verify` runs this test file.**
`package.json` mentions `dev-cf-workers-deploy` exactly once, in `test:migrate-deploy-workers:typecheck`, and that command's file list covers `scripts/libraries/cf-rest.ts` only — not `deploy-core.ts`, not `contracts.ts`, not the test suite. `framework:verify:core` chains roughly sixty steps and includes no deploy-core test. The W7 regression locks, once written, are run by nothing but a human typing the path.

**I4 - Verified writer table for the D13/W6 obligation.**
D13 requires the manifest's owner column be checked against live assignment sites rather than authored. Done in this pass:

| Region | Writing symbol | Call sites | Owner |
|---|---|---|---|
| `builds.repo_connection_uuid` | `persistBuildResource` (`deploy-core.ts:346`) | `runBringUp` line 1035 | `bring_up` |
| `builds.build_token_uuid` | `persistBuildResource` | `runBringUp` line 1038 | `bring_up` |
| `builds.production_trigger_uuid` | `persistBuildResource` | `runBringUp` line 1053 | `bring_up` |
| `builds.preview_trigger_uuid` | `persistBuildResource` | `runBringUp` line 1069 | `bring_up` |
| `go_live.config_sync_smoke` | `persistConfigSyncSmoke` (`deploy-core.ts:358`) | `runBringUp` line 1078 | **`bring_up`** |
| `review.mode`, `review.wrapper_path` | `runReviewDeploy` (`deploy-core.ts:957-964`) | — | `review_deploy` |
| `review.build_evidence_path`, `review.probe_evidence_path` | `runReviewDeploy` (`deploy-core.ts:1001-1008`); `turnReviewModeOff` (`deploy-core.ts:1249-1258`) | `turnReviewModeOff` called from `runGoLive` line 1338 | `review_deploy`, `go_live` |

The row that matters is `go_live.config_sync_smoke`. Its *path* says `go_live`; its only writer is `bring_up`. This is precisely the F10 trap — the region key invites the wrong owner, and no key-set test would catch it. The manifest entry must read `bring_up`, and W6's recorded check must quote `deploy-core.ts:1078` as the evidence.
No config region is assigned outside `projectConfigFromPrep` other than the seven rows above, so the manifest's D4 key set is complete in the other direction too.

**I5 - `BuildResourceKey` becomes a type hole the moment `provisioned` joins `builds`.**
`type BuildResourceKey = keyof ProjectDeployConfig["builds"]` (`deploy-core.ts:344`) feeds `persistBuildResource(configPath, config, key, value: string)`. Under D9's discriminated union, `keyof` over the union yields the keys common to both branches — which includes `provisioned` — so `persistBuildResource(path, config, "provisioned", "not-a-boolean")` compiles. I confirmed both halves of this against `tsc --strict` on a standalone reproduction of the D9 shape: the illegal-state literal `{ provisioned: true, repo_connection_uuid: "x" }` correctly fails to assign (`missing production_trigger_uuid, preview_trigger_uuid, build_token_uuid` — D9's contract mirror works), while the `"provisioned"` key passed with a string value compiles without complaint. The `{ ...config.builds, [key]: value }` spread at line 352 still assigns to the union cleanly, so no breakage there.
Fix: declare `BuildResourceKey` as the four identifier literals explicitly instead of deriving it with `keyof`, and stamp the marker through its own one-purpose writer.

**I6 - The marker stamp cannot ride an existing persist call.**
Every `persistBuildResource` call in `runBringUp` is guarded (`if (config.builds.X !== X) config = await persistBuildResource(...)`). On D11's legacy case — all four identifiers present, no marker — every guard is false and no write happens at all. Stamping the fact therefore requires its own write that fires whenever the marker is absent and the four identifiers are complete, independent of whether any identifier changed.

**I7 - D7's hoist must clear `installReviewWrapper`, not only the `wrangler.jsonc` write.**
`runPrep` (`deploy-core.ts:794-826`) runs `installReviewWrapper` at line 800, which `copyFile`s the kit wrapper into the project build root — before the `wrangler.jsonc` write at line 805. D7 names only the `wrangler.jsonc` write. A preservation halt raised after line 800 leaves a freshly installed wrapper on disk beside an untouched deploy config: a smaller torn state than the one D7 targets, but the same class. Since `installReviewWrapper` needs `projectConfig` and `projectConfigFromPrep` now needs the projection, the natural order already fixes this — read and validate the projection first thing inside the `try`, before `assertArtifactAuthority`. No extra structure is needed; it just has to be stated so the executor does not place the read between lines 800 and 805.

**I8 - Do not delete `assertValidSchema` at `deploy-core.ts:802` when adopting `writeYamlAtomic`.**
D6 switches the deploy-config write to `writeYamlAtomic`, which validates before replacing the file. That makes line 802 look like a duplicate, and an executor optimizing for the "lowest net complexity" posture will be tempted to remove it. It is not a duplicate: line 802 runs *before* the `wrangler.jsonc` write at line 805, and `writeYamlAtomic` runs after it. Removing line 802 means an invalid merged config gets caught only after `wrangler.jsonc` has already been rewritten — reopening exactly the torn state D7 exists to close, through the D6 edit rather than through the preservation read.

**I9 - The `go_live` overlay is a nested merge, not a top-level spread.**
`projectConfigFromPrep` constructs `go_live: { durability_model: "config_declared" }` (`deploy-core.ts:195-197`). Overlaying the preserved projection with a plain top-level spread would replace the whole `go_live` object with `{ config_sync_smoke: ... }` and drop the required `durability_model` — caught by `writeYamlAtomic`'s validation, but as a confusing schema error rather than as the obvious bug it is. `builds` and `review` are whole-object overlays; `go_live` is the one that merges into its existing value.

**I10 - Fragment derivation (D5) is a property lookup, not new machinery.**
`projectDeploySchema` is already imported and is a plain object. The three regions resolve as `properties.builds`, `properties.go_live.properties.config_sync_smoke`, and `properties.review`. Two are top-level and one is nested one level, so the manifest's region key has to be a path rather than a bare property name, and the fragment resolver walks `properties` segment by segment. This is a handful of lines against the schema object already in scope — it should not be treated as the risky part of W2.

**I11 - No new halt code is needed.**
`INVALID_CONFIG` is already in `HALT_CODES` (`halt-codes.ts:5`) and is already used for config-shaped preflight failures at `deploy-core.ts:231` and `242`. Both D2 halts — unparseable existing YAML, malformed owned region — are config failures. Adding a code would require a `halt-codes.ts` edit and a `deployErrorSchema` enum that must stay in step, for no diagnostic gain over an `INVALID_CONFIG` whose context payload already carries the config path and the region.

**I12 - D8's no-bump decision does not collide with the schema-version producer gate. Confirmed non-risk.**
`framework:verify` runs `test:schema-version-bumps` → `.claude/skills/admin-schema-sync/scripts/run-producer-gate.ts`, which fails a build when schema content changed without a top-level version bump. Its three capture functions all scope their `git diff` and `ls-files` to `-- .claude/schemas/` (lines 51, 67, 80). `project-deploy.schema.json` lives at `.claude/skills/dev-cf-workers-deploy/data/`, outside that path, so editing it with `_schema_version` held at `2.0.0` does not trip the gate.

**I13 - W5's line-budget clause is inert; the scan itself is the real check.**
`scan-skill-shape.ts` enforces line budgets only against an operator-supplied `--tracker` file, and `bun run skills:scan` passes none. Current run: `compliant=68 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0`. Adding two or three lines to the 249-line `dev-cf-workers-deploy/SKILL.md` cannot fail a budget that is not configured. Keep the `skills:scan` verify; drop the budget language from the expectation.

# Recommended Direction

Execute D1-D14 in the order below. The ordering is not cosmetic: it puts the failing regression locks on disk before the fix, keeps every gate runnable, and prevents the two torn-state regressions I7 and I8 describe.

**Step 0 - Capture baselines before touching source.**
Record `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` → 91 pass / 0 fail, and the current `bunx tsc --noEmit -p tsconfig.skills.json` error list (157 total, 31 in this skill) as a text baseline in the scratch area. Every later typecheck claim is a delta against that file, because the absolute count can never reach zero. Run `bun run skills:scan` once for the same reason.

**Step 1 - Resolve the verification commands before writing the checklist into `implementation/plan.md`.**
The implementation plan must not inherit I1 and I2 unchanged. My recommendation:
- Replace the W1/W2/W4 typecheck `Verify:` with a two-part gate: (a) `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` must exit 0 — it does today and the manifest and union both live there; (b) `bunx tsc --noEmit -p tsconfig.skills.json` must produce a `dev-cf-workers-deploy` error list byte-identical to the Step 0 baseline. Part (b) is a no-new-errors check, which is the strongest honest claim available for `deploy-core.ts`.
- Prefix every `bun test` path with `./`.
- Leave the pre-existing errors alone. Repairing `halt`'s narrowing would be a real improvement and is out of this issue's scope.

**Step 2 - W7 first, red.**
Write all eight W7 cases against the unfixed source and record which fail. This is D14's own requirement and it is cheapest here, before any signature changes. The preservation, marker, and halt cases will fail; the two preservation-constraint cases (fresh project byte-equivalence, existing prep/artifact-authority/review-wrapper tests) must pass unchanged from the start and stay passing throughout.

**Step 3 - W1, `contracts.ts`.**
Add the region-ownership manifest with `bring_up` as the `go_live.config_sync_smoke` owner per I4, path-shaped region keys per I10, the D4 exclusion comment, and the D9 `builds` discriminated union. Gate on the isolated `contracts.ts` typecheck.

**Step 4 - W4 schema.**
Add `provisioned` plus `dependentRequired` to `builds` in `project-deploy.schema.json`, `_schema_version` unchanged. Verify with a direct Ajv assertion test that a `provisioned: true` config missing one identifier fails and that `allErrors: true` names every missing key.

**Step 5 - W2 preservation reader.**
Absent file → no projection. Parse failure → `halt("INVALID_CONFIG", ...)` with the path. Region fragments derived from the manifest per I10. Region failure → halt naming the region path and the Ajv errors. No new halt code (I11).

**Step 6 - W3 producer repair, in this order inside `runPrep`:** preservation read → `projectConfigFromPrep(handoff, projection)` with the D6 immutable overlay and the I9 nested `go_live` merge → `assertArtifactAuthority` → `installReviewWrapper` → `wranglerConfigFromProject` → **keep** the line-802 `assertValidSchema` (I8) → `wrangler.jsonc` write → `writeYamlAtomic` for the deploy config → delete the module-local `writeYaml`, keep `readYaml`. Placing the read at the top of the `try` satisfies I7 without a separate hoist step.

**Step 7 - W4 consumer, `runBringUp`.**
Narrow `BuildResourceKey` to the four identifier literals (I5). Add a dedicated marker writer and call it after line 1069's preview-trigger persist and before line 1070's `triggerBuild`, firing whenever the marker is absent and all four identifiers are present (I6). Add no consistency branch (D9). Switch `readProjectConfig` to `validateForHalt` + `halt("INVALID_CONFIG", ...)` per D10, touching that function only.

**Step 8 - W6 verification record.**
Paste the I4 table into the implementation notes as the D13 evidence, plus the manifest-to-fragment key-set equality test.

**Step 9 - W5 documentation**, then the gates: `bun run skills:scan`, `bun test ./...deploy-core.test.ts`, the two-part typecheck, `bun run framework:verify`. Run `framework:verify` once at Step 0 too — it is a very long chain and discovering a pre-existing failure at the end of the work is the expensive ordering.

**Step 10 - Decide the I3 gap explicitly rather than by omission.**
The W7 suite will be run by no automated gate. My recommendation is to add one `test:cf-workers-deploy` script to `package.json` and chain it into `framework:verify:core` beside the other `test:*` entries. It is one line, it follows the existing convention exactly, and without it the regression locks this issue's acceptance criteria depend on decay silently. The planning brief declared *typecheck*-script wiring out of scope in `## Doc/Code Tensions`; it said nothing about test wiring, and the acceptance criterion "regression coverage locks both directions" is materially weaker if nothing runs the lock. If the synthesis judges this scope creep, it should say so explicitly and record the gap, not leave it unaddressed.

# Risks

1. **The typecheck verify is unsatisfiable as written (I1).** Highest-severity item here. An executor that treats `Verify: bunx tsc --noEmit -p tsconfig.skills.json passes` literally either blocks on 157 unrelated errors or — worse — starts repairing them, blowing the diff far past the issue. Mitigation: Step 1's two-part gate.
2. **The test verify silently no-ops (I2).** An executor sees exit 0 and a friendly Bun message, and concludes the suite is green. Mitigation: `./` prefix everywhere, and assert the run reports 91-plus tests.
3. **Wrong owner in the manifest (I4).** `go_live.config_sync_smoke` owned by `bring_up` reads wrong on first sight. A later maintainer "correcting" it to `go_live` reintroduces F10 with no test failing. Mitigation: put the `deploy-core.ts:1078` citation in the manifest comment, not only in the implementation notes.
4. **The `provisioned` type hole (I5).** Silent: it compiles, and the resulting YAML — `provisioned: "some-uuid"` — is caught by the schema at write time, so it surfaces as a confusing runtime validation failure rather than a compile error. Mitigation: the explicit four-literal key type.
5. **The legacy stamp never fires (I6).** Every D11 legacy project keeps operating correctly but never gains the marker, so D8's safety property is never actually armed on the installed base — a silent partial delivery of the issue's headline fix.
6. **`framework:verify` baseline unknown.** I did not run it; the chain is very long and the working tree carries unrelated modifications under `issues/run/`. If it already fails, the W5 gate cannot distinguish a pre-existing failure from one this change caused. Mitigation: Step 0.
7. **Residual, inherited from planning synthesis.** `additionalProperties: false` on every object means a preservation read of a file written by a *future* schema drops any new downstream-owned field. Nothing in this implementation changes that; it stays a recorded forward-looking hazard.

# Simpler Alternative

**Validate the merged config once instead of validating region fragments.**

D5's reader validates the manifest-named regions against fragments selected from the schema. An alternative that satisfies the same acceptance criteria with less machinery: parse the existing YAML (halting on parse failure exactly as D5 requires), project the manifest-named regions without validating them, overlay them onto the freshly constructed config, and validate the *merged* result once against the full current schema through the existing `assertValidSchema` at `deploy-core.ts:802`. A malformed preserved region makes the merged config invalid, Ajv's `errorsText()` under `allErrors: true` names the offending instance path (`/review/mode`, `/builds/production_trigger_uuid`), and the halt still carries the region and the config path.

This drops fragment derivation, the manifest-to-fragment key-set equality test (W2 item 2, W6 item 2), and one halt site. It works because the producer-owned fields in the merged config are the newly constructed ones, so a legacy `1.x` artifact's stale `_schema_version` and missing `worker.artifact_authority` are already replaced before validation — which is exactly the migration property D5 needs.

I am **not** recommending it as primary, for one reason: the halt message would name the merged artifact, and an operator reading it cannot immediately tell whether the defect is in their existing file's `review` block or in what prep just built. D5's region-scoped read gives the operator the right repair action. Given I10 — fragment derivation is a property lookup off a schema object already in scope, not a new subsystem — the simplicity gain is small and the diagnostic loss is real. Recorded as the fallback if fragment derivation turns out fiddlier in practice than I10 predicts.

# Checklist

- [ ] Capture Step 0 baselines: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (expect 91 pass / 0 fail); `bunx tsc --noEmit -p tsconfig.skills.json` error list; `bun run skills:scan`; `bun run framework:verify`. `Basis: D14` `Verify:` all four outputs recorded before any source edit.
- [ ] Rewrite the W1/W2/W4 typecheck `Verify:` as the isolated `contracts.ts` typecheck plus a no-new-errors delta against the Step 0 list. `Basis: D3, D8, D9` `Verify:` `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` exits 0.
- [ ] Prefix every `bun test` path in the implementation checklist with `./`. `Basis: D14` `Verify:` each command reports a nonzero test count.
- [ ] Write all eight W7 cases against unfixed source and record which fail. `Basis: D14` `Verify:` the preservation, marker, and halt cases fail; the fresh-project and existing prep/artifact-authority/review-wrapper cases pass.
- [ ] Add the manifest to `contracts.ts` with `go_live.config_sync_smoke` owned by `bring_up`, citing `deploy-core.ts:1078` in the entry comment. `Basis: D3, D4, D13` `Verify:` isolated `contracts.ts` typecheck exits 0 and the comment carries the citation.
- [ ] Use path-shaped region keys so the nested `go_live.config_sync_smoke` region is expressible. `Basis: D3, D5` `Verify:` the fragment resolver returns `properties.go_live.properties.config_sync_smoke` for that key.
- [ ] Add the D9 `builds` discriminated union and narrow `BuildResourceKey` to the four identifier literals. `Basis: D8, D9, D11` `Verify:` isolated `contracts.ts` typecheck exits 0; a call passing `"provisioned"` to `persistBuildResource` fails to compile.
- [ ] Add `provisioned` + `dependentRequired` to `project-deploy.schema.json`; `_schema_version` unchanged. `Basis: D8, D9` `Verify:` a test asserting a `provisioned: true` config missing one identifier fails validation and the error text names it.
- [ ] Add the preservation reader; reuse `INVALID_CONFIG`, add no halt code. `Basis: D2, D5` `Verify:` `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` covers fresh, current-enriched, legacy-enriched, malformed-YAML, and malformed-region.
- [ ] Place the preservation read at the top of `runPrep`'s `try`, above `assertArtifactAuthority` and `installReviewWrapper`. `Basis: D7` `Verify:` a test asserting that on a malformed existing deploy config, none of the review wrapper, `wrangler.jsonc`, or the deploy config is modified.
- [ ] Keep the `assertValidSchema` call at `deploy-core.ts:802` when switching to `writeYamlAtomic`. `Basis: D6, D7` `Verify:` the merged-config-invalid test asserts `wrangler.jsonc` is unmodified.
- [ ] Overlay `go_live.config_sync_smoke` as a nested merge preserving `durability_model`. `Basis: D4, D6` `Verify:` the current-enriched re-run test asserts `go_live.durability_model` is `config_declared` and `config_sync_smoke` is byte-equal to the pre-run value.
- [ ] Add a dedicated marker writer in `runBringUp`, called after the preview-trigger persist and before `triggerBuild`, firing whenever the marker is absent and all four identifiers are present. `Basis: D8, D11` `Verify:` the legacy complete-without-marker test asserts the marker is stamped even though no identifier changed.
- [ ] Record the I4 writer table as the D13 evidence in the implementation notes. `Basis: D13` `Verify:` every listed writer names a symbol and a line; no region assigned outside `projectConfigFromPrep` is missing.
- [ ] Decide and record the I3 test-wiring question explicitly — wire a `test:cf-workers-deploy` script into `framework:verify:core`, or state in `plan.md` why the gap is accepted. `Basis: D14` `Verify:` either `framework:verify:core` names the new script, or `plan.md` carries the accepted-gap statement.
- [ ] Drop the line-budget language from the W5 verify; keep `bun run skills:scan` at `failures=0`. `Basis: D12` `Verify:` scan summary matches the Step 0 baseline.

## Rebuttal Addendum

### Rebuttal Round 1

Slot B's position is executable and its execution order is very close to mine — independently so, which matters for two items below. I concede four points outright, hold one narrow disagreement, and press two gaps that B's position does not cover.

**Conceded — B caught a factual error in D6 that I also missed.**
B is right that deleting `writeYaml` orphans the `dump` import. Verified: `js-yaml` is imported as `{ dump, load }` at `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:5`; `dump` appears exactly once, at line 158 inside `writeYaml`; `load` appears once, at line 162 inside `readYaml`. D6's clause "so the `load`/`dump` imports remain" is wrong on `dump`. The implementation plan must correct it: delete `writeYaml`, drop `dump` from the import, keep `load`. Neither my position nor the planning synthesis caught this.

**Conceded — B's `ENOENT`-only absence rule is stricter than mine and should replace it.**
My position said "absent file → no projection," which invites a `try`/`catch` that silently absorbs `EACCES`, `EISDIR`, or a transient I/O failure into "this is a greenfield project" — the exact class of silent-absence bug this issue exists to fix, one layer down. B's rule (`b.md` item 2: only `ENOENT` means no prior artifact, propagate other filesystem errors unchanged) is correct and I adopt it.

**Conceded — B's critique of the manifest-to-fragment test is sharper than mine, and it exposes a contradiction in the planning checklist.**
D5 requires the schema fragments be *derived* from the manifest rather than maintained as a parallel list. W2 and W6 then both require a "manifest-to-fragment key-set equality test." If the fragments are derived from the manifest, that equality holds by construction and the test can never fail — it is a tautology, exactly as B says. My own checklist item ("the fragment resolver returns `properties.go_live.properties.config_sync_smoke`") was a weaker version of the same mistake: it asserts one hardcoded answer rather than the property that matters. B's replacement is the right one: assert that path resolution *fails* when a manifest entry names a path with no corresponding schema fragment. That is the only version of this test that catches the real defect — a manifest entry added without a schema home. The implementation plan should replace the W2/W6 equality item with B's resolution-failure assertion and record why.

**Conceded — B's `provisioned?: never` arm is the better union shape.** I probed with `{ provisioned?: undefined }`, which works but reads as an accident; `never` states the exclusivity. No objection.

**Disagreement, narrow — deriving region presence rules from the current schema's `required` list.**
B's rule (`b.md` item 2 and risk 1) says a *required* owned region that is absent from an existing artifact must halt, while an absent optional region is omitted from the projection. I checked whether this breaks the migration case D2 exists to support, and it does not: `builds` has been root-`required` since the schema's first commit (`git show 7f4f1800:.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` line 5, when `_schema_version` was `const "1.0.0"`). Every real 1.x artifact carries `builds`. So B's rule and mine are behaviorally identical against every artifact that can actually exist today, and B's concrete worry — a present-but-structurally-broken `builds` must not become `{}` — is real.

Where I still disagree is the mechanism, not the worry. B's rule reaches into the *current* schema's root `required` list to decide how to treat an artifact written by an *earlier* schema. The planning brief's `## User Intent Snapshot` excludes exactly that coupling: "Do not make preservation conditional on the existing artifact validating against the *current* schema — that would exclude the migration case that motivates the work." B's version is a narrow instance of the excluded condition, currently harmless only because no schema version has ever made `builds` optional. The next schema revision that demotes a region to optional, or promotes a new one to required, silently changes preservation behavior on files written before it.

B's worry is fully covered without that coupling: absent region → omit from the projection; present region that fails its own schema fragment → halt naming the region. `builds: "garbage"` and `builds: {repo_connection_uuid: 7}` are both *present-and-malformed*, so both halt under the simpler rule. The only case the two rules treat differently is a genuinely absent `builds`, which no real artifact has.

Because the two rules are behaviorally identical today, I do not think this is worth a round-2 fork. My recommendation to the synthesizing slot: take the simpler rule (absence omits, presence-and-malformed halts) and record B's required/optional distinction as the tested case list, since B's test coverage demand — prove both the absent-optional and the malformed-required paths — is correct under either rule.

**Gap — B's checklist inherits both broken verification commands.**
`b.md` item 12 lists `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` and `bunx tsc --noEmit -p tsconfig.skills.json`. Neither works. The first matches zero files (Bun reads a bare argument as a name filter, not a path; it reports `280 files were searched`), so an executor following that line gets a clean exit from a suite that never ran — while B's own item 2 depends on observing a *failing* pre-fix run, which that command cannot produce. The second reports 157 errors today, 31 inside this skill and 15 of them pre-existing `halt()`-narrowing failures in `deploy-core.ts` itself; it can never pass and is not made to pass by this issue. This is not a disagreement with B's plan — B's plan is right and its verification layer cannot execute it. The fixes are the `./` prefix and the two-part gate in my Step 1 (isolated `contracts.ts` typecheck, which exits 0 today, plus a no-new-errors delta against a captured baseline).

**Gap — nothing runs the regression suite B is building.**
B's risk 5 rules out index maintenance, which I agree with, but the position does not address that `deploy-core.test.ts` is referenced by no `package.json` script and is not in the `framework:verify:core` chain. B's items 5 and 9 add substantial behavioral coverage whose only trigger is a human typing the path. The acceptance criterion "regression coverage locks both directions" is materially weaker if nothing runs the lock. My recommendation stands: one `test:cf-workers-deploy` script chained into `framework:verify:core`, or an explicit recorded decision to accept the gap. Either is fine; silence is not.

**Independent convergence worth recording for the synthesizing slot.**
Three items were reached separately by both slots and should be treated as settled rather than re-argued: `go_live.config_sync_smoke` is owned by `bring_up` despite its `go_live.*` path (my I4 table, B's item 1 assignment); the preservation read belongs above `installReviewWrapper`, not merely above the `wrangler.jsonc` write as D7 states (my I7, B's item 3); and the existing full-schema check at `deploy-core.ts:802` must survive the switch to `writeYamlAtomic` (my I8, B's item 3). Given F10 — two consultants previously produced two different wrong owner attributions for these same regions — independent agreement on the counterintuitive `bring_up` owner is the strongest evidence available short of the W6 assignment-site audit, which I already ran and recorded.

**One boundary to hold in B's plan.**
B proposes to "factor only the minimum shared YAML-loading primitive needed by the preservation reader and `readProjectConfig`" (`b.md` item 3). D10 scopes the change to `readProjectConfig` and says `readYaml` and the registry read stay unchanged. Adding a parse-only helper alongside `readYaml` is compliant; reshaping `readYaml` itself is not, and `readYaml` still carries the registry's validation through `assertValidSchema` at `deploy-core.ts:163`. Keep the new helper additive.

### Rebuttal Round 2

Answering `## Frozen Fork Brief - implementation-round-2` in `implementation/plan.md`. I concede F1 to the existing-precedence claim, offer a merged rule for F2 that keeps B's halt without B's coupling, and hold F3 with new evidence.

**F1 - Concede to existing-precondition-first. This is not a safety fork; treating it as one would trade a real diagnostic for a stylistic preference.**

Verified in this pass: `assertArtifactAuthority` performs only reads — `checkSitemapFinalizer` inspects the build root and `readPackageScripts` reads `package.json`, and both failure paths call `halt` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:269-287`). The first mutation in `runPrep` is `installReviewWrapper`, which `mkdir`s and `copyFile`s the wrapper (`deploy-core.ts:221-227`), called at `deploy-core.ts:800`. So every position between the top of the `try` and line 800 satisfies D7's no-write guarantee identically. My round-1 phrasing ("first thing inside the `try`") was reasoning about structure — I wanted the read placed where it could not drift between lines 800 and 805 — and I stated a placement stronger than the property I was protecting.

Once the no-write property is equal, the decision turns on which halt an operator should see when both inputs are bad, and there the evidence favors B:

1. The two halts differ in remedy. An `assertArtifactAuthority` halt is actionable: fix the finalizer pair, or point `build_command` at a script that invokes `astro build`. A preservation halt is deliberately fail-closed, and the planning brief excludes the obvious repair — "Permitting hand-edits of the deploy config as an alternative remedy" is a `## Non-Goals` entry. Surfacing the dead-end halt ahead of the actionable one pushes the operator toward the excluded remedy on their first read.
2. `assertArtifactAuthority` is a project-eligibility gate that does not read the existing artifact at all. A project that fails it is not a candidate for prep regardless of what its deploy config contains, so ordering it first states the precondition hierarchy correctly rather than incidentally.
3. Reordering it changes the observable halt for projects that have nothing to do with this issue, against an inherited `Complexity posture` of "the lowest net complexity change that satisfies the issue."

Adopting B's order: `assertArtifactAuthority` → preservation read/validation → `projectConfigFromPrep(handoff, projection)` → `installReviewWrapper` → `wranglerConfigFromProject` → keep the `assertValidSchema` at `deploy-core.ts:802` → `wrangler.jsonc` write → `writeYamlAtomic`. One drafting request for the synthesizing slot: state D7's obligation in the implementation plan as **"after `assertArtifactAuthority`, before `installReviewWrapper`"** rather than as "above the `wrangler.jsonc` write." D7's own wording names line 805 as the barrier, and an executor reading it literally can place the read at line 804 and still satisfy D7 while leaving a freshly copied review wrapper on disk beside an untouched deploy config. The fork is resolved; the checklist wording that made it reachable is not, unless it is written down.

**F2 - Neither claim as stated. Derive presence expectation from the manifest, not from the current schema's `required` list and not from structure alone.**

I concede the substance of B's worry and withdraw my rule's handling of it. My round-1 rule — absent region omitted, present-and-malformed region halts — silently repairs an artifact whose `builds` key is missing entirely: prep would construct `builds: {}`, the merged config would pass full-schema validation (`builds` is root-required but carries no member `required` list and only `additionalProperties: false`, verified at `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` root `required` and `properties.builds`), the write would succeed, and the next `runBringUp` would re-provision the repository connection and both triggers. That is this issue's headline harm delivered through the fix. The planning brief forbids it directly: "Preservation must not silently repair a corrupt artifact." B is right that this case must halt.

I still hold the mechanism objection, and it is not academic. B's rule reads the *current* schema's root `required` list to classify an artifact written by an *earlier* schema. Today that is invisible: `builds` has been root-required since the schema's first commit. The hazard is forward. The next schema revision that promotes a new downstream-owned region to root-required converts every artifact written before that revision into a preservation halt on the next prep run — fleet-wide, silently, with no edit to the preservation reader and no test failing. That is the same defect class this issue exists to close, one version forward, and it sits beside the `additionalProperties: false` hazard the planning synthesis already recorded as residual (`planning/plan.md` `## Addendum Log`, 2026-08-07 synthesis entry).

The merged rule that keeps B's halt without the coupling: **put the presence expectation on the manifest entry.** The D3 manifest already carries a primary owner plus a sanctioned-writer set per region, and D5 already derives the schema fragments from it. Add one field per entry declaring whether the region is expected to be present in any artifact this producer has ever written:

- `builds` - expected present. Absent → halt naming the region and the config path, reusing `INVALID_CONFIG` (no new halt code, per I11).
- `go_live.config_sync_smoke` - not expected. Absent → omit from the projection.
- `review` - not expected. Absent → omit from the projection.

This is behaviorally identical to B's rule against every artifact that exists today and against every artifact the current schema can describe, so it costs nothing on the case B is protecting. It differs only in what happens when the schema next changes: under B's rule preservation behavior changes as a side effect of a `required` edit in a different file; under this rule it changes only when someone edits the manifest entry, which is a reviewable line in the single source of ownership D3 established. It also keeps the manifest as the one authority the preservation reader consults for both fragments and presence, rather than splitting the reader's policy across the manifest and the schema root — the same one-authority argument D9 used to reject a second runtime consistency branch.

Test coverage is unchanged from what B demanded and I already agreed to: prove the absent-optional path (a valid artifact with no `review` block preserves `builds` and omits `review`) and prove the absent-expected path (an artifact with no `builds` key halts naming `builds`), plus the present-and-malformed halt for each region.

**F3 - Hold: register the suite. New evidence in this pass makes the registration cheaper and more conventional than my round-1 argument claimed.**

Three facts I did not have in round 1, all from `package.json` in this pass:

1. `framework:verify:core` already chains three scripts of exactly the shape I am proposing — `test:ahrefs-env-runner`, `test:ahrefs-client`, and `test:index-urls-runner` are each `bun test ./<path>.test.ts` (`package.json` lines 67, 68, 70). Registering `test:cf-workers-deploy` is not a new pattern in the chain; it is the fourth instance of an existing one, including the `./` prefix these three already carry and my I2 finding independently rediscovered.
2. The runtime cost is measured, not estimated: the suite runs 91 tests in 1195 ms on the current tree. Against a chain of roughly sixty steps that includes `bun run framework:verify`'s full hook, contract, docs, scan, and fixture passes, that is not a material expansion of root verification runtime.
3. The planning brief's scope exclusion does not reach this. `## Doc/Code Tensions` says "Wiring a script is out of scope here" inside the entry titled "no wired **typecheck** for this skill," and the sentence it closes is about `tsconfig.skills.json` and `skills:typecheck`. There is no exclusion of test wiring anywhere in `## Non-Goals` or `## User Intent Snapshot`, and W5 already makes `bun run framework:verify` a required gate for this issue, so the root chain is already a surface this work touches.

Against that, B's cost is "expands root verification scope and runtime," which the measurement answers, and the benefit is a narrower diff by one `package.json` line and one chain entry.

The decisive point is the acceptance criterion, not the diff size. `planning/plan.md` `## Acceptance Criteria` includes "Regression coverage locks both directions, and each preservation test is confirmed to fail against the unfixed behavior." The second clause is satisfied at implementation time by D14's red-first requirement. The first clause is a *standing* property, and a lock that no automated gate executes stops being a lock the first time someone edits `projectConfigFromPrep` without remembering this issue. `package.json` names `dev-cf-workers-deploy` exactly once today, in `test:migrate-deploy-workers:typecheck`, whose file list covers `scripts/libraries/cf-rest.ts` and neither `deploy-core.ts` nor `contracts.ts` — and that script is itself not in the `framework:verify:core` chain. So the current state is not "this skill's tests run somewhere else"; it is "nothing runs them."

My round-1 formulation stands unchanged and I do not want it read as softer than it is: registering, or an explicit recorded acceptance of the gap, are both legitimate outcomes; leaving it unaddressed is not. If the synthesizing slot chooses B's path, the implementation plan must carry a checklist item whose `Verify:` is the presence of that written acceptance in `plan.md`, so the gap is a recorded decision rather than an omission a later reader mistakes for oversight.

**No further forks.** F1 is conceded outright. F3 is a live disagreement but a bounded one — both outcomes are executable and my round-1 position already named B's as acceptable when recorded, so it needs a synthesis ruling, not another round. F2's merged rule resolves the only mechanism objection I raised while adopting B's behavior, so if the synthesizing slot takes it, nothing about F2 remains open.

## Fidelity Audit

Pending.

## Addendum Log

- 2026-08-07: Placeholder file created during portable seed import.
- 2026-08-07: Slot A implementation rebuttal round 1 written against slot B's independent position. Conceded the D6 `dump`-import error, the `ENOENT`-only absence rule, the manifest-to-fragment tautology, and the `provisioned?: never` arm. Held one narrow disagreement on deriving region presence from the current schema's `required` list, verified against the schema's first commit and recommended for resolution without a round-2 fork.
- 2026-08-07: Slot A implementation rebuttal round 2 written against the frozen fork brief. F1 conceded to existing-precondition-first after verifying `assertArtifactAuthority` performs no writes and `installReviewWrapper` is the first mutation; requested D7's barrier be restated as `installReviewWrapper`. F2 answered with a merged rule placing the presence expectation on the D3 manifest entry rather than on the current schema's root `required` list. F3 held with three new `package.json` facts: three existing `bun test ./...` chain entries, a measured 1195 ms / 91-test cost, and confirmation that the planning brief's scope exclusion covers typecheck wiring only.
- 2026-08-07: Slot A independent implementation position written. Findings I1-I13 grounded against live surfaces in this pass; the D13 writer table (I4), the `provisioned` type-hole probe (I5), and the two unrunnable verification commands (I1, I2) were verified by execution, not inspection alone.
