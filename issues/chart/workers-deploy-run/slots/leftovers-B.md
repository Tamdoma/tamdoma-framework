# Slot B: leftovers

Evidence inspected 2026-10-16. Paths below are relative to the repository root. No other slots' returns were read.

## 1. #176 output_dir: settled, implementation detail

Keep repo-clone-relative semantics. State both examples explicitly: `repo_subdirectory: /` with `output_dir: dist`, and `repo_subdirectory: website` with `output_dir: website/dist`; Wrangler's assets directory becomes `dist` in the second case. Do not add alternate interpretation or guessing.

Evidence: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:330-350` normalizes the subdirectory and computes its relative assets path. `kit/quickref.md:44-45` currently shows the valid root case, so it needs an additional subdirectory example, not a correction to `website/dist` in isolation. `.claude/workspaces/website/blueprints/local-business-website.md:1056-1057` now has generic placeholders, not literal `dist`; make their relationship explicit in the seed instructions. The intake describes a consumer's bad concrete seed, not the current template verbatim.

`CHART.md` Off route cites `kit/emit-deploy-config.md`; the actual procedure is `subroutines/prep/emit-deploy-config.md`. Correct that pointer during handoff preparation. No operator decision remains about path meaning.

## 2. #177 registry and errors: settled, implementation details

Prep must validate the same registry schema used downstream and resolve the selected account before writing config or completing its checkpoint. Reject a missing/invalid `workers_dev_subdomain` and a `workers_dev_url` inconsistent with the selected account and worker. Check the URL as an HTTPS origin with the expected hostname, allowing only harmless URL normalization such as a trailing slash, not another host or path. Keep one derived-host rule.

Evidence: `data/deploy-accounts.schema.json:13,20` requires the field but currently accepts any string; `scripts/deploy-core.ts:707-708` reads that registry downstream, while `runPrep:1865-1912` does not perform the equivalent read. `projectConfigFromPrep:399` persists the supplied URL; `:1064` already constructs the expected Worker/account hostname. All these paths are under `.claude/skills/dev-cf-workers-deploy/`.

Use the existing typed config-error pattern (`deploy-core.ts:694-703`) for registry YAML/schema failures, with the registry path and validation detail. The generic `readYaml:242-246` currently throws outside that pattern. `writeFailure:217-239` atomically writes a run-tagged error, but the prep catch at `:1929-1931` only writes `DeployHalt`; that explains why an untyped schema failure leaves an earlier error visible. A new typed failure must replace the old artifact. A successful rerun must clear or otherwise explicitly supersede the old current-error artifact, with proof using the run ID rather than treating file existence as current failure. These are evidence-lifecycle details, not an operator fork.

Account lookup and secret resolution are currently coupled (`scripts/libraries/env-resolver.ts:5-17`). Reuse or factor the selected-entry lookup as needed; do not make registry-shape validation depend on an unnecessary remote call. This does not relax any existing mutation-time credential checks.

## 3. #251 zone_id: outcome settled; legacy-value handling needs a small compatibility decision

A real zone is not a prep prerequisite. Persist explicit `null` for no zone, and require a real, validated zone before go-live's zone-dependent operations. Update types, schemas, admission manifests and intake together. Keep absence distinct from a string. Evidence: `scripts/libraries/contracts.ts:101,269`, `data/project-deploy.schema.json:21,40`, `data/deploy-handoff.schema.json:57,81`, `deploy-core.ts:401` currently require/copy a string. `deploy-core.ts:3077-3084` passes it into client/rollback/DNS work. The go-live check belongs before that work and before any earlier publishing action that could mutate the deployed site, consistent with Taken 4a.

The remaining decision is existing placeholder compatibility:

- **O1, recommended: narrowly recognize absent legacy values at the config/prep boundary.** Map null, omitted legacy input, empty values and the documented `UNSET_*` sentinel class to null; report the normalization in evidence, and persist null on the next authorized config write. Reject other malformed strings. Cost: a small, explicit compatibility rule. Benefit: existing preview projects resume without manual edits while go-live still refuses an absent zone.
- **O2: strict new contract, typed stop on every old placeholder.** Tell the operator to replace it with null and rerun. Smaller parser, but introduces a repair step for precisely the existing projects the intake identifies.

Do not silently guess a zone from a hostname or automatically create one. That adds account/domain selection and external mutations not requested here. The intake's local patch normalized placeholders (`INTAKE.md:132-138`); that is evidence of compatibility need, not itself an operator-approved migration policy. The choice should be recorded before handing off.

## 4. #254 YAML comments: material scope choice remains

The loss is real: `.claude/skills/_shared/libraries/atomic-write/index.ts:37-39` serializes an object with `js-yaml.dump`; deploy-core reads parsed values and rewrites the complete config at `:1912` and subsequent persistence helpers (`:719-756`). Comments are not retained in that representation.

- **O1, recommended for this chart: keep deploy.yaml machine-written and explicitly exclude comment preservation.** Preserve declared config values/owned regions; operator explanations belong in a non-generated document. Cost: comments still disappear, so the intake side observation must be marked excluded, not fixed. This keeps the deployment repair focused.
- **O2: preserve comments through every deploy.yaml update using a document-aware edit path.** This preserves operator annotations but requires coverage of prep, review, bring-up and go-live writers, including deleted or replaced nodes. Fixing prep alone would lose them on the next write. Do not change the shared serializer for unrelated callers as incidental work.

The chart destination does not promise comment retention. However, an explicit disposition is needed because #254 reports it and no Taken decision addresses it. It is not merely an invisible formatting choice if the comments are operator-authored information.

## 5. #254 own Worker main: settled for the reported use

Do not preserve an arbitrary Worker entry in the static config. The reported Worker supplied headers; the settled header owner replaces that behavior with asset policy and separately proves review serving. Static config intentionally contains only the rendered assets fields (`deploy-core.ts:626-638`); review deliberately introduces the owned wrapper and Worker-first routing (`:651-659`), and review-off rejects residual Worker routing (`:2758-2772`). EmDash retains its separate runtime path.

No material operator decision remains for the reported header-only Worker. Supporting unrelated custom business logic in a site's Worker would be a separate runtime contract outside this chart. Do not describe that broader preservation as delivered by the headers fix, and do not infer new Worker support from the side observation.
