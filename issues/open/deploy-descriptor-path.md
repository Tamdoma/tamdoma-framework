# Seeded Framework Issue

**Slug:** `P-draft-deploy-descriptor-path-typing`
**Ownership:** framework-owned
**Seeded from:** a Tamdoma consumer project attempting to dispatch the `deployment-prep` blueprint phase (`local-business-website` v5.1.0, index 27)
**Severity framing:** no bad deploy occurred and no incorrect artifact was produced — the defect *blocks* the deploy phase from dispatching through the canonical spawn lane; the harm is a hard, un-configurable stop, not a silent wrong result

## User Intent Snapshot

The operator reached the `deployment-prep` phase and wanted to dispatch `dev-cf-workers-deploy` (`deploy_action: prep`) through the canonical Agent spawn lane like every prior phase — orchestrator writes the handoff, PreToolUse validates it, the forked worker runs the skill. The operator supplied the skill's own documented Cloudflare Workers Builds values. They expected the handoff to validate and the phase to spawn.

## Observed Symptom

The prep handoff cannot be made valid. Running the handoff schema validator against a fully-filled prep handoff returns `valid: false` with three errors, two of which are structural and one of which is irreconcilable:

```
- Invalid path for input project_root: absolute Windows paths not allowed
- Input path "output_dir" references non-existent file: dist
- Invalid path for input root_directory: must be repo-relative
    (start with /.spec/, .spec/, /.claude/, .claude/, /.temp/, .temp/, or relative path)
```

The values that produced these errors are the skill's **own documented, correct** values: `root_directory: "/"`, `output_dir: "dist"`. There is no set of values that both passes the validator and produces a correct Cloudflare config (proof below).

## Expected Behavior

A skill's required inputs, set to the values that skill documents and consumes correctly, should pass that skill's handoff validation and dispatch. The validator's job is to catch *missing or wrong* inputs — not to reject a skill's canonical inputs.

## Violated Framework Intent

The handoff validator's `type: path` existence-and-repo-relative check exists to guarantee that a skill is never dispatched against local files that do not exist — a genuinely valuable guard for **real local inputs** (deliverables, config files, source trees). That intent is sound.

The intent is violated by **applying that guard to inputs that are not local paths at all.** `root_directory` and `output_dir` are Cloudflare Workers Builds *descriptors*: their values (`"/"`, `"dist"`) describe folders inside Cloudflare's server-side clone of the connected GitHub repo, not folders on the orchestrator's disk. Type-checking a remote descriptor as a local path guarantees a false negative for every correct value.

## Why This Is Framework-Owned

Every surface involved lives under `.claude/`:

- the input manifest that declares the mistyped fields (`dev-cf-workers-deploy/SKILL.md`),
- the generic validator that enforces `type: path` (`validate-handoff-schema.ts`),
- the path resolver that binds resolution to the monorepo root (`paths.ts`),
- the consumer of the fields that proves they are descriptors (`deploy-core.ts` + `cf-workers-deploy/index.ts`).

None are consumer-authored. The defect reproduces for **every consumer that deploys any project through `dev-cf-workers-deploy`** — it is not specific to this site, this account, or the monorepo-vs-dedicated-repo choice (verified: the failure is approach-independent; see Evidence).

## Broken Systemic Contract

**An input's declared type must match what the input actually is. `root_directory` and `output_dir` are typed `path` but are Cloudflare build descriptors, so the skill's own required values are structurally guaranteed to fail the shared handoff validator.**

Three code facts make this a certainty, not a coincidence:

**1. The validator hard-checks every `type: path` input as an existing local, repo-relative path.**
`validate-handoff-schema.ts::validatePathInput` (lines 699–711) runs `validatePathSecurity(value)` (rejects absolute paths; requires the repo-relative allowlist) then `fs.existsSync(resolveRepoPathField(value))`. `resolveRepoPathField` (`paths.ts:137–160`) resolves the value against the **monorepo root**, with no notion of "this value targets a different repo on a remote build service."

**2. `root_directory: "/"` is the skill's own convention, and the validator forbids it.**
`deploy-core.ts:182` special-cases `root_directory === "/"` to mean "the repo root" (`configuredBuildRoot = root_directory === "/" ? projectRoot : resolve(...)`), and `"/"` is what Cloudflare Workers Builds expects for "build from repo root." The validator's path-security rule rejects `"/"` outright as "not repo-relative."

**3. `output_dir` is irreconcilable — it is written *verbatim* into the generated `wrangler.jsonc`.**
`deploy-core.ts:249` passes `config.worker.output_dir` as `assetsDirectory`, and `cf-workers-deploy/index.ts:105` writes `assets.directory: input.assetsDirectory` with **no basename, no transformation**. So `output_dir` must be exactly `"dist"` to be correct on Cloudflare's clone. But `"dist"` fails the validator's existence check (resolved to `<monorepo>/dist`, which does not exist), and any repo-relative value that *would* exist locally (e.g. `website/dist`, `.temp/<checkout>/dist`) is then written verbatim into `wrangler.jsonc` and is **wrong** inside Cloudflare's clone. No single value is simultaneously a valid local folder and a valid Cloudflare descriptor.

Compounding the mislabel: because they are `type: path`, `requiresVerification` (`validate-handoff-schema.ts:803–805`, "`type: path` or `source: deliverable`") forces both fields into `verified_inputs`, so the orchestrator is additionally required to "verify" descriptors it cannot meaningfully verify.

## Scope Of The Framework Problem

In scope:

- The `type: path` declarations for `root_directory` and `output_dir` in the `dev-cf-workers-deploy` `prep` (and, by inspection, `bring_up`/`go_live`) variants.
- The absence of any input-type the validator recognizes as a **non-local descriptor** exempt from local-existence and repo-relative checks.
- The resulting inability to dispatch `deployment-prep` through the canonical spawn lane at all.

Out of scope:

- `project_root`. It genuinely *is* a local path; `type: path` is correct for it. The `project_root` error is resolvable operator-side by placing the deploy checkout at a repo-relative location (e.g. under `.temp/`) — it is a workaround for a real path, not a mistyped field.
- Any consumer-app remediation, the specific worker/account/zone chosen, and the monorepo-vs-dedicated-repo decision (none of which cause this).

## Recommended Direction

A **design fork for the framework owner**. The immediate fix is small and unambiguous; the general fix is worth considering.

**(a) Retype the descriptors — immediate, correct.**
Change `output_dir` and `root_directory` from `type: path` to `type: string` in the `dev-cf-workers-deploy` input manifest. They are descriptors consumed as strings; `validateStringInput` (non-empty) is the honest check. This alone unblocks dispatch, keeps the canonical lane and audit trail, and removes them from the forced `verified_inputs` set. Cheap, targeted, semantically true.

**(b) Introduce a descriptor input-type — general hardening.**
Add an input type (e.g. `descriptor`, or a `local: false` flag on `path`) that the validator recognizes as a non-local value and does **not** existence-check or repo-relative-check. This protects every future skill that must carry values meaningful only on a remote service (build subdirs, asset dirs, remote branch names). More work; pays off if remote-descriptor inputs recur.

**Recommended: (a) now, (b) if a second skill ever needs a remote descriptor.** Do **not** "fix" this by relaxing the `type: path` existence check globally — that check is load-bearing for real local inputs and must stay strict. The fix is to stop *mislabeling* descriptors as paths, not to weaken the guard.

## Acceptance Criteria

- [ ] Dispatching `dev-cf-workers-deploy` `prep` with the skill's documented values (`root_directory: "/"`, `output_dir: "dist"`) passes handoff schema validation.
- [ ] `root_directory` and `output_dir` are no longer subject to local-existence or repo-relative path checks, because their declared type reflects that they are descriptors.
- [ ] `project_root` remains `type: path` (it is a real local path) and continues to be existence-checked.
- [ ] The `type: path` existence + repo-relative guard is unchanged for all genuinely-local inputs across every skill.
- [ ] A regression test asserts that a prep handoff carrying `root_directory: "/"` and `output_dir: "dist"` validates, and that a `project_root` pointing at a non-existent local path still fails.

## Constraints And Exclusions

- Do not relax or remove the generic `type: path` existence/repo-relative check. It is correct for local inputs; only the *labeling* of these two fields is wrong.
- Do not resolve this by having the orchestrator fabricate a local folder (e.g. an empty `<monorepo>/dist`) to satisfy the check — that trades a hard stop for a dishonest pass and would push a wrong `assets.directory` into production `wrangler.jsonc`.
- Do not fold `project_root` into this fix; it is a real path and its handling is operator-side placement, not a type change.
- No consumer-app remediation belongs in this issue.

## Sanitized Evidence Summary

- The `dev-cf-workers-deploy` `prep` variant declares `output_dir` and `root_directory` as `type: path`. Their only-correct Cloudflare values are `"dist"` and `"/"`.
- `validateHandoffSchema(filled_prep_handoff, 'dev-cf-workers-deploy')` returned `valid: false` with: `project_root` "absolute Windows paths not allowed"; `output_dir` "references non-existent file: dist"; `root_directory` "must be repo-relative".
- `output_dir` is provably irreconcilable: `deploy-core.ts:249` → `assetsDirectory: config.worker.output_dir`; `cf-workers-deploy/index.ts:105` → `assets.directory: input.assetsDirectory` verbatim. The value that passes the validator (a local, existing folder) is the value that breaks the Cloudflare build, and vice-versa.
- Approach-independent: verified that the monorepo configuration trips `output_dir` identically, and the dedicated-repo configuration trips `project_root` (absolute) *and* `output_dir`. No configuration escapes the `output_dir` contradiction.
- No deploy was attempted and no artifact was shipped; the phase simply cannot cross the dispatch gate. The GitHub repo created during the attempt is correct and independent of this defect.

## Framework Context Anchors

### Skills

- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — input manifest; `prep` variant declares `output_dir` and `root_directory` as `type: path` (the mistyped fields), and `project_root` as `type: path` (correctly)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `configuredBuildRoot` special-cases `root_directory === "/"` (line 182); `assetsDirectory: config.worker.output_dir` (line 249)
- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` — `renderWorkersStaticAssetsConfig`; `assets.directory: input.assetsDirectory` written verbatim, no basename (line 105)

### Documentation

- `.claude/docs/reference-index.md` — primary lookup surface; rows for `dev-cf-workers-deploy` and the handoff validator
- `.claude/docs/framework-overview.md` — canonical spawn lane; "PreToolUse validate the handoff… before the forked worker runs" (line 252)
- `.claude/docs/llm-context.md` — handoff / input-manifest / `verified_inputs` vocabulary

### Workflow

- None consulted for this report.

### Hooks / Validation

- `.claude/hooks/validation/validate-handoff-schema.ts` — `validatePathInput` existence + path-security check (lines 699–711); `requiresVerification` = `type: path` or `source: deliverable` (lines 803–805)
- `.claude/hooks/infrastructure/paths.ts` — `resolveRepoPathField` resolves input path values against the monorepo root (lines 137–160)
- `.claude/hooks/infrastructure/path-security.ts` — the repo-relative allowlist / absolute-path rejection whose messages appear in the observed errors (cited from runtime output, not line-read)

### Principles

- None consulted for this report.

### Root Artifacts

- None — no schema or root artifact is implicated; this is an input-type declaration defect.

## Doc/Code Tensions

1. **The skill's Purpose prose treats `root_directory`/`output_dir` as Cloudflare Workers Builds parameters, while the input manifest types them as local filesystem paths.** The prose is right about what they are; the manifest type is wrong. Resolved framework term: this is an **input-type mismatch** (descriptor mistyped as path), not a path-resolution bug — `resolveRepoPathField` behaves correctly for a real local path; it is simply being handed a value that was never a local path.

2. **`validation`/deterministic-verification doctrine says the handoff gate protects dispatch from bad inputs, yet here the gate rejects a skill's canonical good inputs.** The doctrine is sound; it is being applied through a mislabel. The gate is not too strict — it is pointed at the wrong kind of value.

3. **`deploy-core.ts` special-cases `root_directory === "/"` as a first-class supported value, while `path-security` forbids `"/"` as "not repo-relative."** The same string is simultaneously the skill's documented input and a validator-forbidden value — the clearest single symptom that the two layers disagree about what the field *is*.
