# Planning Brief

Imported seed: `issues/open/deploy-descriptor-path.md`

## User Intent Snapshot

- **Requested change:** Fix the `dev-cf-workers-deploy` input manifest so the skill's own documented Cloudflare Workers Builds values (`root_directory: "/"`, `output_dir: "dist"`) pass handoff schema validation and the `deployment-prep` phase can dispatch through the canonical spawn lane.
- **Outcome sought:** A prep handoff filled with the skill's canonical values validates and spawns; the generic `type: path` guard stays fully strict for every genuinely-local input.
- **Why this matters now:** A consumer project (`local-business-website` v5.1.0, index 27) is hard-blocked at `deployment-prep`; the defect reproduces for every consumer deploying through `dev-cf-workers-deploy`.
- **Constraints and exclusions:** Do not relax the generic `type: path` existence/repo-relative check; do not fabricate local folders to satisfy it; `project_root` stays `type: path`; no consumer-app remediation.
- **Decision trigger:** Planning is done when the retype approach, its blast surfaces, and its regression coverage are settled into an execution-ready decision.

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

Additional finding from the import grounding pass (not in the seed): `root_directory` also has a **local** consumption — `deploy-core.ts:226` resolves it against `project_root` via `configuredBuildRoot` to locate `package.json` and the sitemap finalizer pair during preflight (`assertArtifactAuthority`). That local use resolves relative to `project_root`, not the monorepo root, so the current gate check is wrong for it anyway; retyping shifts local-existence detection for non-`"/"` values from the dispatch gate to deploy-core's own preflight halts (`INVALID_CONFIG`), which already cover missing files.

## Scope

- The `type: path` declarations for `root_directory` and `output_dir` in the `dev-cf-workers-deploy` **`prep` variant only** (`.claude/skills/dev-cf-workers-deploy/SKILL.md:57-62`). Live manifest check: `bring_up` and `go_live` variants do not declare these fields — the seed's "by inspection, bring_up/go_live" scope line diverged from live code (see Doc/Code Tensions).
- The removal of both fields from the forced `verified_inputs` set (a consequence of the retype, via `requiresVerification`).
- The resulting ability to dispatch `deployment-prep` through the canonical spawn lane.

## Non-Goals

- No change to the generic `type: path` existence/repo-relative check for any genuinely-local input.
- No new validator input-type (descriptor type) in this issue — deferred unless a second skill needs a remote descriptor (operator-locked; see Decision Framing).
- No `project_root` change: it is a real local path; its absolute-Windows-path error is resolved operator-side by placement (e.g. under `.temp/`).
- No consumer-app remediation, no fabricated local folders, no monorepo-vs-dedicated-repo positioning.

## Deliverables

- Retyped `output_dir` and `root_directory` manifest entries (`type: path` → `type: string`) in the `prep` variant of `.claude/skills/dev-cf-workers-deploy/SKILL.md`, with descriptions updated to state they are Cloudflare Workers Builds descriptors.
- Regression test asserting: a prep handoff carrying `root_directory: "/"` and `output_dir: "dist"` validates; a `project_root` pointing at a non-existent local path still fails; retyped fields are no longer forced into `verified_inputs`.
- Any consequential updates to grounding docs (`reference-index.md` row accuracy) if the retype changes an indexed description.

## Inputs Reviewed

- Imported seed report: `issues/open/deploy-descriptor-path.md` (also the lifecycle `seed_path`).
- Live surfaces re-resolved during import: see Grounding Anchors.

## Findings

- All seed-cited line anchors resolved and confirmed live (validator, resolver, deploy-core, shared renderer).
- Seed scope divergence: mistyped fields exist only in the `prep` variant; `bring_up`/`go_live` declare only `project_root`, `project_config_path`, `registry_path` (all correctly `type: path`).
- New: `root_directory` dual consumption (local preflight resolution at `deploy-core.ts:226` plus remote descriptor emission), covered by deploy-core's own `INVALID_CONFIG` halts after retype.
- `validateStringInput` (`validate-handoff-schema.ts:713-716`) is the honest post-retype check: non-empty string.

## Decision Framing

- **Settled (operator-locked at grill):** option (a) retype-now is the direction; the general descriptor input-type (b) is deferred and not debated in this issue. The shifted local preflight posture for non-`"/"` `root_directory` values is accepted — deploy-core's `INVALID_CONFIG` halts are the guard; no compensating gate check is added. The two retyped fields' manifest descriptions are rewritten to state Cloudflare Workers Builds remote-descriptor semantics.
- **Open for consultants:** exact regression-test placement and harness (candidate: alongside `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts` conventions); wording of the retyped descriptions; whether the `reference-index.md` rows need touching.

## Detailed Checklist

### Workstream 1: Manifest retype

- [ ] Change `output_dir` from `type: path` to `type: string` in the `prep` variant (`.claude/skills/dev-cf-workers-deploy/SKILL.md:57-59`).
- [ ] Change `root_directory` from `type: path` to `type: string` in the `prep` variant (`SKILL.md:60-62`).
- [ ] Update both descriptions to name them as Cloudflare Workers Builds descriptors (remote clone semantics), preserving existing description style.
- [ ] Confirm `project_root` (`SKILL.md:24-26`) is untouched in all three variants.
- [ ] Confirm no other variant or optional entry declares either field.

### Workstream 2: Verification and regression

- [ ] Regression: prep handoff with `root_directory: "/"`, `output_dir: "dist"` passes `validateHandoffSchema`.
- [ ] Regression: `project_root` pointing at a non-existent local path still fails validation.
- [ ] Regression: retyped fields no longer trip `requiresVerification` / forced `verified_inputs` membership.
- [ ] Regression: empty-string values for the retyped fields still fail (`validateStringInput` non-empty rule).
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.

### Workstream 3: Preservation constraints

- [ ] `validatePathInput`, `validatePathSecurity`, `resolveRepoPathField` unchanged.
- [ ] `deploy-core.ts` and `cf-workers-deploy/index.ts` unchanged (their consumption already treats the values as strings).
- [ ] All other skills' `type: path` inputs unaffected.

## Acceptance Criteria

- [ ] Dispatching `dev-cf-workers-deploy` `prep` with `root_directory: "/"` and `output_dir: "dist"` passes handoff schema validation.
- [ ] `root_directory` and `output_dir` are no longer subject to local-existence or repo-relative checks, because their declared type reflects that they are descriptors.
- [ ] `project_root` remains `type: path` and continues to be existence-checked.
- [ ] The `type: path` guard is unchanged for all genuinely-local inputs across every skill.
- [ ] A regression test asserts the passing prep handoff and the still-failing non-existent `project_root`.

## Done Means

A consumer can dispatch `deployment-prep` through the canonical spawn lane with the skill's documented Cloudflare values, and every real local-path input everywhere is still guarded exactly as before.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for the deploy skill, validator, and paths rows (read, partial: rows matching the deploy/validator surfaces only).
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` - live input manifest; confirmed `prep`-only declaration of the mistyped fields.
- `.claude/hooks/validation/validate-handoff-schema.ts` - `validatePathInput`, `validateStringInput`, `requiresVerification` contracts.
- `.claude/hooks/infrastructure/paths.ts` - `resolveRepoPathField` monorepo-root resolution.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - `configuredBuildRoot` `"/"` special case; verbatim `assetsDirectory` pass-through; local preflight consumption of `root_directory`.
- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` - `renderWorkersStaticAssetsConfig` verbatim `assets.directory` write.

## Doc/Code Tensions

1. **Seed scope vs live manifest (diverged):** the seed scopes the mistyped declarations to "`prep` (and, by inspection, `bring_up`/`go_live`) variants"; the live manifest declares `output_dir`/`root_directory` only under `prep` (`SKILL.md:57-62`). Resolved: scope is `prep`-only.
2. **Seed evidence vs live consumption (new tension):** the seed treats `root_directory` purely as a remote descriptor; live `deploy-core.ts:226` also consumes it locally (resolved against `project_root`) for preflight. Resolved: it is a dual-use descriptor whose local guarantees live in deploy-core's own preflight halts, so the retype loses no enforced safety.
3. **Skill prose vs manifest type (confirmed from seed):** the skill's Purpose prose treats `root_directory`/`output_dir` as Cloudflare Workers Builds parameters while the manifest types them as local paths. Resolved framework term: input-type mismatch (descriptor mistyped as path), not a path-resolution bug.
4. **Validation doctrine vs observed behavior (confirmed from seed):** the handoff gate doctrine ("protect dispatch from bad inputs") is sound; it is applied through a mislabel — the gate is pointed at the wrong kind of value, not too strict.

## Addendum Log

- Imported from portable seed `issues/open/deploy-descriptor-path.md`; all cited anchors re-resolved live; one scope divergence (prep-only) and one new dual-consumption finding recorded.
- Grill round 1: operator locked retype-now, accepted the runtime-halt preflight posture, and included descriptor-semantics description updates.
