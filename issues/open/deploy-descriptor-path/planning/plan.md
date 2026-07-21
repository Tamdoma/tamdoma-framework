# Planning Brief

Imported seed: `issues/open/deploy-descriptor-path.md`
Status: Synthesized — awaiting approval to begin implementation planning.

## User Intent Snapshot

- **Requested change:** Fix the `dev-cf-workers-deploy` input manifest so the skill's own documented Cloudflare Workers Builds values (`root_directory: "/"`, `output_dir: "dist"`) pass handoff schema validation and the `deployment-prep` phase can dispatch through the canonical spawn lane.
- **Outcome sought:** A prep handoff filled with the skill's canonical values validates and spawns; the generic `type: path` guard stays fully strict for every genuinely-local input.
- **Why this matters now:** A consumer project (`local-business-website` v5.1.0, index 27) is hard-blocked at `deployment-prep`; the defect reproduces for every consumer deploying through `dev-cf-workers-deploy`.
- **Constraints and exclusions:** Do not relax the generic `type: path` existence/repo-relative check; do not fabricate local folders to satisfy it; `project_root` stays `type: path`; no consumer-app remediation.
- **Decision trigger:** Planning is done when the retype approach, its blast surfaces, and its regression coverage are settled into an execution-ready decision. (Met by this synthesis.)

## Observed Symptom

`validateHandoffSchema(filled_prep_handoff, 'dev-cf-workers-deploy')` returns `valid: false` with three errors against a fully-filled prep handoff carrying the skill's own documented values:

```
- Invalid path for input project_root: absolute Windows paths not allowed
- Input path "output_dir" references non-existent file: dist
- Invalid path for input root_directory: must be repo-relative
```

No set of values both passes the validator and produces a correct Cloudflare config. `output_dir` is irreconcilable: the value that passes the validator (an existing local folder) is written verbatim into `wrangler.jsonc` and is wrong inside Cloudflare's server-side clone, and vice-versa.

## Expected Behavior

A skill's required inputs, set to the values that skill documents and consumes correctly, pass that skill's handoff validation and dispatch. The validator catches missing or wrong inputs — it does not reject a skill's canonical inputs.

## Violated Framework Intent

The `type: path` existence-and-repo-relative check guarantees a skill is never dispatched against local files that do not exist — sound for real local inputs. The intent is violated by applying that guard to inputs that are not local paths: `root_directory` and `output_dir` are Cloudflare Workers Builds descriptors describing folders inside Cloudflare's server-side clone of the connected GitHub repo.

## Broken Systemic Contract

An input's declared type must match what the input actually is. `root_directory` and `output_dir` are typed `path` but are Cloudflare build descriptors, so the skill's own required values are structurally guaranteed to fail the shared handoff validator. Verified code facts:

1. `validatePathInput` (`.claude/hooks/validation/validate-handoff-schema.ts:699-711`) runs `validatePathSecurity` then `fs.existsSync(resolveRepoPathField(value))`; `resolveRepoPathField` (`.claude/hooks/infrastructure/paths.ts:137-160`) resolves against the monorepo root with no notion of remote-repo descriptors.
2. `deploy-core.ts:182-183` special-cases `root_directory === "/"` as "the repo root" — the same string `path-security` forbids as not repo-relative.
3. `output_dir` flows verbatim: `deploy-core.ts:249` (`assetsDirectory: config.worker.output_dir`) → `cf-workers-deploy/index.ts:105` (`assets.directory: input.assetsDirectory`), no transformation.
4. Because they are `type: path`, `requiresVerification` (`validate-handoff-schema.ts:803-805`) forces both fields into `verified_inputs`, requiring the orchestrator to "verify" descriptors it cannot meaningfully verify.

`root_directory` is a dual-use descriptor: besides the remote emission, `deploy-core.ts:226` resolves it against `project_root` via `configuredBuildRoot` to locate `package.json` and the sitemap finalizer pair during preflight (`assertArtifactAuthority`). That local use resolves relative to `project_root`, not the monorepo root, so the current gate check was verifying the wrong filesystem location even when it passed; after the retype, local-existence detection for non-`"/"` values lives in deploy-core's own `INVALID_CONFIG` preflight halts, which fire before any external mutation.

## Scope

- The `type: path` declarations for `root_directory` and `output_dir` in the `dev-cf-workers-deploy` **`prep` variant only** (`.claude/skills/dev-cf-workers-deploy/SKILL.md:57-62`). Live manifest re-confirmed this pass: the `prep` variant carries seventeen required entries; `bring_up` and `go_live` do not declare either field.
- The removal of both fields from the forced `verified_inputs` set (a consequence of the retype, via `requiresVerification`).
- One regression extension to the existing typed-input vocabulary test.
- The resulting ability to dispatch `deployment-prep` through the canonical spawn lane.

## Non-Goals

- No change to the generic `type: path` existence/repo-relative check for any genuinely-local input.
- No new validator input-type (descriptor type) in this issue — deferred unless a second skill needs a remote descriptor (operator-locked).
- No `project_root` change: it is a real local path; its absolute-Windows-path error is resolved operator-side by placement (e.g. under `.temp/`).
- No new test file, no `hooks:selftest` wiring, no new `reference-index.md` row (settled at synthesis; see Judge Synthesis).
- No consumer-app remediation, no fabricated local folders, no monorepo-vs-dedicated-repo positioning.
- No edits to `validate-handoff-schema.ts`, `paths.ts`, `path-security.ts`, `deploy-core.ts`, or `cf-workers-deploy/index.ts`.

## Deliverables

- Retyped `output_dir` and `root_directory` manifest entries (`type: path` → `type: string`) in the `prep` variant of `.claude/skills/dev-cf-workers-deploy/SKILL.md`, with descriptions rewritten to state Cloudflare Workers Builds descriptor semantics.
- Regression coverage added to `.claude/hooks/tests/test-input-manifest-vocabulary.ts` (already registered in `hooks:selftest`): a complete prep handoff fixture proving all four boundaries with diagnostic-specific assertions.
- A spot-check (expected no-op) of the `reference-index.md` rows for the deploy skill and the vocabulary test.

## Inputs Reviewed

- Imported seed report: `issues/open/deploy-descriptor-path.md` (also the lifecycle `seed_path`).
- Both planning consultant files (`planning/claude.md`, `planning/codex.md`): independent positions, round-1 rebuttals, and operator-requested round-2 rebuttals.
- Live surfaces re-resolved during import, positions, rebuttals, and this synthesis pass: see Grounding Anchors.

## Findings

- All seed-cited line anchors resolved and confirmed live (validator, resolver, deploy-core, shared renderer).
- Seed scope divergence: mistyped fields exist only in the `prep` variant; `bring_up`/`go_live` declare only `project_root`, `project_config_path`, `registry_path` (all correctly `type: path`).
- The retype is behavior-complete with zero validator edits: `validateStringInput` (`validate-handoff-schema.ts:713-716`) enforces non-empty string, and `requiresVerification` keying on `type === 'path' || source === 'deliverable'` automatically drops both fields from forced `verified_inputs`.
- The skill-local deploy schema already declares both fields as JSON strings (`.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json:53-54`); the input manifest was the only layer ever calling them paths.
- `hooks:selftest` in `package.json` is an explicit per-file command chain — new test files require manual wiring; `test-input-manifest-vocabulary.ts` is already registered and already builds live `dev-cf-workers-deploy` handoffs through `validateHandoffSchema` with a `.spec/`-rooted fixture helper (`deployHandoff`, `createFixture`, `FIXTURE_ROOT_RELATIVE`).
- The live `prep` variant carries **seventeen** required entries (re-counted at synthesis); fixture completeness must be derived from the live manifest, never a hard-coded count.

## Judge Synthesis

Both consultants converged on an identical production change from independent evidence; the only real fork was test placement, and it closed by concession before synthesis.

- **Production change (unanimous, adopted):** retype the two `prep` entries to `type: string` with descriptor-semantics descriptions; touch no validator, resolver, or runtime code. Codex's supporting anchors (skill-local JSON schema, input-manifest `Type Reference` vocabulary) and Claude's behavior-completeness proof (`validateStringInput` + `requiresVerification`) jointly establish the retype is minimal and complete.
- **Test placement (fork, resolved to Codex):** Claude initially proposed a new `test-validate-handoff-deploy-descriptors.ts` on the temp-project-root pattern, assuming runner auto-discovery. Live `package.json` refutes the assumption; Claude conceded in round 1 and Codex's rebuttal independently established the same three grounds (explicit runner enumeration, needless index row, vocabulary-file ownership). Adopted: extend `test-input-manifest-vocabulary.ts`.
- **Fixture completeness rule (Codex correction + refinement, adopted):** the prep fixture stays an *explicit* handoff filling every live required entry (seventeen today), validated against the live manifest, with no assertion hard-coding the count and no dynamic auto-fill — a future required-field addition must fail loudly until the fixture is deliberately updated.
- **Diagnostic assertions (Claude refinement, adopted):** failing cases assert the specific expected diagnostics (local-existence error for `project_root`, non-empty-string error for the descriptors), not just `valid: false`, so a fixture defect cannot masquerade as coverage.
- **Description wording guard (Codex risk note, adopted):** the `root_directory` description states Cloudflare descriptor semantics and the `"/"` repo-root convention without claiming the field has no local consumer — deploy-core preflight still resolves it locally.

No fork required a user call; nothing in either file was discarded for cause.

## Decision

Retype `output_dir` and `root_directory` to `type: string` in the `prep` variant of `.claude/skills/dev-cf-workers-deploy/SKILL.md` with descriptor-semantics descriptions, and lock the behavior with an explicit, live-manifest-validated prep-handoff regression extension in `.claude/hooks/tests/test-input-manifest-vocabulary.ts`. No other surface changes.

## Detailed Checklist

### Workstream 1: Manifest retype

- [ ] Change `output_dir` from `type: path` to `type: string` in the `prep` variant (`.claude/skills/dev-cf-workers-deploy/SKILL.md:57-59`).
- [ ] Change `root_directory` from `type: path` to `type: string` in the `prep` variant (`SKILL.md:60-62`).
- [ ] Rewrite both descriptions with Cloudflare Workers Builds descriptor semantics (remote clone resolution); for `root_directory`, retain the `"/"` repo-root convention and do not claim the field has no local consumer.
- [ ] Keep description length and tone consistent with sibling entries.
- [ ] Confirm `project_root` and `project_config_path` remain `type: path` in all variants.
- [ ] Confirm no other variant or optional entry declares `output_dir` or `root_directory`.

### Workstream 2: Regression extension (`test-input-manifest-vocabulary.ts`)

- [ ] Extend `createFixture` to create the prep-required local files (`project_root` directory, `project_config_path` file) under the existing `FIXTURE_ROOT_RELATIVE` root.
- [ ] Add an explicit prep handoff fixture filling every required entry of the live `prep` variant (seventeen today — derive from the live manifest, never hard-code the count in prose or assertions), with `root_directory: "/"`, `output_dir: "dist"`, and `verified_inputs` listing only `project_root` and `project_config_path`.
- [ ] Assert: the canonical prep handoff → `valid: true` with no error mentioning `output_dir`, `root_directory`, or their `verified_inputs` membership.
- [ ] Assert: `project_root` pointing at a non-existent local path → `valid: false` with the specific local-existence diagnostic (`references non-existent file`).
- [ ] Assert: empty-string `output_dir` and empty-string `root_directory` → `valid: false` with the specific non-empty-string diagnostic (`string cannot be empty`).
- [ ] Do not auto-fill fixture entries from the manifest; a future required-field addition must fail loudly until the fixture is deliberately updated.

### Workstream 3: Verification

- [ ] Run the focused vocabulary test file directly, then `bun run hooks:typecheck` and `bun run hooks:verify`.
- [ ] Spot-check `reference-index.md` rows for `.claude/skills/dev-cf-workers-deploy/` and `.claude/hooks/tests/test-input-manifest-vocabulary.ts`; leave unchanged unless row text names the old types or described ownership shifts (expected no-op).

### Workstream 4: Preservation constraints

- [ ] `validatePathInput`, `validatePathSecurity`, `validateStringInput`, `requiresVerification`, `resolveRepoPathField` unchanged.
- [ ] `deploy-core.ts` and `cf-workers-deploy/index.ts` unchanged (their consumption already treats the values as strings).
- [ ] No new test file, no `hooks:selftest` edit, no new `reference-index.md` row.
- [ ] All other skills' `type: path` inputs unaffected.

## Acceptance Criteria

- [ ] Dispatching `dev-cf-workers-deploy` `prep` with `root_directory: "/"` and `output_dir: "dist"` passes handoff schema validation.
- [ ] `root_directory` and `output_dir` are no longer subject to local-existence, repo-relative, or forced `verified_inputs` checks, because their declared type reflects that they are descriptors.
- [ ] `project_root` remains `type: path` and continues to be existence-checked, asserted via its specific diagnostic.
- [ ] Empty-string descriptor values still fail with the non-empty-string diagnostic.
- [ ] The `type: path` guard is unchanged for all genuinely-local inputs across every skill.
- [ ] The regression lives in `test-input-manifest-vocabulary.ts` and runs under the existing `hooks:selftest` registration; `bun run hooks:verify` passes.

## Done Means

A consumer can dispatch `deployment-prep` through the canonical spawn lane with the skill's documented Cloudflare values, and every real local-path input everywhere is still guarded exactly as before.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for the deploy skill, validator, paths, and vocabulary-test rows (read, partial: rows matching those surfaces only).
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` - live input manifest; `prep`-only declaration of the mistyped fields; seventeen required prep entries re-confirmed at synthesis.
- `.claude/hooks/validation/validate-handoff-schema.ts` - `validatePathInput`, `validateStringInput`, `requiresVerification` contracts re-confirmed at synthesis.
- `.claude/hooks/infrastructure/paths.ts` - `resolveRepoPathField` monorepo-root resolution.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - `configuredBuildRoot` `"/"` special case; verbatim `assetsDirectory` pass-through; local preflight consumption of `root_directory`.
- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` - `renderWorkersStaticAssetsConfig` verbatim `assets.directory` write.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` - both fields already declared JSON strings.
- `.claude/docs/input-manifests.md` - `Type Reference` / `Path Security Rules` vocabulary.
- `.claude/hooks/tests/test-input-manifest-vocabulary.ts` - `deployHandoff`, `createFixture`, `FIXTURE_ROOT_RELATIVE`; the adopted regression home.
- `package.json` - `hooks:selftest` explicit per-file runner chain.

## Doc/Code Tensions

1. **Seed scope vs live manifest (diverged):** the seed scopes the mistyped declarations to "`prep` (and, by inspection, `bring_up`/`go_live`) variants"; the live manifest declares `output_dir`/`root_directory` only under `prep` (`SKILL.md:57-62`). Resolved: scope is `prep`-only.
2. **Seed evidence vs live consumption (new tension):** the seed treats `root_directory` purely as a remote descriptor; live `deploy-core.ts:226` also consumes it locally (resolved against `project_root`) for preflight. Resolved: it is a dual-use descriptor whose local guarantees live in deploy-core's own preflight halts, so the retype loses no enforced safety.
3. **Skill prose vs manifest type (confirmed from seed):** the skill's Purpose prose treats `root_directory`/`output_dir` as Cloudflare Workers Builds parameters while the manifest types them as local paths. Resolved framework term: input-type mismatch (descriptor mistyped as path), not a path-resolution bug.
4. **Validation doctrine vs observed behavior (confirmed from seed):** the handoff gate doctrine ("protect dispatch from bad inputs") is sound; it is applied through a mislabel — the gate is pointed at the wrong kind of value, not too strict.
5. **Consultant assumption vs live runner (diverged, resolved pre-synthesis):** Claude's independent position assumed test-file auto-discovery; live `package.json` `hooks:selftest` is an explicit per-file chain. Resolved: regression placement is the already-registered `test-input-manifest-vocabulary.ts`.

## Addendum Log

- Imported from portable seed `issues/open/deploy-descriptor-path.md`; all cited anchors re-resolved live; one scope divergence (prep-only) and one new dual-consumption finding recorded.
- Grill round 1: operator locked retype-now, accepted the runtime-halt preflight posture, and included descriptor-semantics description updates.
- Planning synthesis: both positions plus round-1 and operator-requested round-2 rebuttals judged; production change unanimous; test-placement fork resolved to the vocabulary test; fixture-completeness and diagnostic-assertion refinements adopted; brief rewritten as the decision contract.
