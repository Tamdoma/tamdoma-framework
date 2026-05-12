# Position

The planning brief is directionally right: Hyperframes should enter Tamdoma as a first-class `pitch` workspace with a client-pitch blueprint, a rendering-oriented `dev-create-pitch` skill, a writing-owned `write-draft-pitch-copy` skill, and a loosened `integrations/` umbrella. The issue should proceed, but the synthesis must tighten two contracts before implementation planning: the integration runtime code must be generalized alongside the docs, and the blueprint must keep cross-skill ownership at the phase/handoff layer rather than letting a development skill invoke a writing skill internally.

The strongest architectural choice in the brief is treating the pitch workflow as a workspace plus blueprint rather than a one-off script. Workspaces are framework-owned project packages, runtime state belongs under `.spec/workspaces/<name>/`, and blueprints are the ordered phase playbooks that invoke skills through the orchestrator (`.claude/docs/framework-overview.md`) (`.claude/docs/architecture.md`). A `pitch` workspace with `scope: named` also matches the live `seo`, `website`, and `landing-pages` manifest shape.

The second strong choice is separating pitch copy from pitch rendering. The framework's skill naming and domain model already reserve `write-*` for content drafting and `dev-*` for development/build work (`.claude/docs/naming-convention.md`) (`.claude/workflow/orchestrator.md`). `write-draft-pitch-copy` should own Wiebe-toned narration and page copy; `dev-create-pitch` should consume approved copy artifacts and own composition, render orchestration, assembly, and publish safety.

The main correction is that loosening `integrations/docs/README.md` is not enough. The live config loader requires `profiles` and `agent_api`; the registry imports `integrations/<slug>/index.ts` whenever `config.yaml` exists; and `integrations:verify` requires `doctor`, `project`, `pull`, `resolve`, `commands/`, and `index.ts`. A Hyperframes integration with `config.yaml` plus README but no HTTP-runner module will fail before any pitch skill can use it. The plan must explicitly include updates to `integrations/_internal/config.ts`, `integrations/_internal/types.ts`, `integrations/_internal/registry.ts`, `integrations/_runner.ts` as needed, `integrations/verify.ts`, and integration tests, using a discriminated contract such as `kind: http-runner | cli-shellout` rather than optional fields that accidentally recreate fallback behavior.

The other correction is skill delegation shape. Framework skills are invoked by the orchestrator through a Task handoff, and subroutines are leaf executors inside their owning skill (`.claude/workflow/orchestrator.md`) (`.claude/workflow/skill-shape-contract.md`). `dev-create-pitch` should not spawn or simulate `write-draft-pitch-copy`. The blueprint should include a writing phase that produces copy/narration artifacts, followed by development phases or targeted `dev-create-pitch` subroutines that consume those artifacts.

# Recommended Direction

Proceed with the plan, with these synthesis decisions locked:

1. Keep `.claude/workspaces/pitch/manifest.yaml` flat and `scope: named`, matching the existing workspace package model (`.claude/docs/framework-overview.md`) (`.claude/docs/architecture.md`).
2. Use `client-pitch-presentation` as the first blueprint and model the workflow as phase-governed handoffs: setup/source discovery, outline checkpoint, pitch copy, composition checkpoint, render, assembly, and deploy handoff (`.claude/workflow/orchestrator.md`).
3. Keep `write-draft-pitch-copy` as the only owner of conversion copy and TTS-friendly narration text; promote the Wiebe methodology and humanizer contract to shared libraries only because pitch becomes the third consumer (`.claude/docs/creating-components.md`).
4. Keep `dev-create-pitch` as the owner of Hyperframes composition, local render shellout, Tailwind token bridging, staged publish, and deploy-handoff building. Its subroutine IDs should be exactly two segments, and `composition/<name>` is acceptable if `_shared/subroutines/README.md` is updated to describe the new partition (`.claude/workflow/skill-shape-contract.md`).
5. Rewrite the integration contract as a real discriminated union in docs and code. HTTP-runner integrations keep `profiles`, `agent_api`, `index.ts`, and command maps; CLI-shellout integrations require only their declared shellout setup, config, README, secret-env doc, and any local verification hooks that apply.
6. Add root package and operator setup requirements only after verifying the actual Hyperframes package/version during implementation. The plan should pin the version, but the implementation plan should make package identity verification an explicit first step.
7. Extend `dev-cf-pages-deploy` only through a mode discriminator and narrow pitch-mode subroutines. The existing satellite-network deploy path and its required inputs must remain unchanged.
8. Keep atomic staged publish and the billable-boundary gate as required acceptance criteria. They prevent partial re-runs from replacing a known-good pitch and prevent accidental paid synthesis loops.
9. Keep the browser-policy exception documented, but verify whether implementation code introduces scanner-visible `puppeteer` or `playwright` strings in skills, hooks, workflow, or skill scripts. The default browser scanner does not treat a prose exception as an automatic allowlist (`.claude/docs/browser-default.md`).

My recommendation is a "yes, with contract hardening" planning outcome. The plan should not shrink the user-facing goal, but it should promote the integration-code changes from a possible verification tweak to a first-order workstream.

# Risks

**High: CLI-shellout integration fails registry verification.** The current integration runtime assumes every discovered config has an HTTP-runner module. If synthesis leaves `integrations/hyperframes/` as docs-only while keeping `config.yaml`, `bun run integrations:verify` will fail and the integration will not be discoverable.

**High: Cross-skill ownership gets blurred.** If `dev-create-pitch` internally calls or recreates `write-draft-pitch-copy`, the framework loses its phase-governed handoff boundary. That would also make checkpoints, logs, and retry behavior harder to reason about.

**Medium: Deploy-mode broadening can regress satellite networks.** `dev-cf-pages-deploy` is currently satellite-specific. The implementation plan must preserve the existing `phases/per-site` path and add pitch mode as a discriminated variant, not as optional satellite fields.

**Medium: Shared-library promotion can break existing fixture paths.** The humanizer contract is referenced from subroutines, kit indexes, and a fixture verifier script. The implementation plan needs a full `rg`-driven path migration plus the backlink portfolio fixture suite.

**Medium: Browser-policy exception may be recorded in the wrong place.** The policy asks exception records to remain visible in owning issue or blueprint context, while the scanner only mechanically skips docs and selected paths (`.claude/docs/browser-default.md`). The implementation plan should keep browser-engine references out of scanned skill text where possible and add scanner support only if live code genuinely requires it.

**Low: The blueprint could over-checkpoint.** Four checkpoints are useful for pitch quality, but disabling them all must still produce a deterministic run. The config schema should define checkpoint policy as data and the blueprint should document what each gate protects.

# Simpler Alternative

If implementation risk needs to be reduced, cut only the deployment extension from v1: produce a verified local Astro pitch artifact with Hyperframes clips, copy, narration, noindex headers, and atomic local publish under the pitch workspace, then add the `dev-cf-pages-deploy` pitch lane as a follow-up issue. This is less complete than the requested outcome, so it should be the fallback schedule choice, not the primary plan.

I would not simplify by dropping the integration-contract loosening. Hyperframes is valuable precisely because it exposes that `integrations/` currently means "HTTP runner" in both docs and code; leaving that mismatch unresolved would make the new integration brittle.

# Checklist

- [ ] In synthesis, add `integrations/_internal/config.ts`, `integrations/_internal/types.ts`, `integrations/_internal/registry.ts`, `integrations/_runner.ts` if needed, `integrations/verify.ts`, and integration tests to the required implementation surfaces.
- [ ] Define an explicit integration discriminator, preferably `kind: http-runner | cli-shellout`, and make config parsing a discriminated union rather than a loose optional object.
- [ ] Keep existing `lens` and `seo-spider` configs valid as `http-runner` integrations or migrate them in the same implementation pass.
- [ ] Make `integrations:verify` validate HTTP-runner modules only for HTTP-runner integrations and validate CLI-shellout setup docs/config only for CLI-shellout integrations.
- [ ] Make the blueprint, not `dev-create-pitch`, sequence `write-draft-pitch-copy` before render/assembly work.
- [ ] Require `dev-create-pitch` handoffs to consume approved copy/narration artifact paths produced by `write-draft-pitch-copy`.
- [ ] Use `composition/<name>` as the pitch-specific partition and update `_shared/subroutines/README.md` to register the partition.
- [ ] Keep `dev-cf-pages-deploy` satellite inputs required for satellite mode and add pitch requirements under a `deploy_mode == "pitch"` variant.
- [ ] Verify package identity and exact Hyperframes CLI command before pinning the dependency or documenting operator setup.
- [ ] Promote Wiebe methodology and the humanizer contract with a complete reference migration, then run the landing-copy manifest check and backlink validation fixture verifier.
- [ ] Preserve no `robots.txt` mutation in v1; enforce noindex/nofollow through page meta and `_headers`.
- [ ] Preserve staged publish semantics: render into staging, swap only after full success, quarantine failed staging, leave previous live pitch untouched.
- [ ] Preserve the ElevenLabs billable-boundary gate before the first paid synthesis call.
- [ ] Update `.claude/docs/reference-index.md` for every new, moved, or behaviorally changed framework surface.
- [ ] Verify with `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run integrations:verify`, `bun run framework:verify`, integration tests, and the relevant skill fixture suites.

## Rebuttal Addendum

Claude and I agree on the main architecture: this issue should stay whole, the load-bearing contract changes should land before the pitch pipeline consumes them, pitch copy should be a first-class `write-*` skill, and Hyperframes belongs under `integrations/` as a CLI-shellout-shaped bridge. I support Claude's sequencing emphasis. It is the right way to avoid building the pitch workflow on top of contracts that still only support the old HTTP-runner shape.

My first pushback is that Claude still understates the live integration-code blast radius. Claude names `integrations/verify.ts`, but the current runtime also hard-requires HTTP-runner structure in `integrations/_internal/config.ts` and `integrations/_internal/registry.ts`: config validation requires `profiles` and `agent_api`, and registry loading imports `index.ts` for every integration directory with a `config.yaml`. The synthesis should therefore make the discriminated integration shape a code contract, not just a verifier relaxation. The required implementation surfaces should include `integrations/_internal/config.ts`, `integrations/_internal/types.ts`, `integrations/_internal/registry.ts`, likely `_runner.ts`, `integrations/verify.ts`, and integration tests. This follows the framework's own integration ownership model, where root `integrations/` is auto-discovered and validated by runtime code, not docs alone (`.claude/docs/architecture.md`).

My second pushback is on Claude's proposed `deploy_mode` default. Claude recommends defaulting missing `deploy_mode` to `satellite` to preserve existing calls. That is a compatibility shortcut, but it creates hidden behavior in a newly generalized deploy contract. The cleaner plan is to make `deploy_mode` required and update existing satellite-network handoffs or the blueprint/handoff generator to pass `deploy_mode: satellite` explicitly. Input manifests exist so the orchestrator and hooks can reject missing required inputs instead of silently selecting a mode (`.claude/docs/input-manifests.md`). This is a small migration cost now and a much better invariant later.

My third clarification is about cross-skill ownership. Claude says `dev-create-pitch` composition subroutines invoke `write-draft-pitch-copy` through the orchestrator handoff lane. I agree with the intent, but the wording risks violating the subroutine leaf-executor rule. Subroutines must not spawn another `Task` or dispatch another skill (`.claude/workflow/skill-shape-contract.md`). The blueprint should sequence a `write-draft-pitch-copy` phase before `dev-create-pitch` composition/render phases; `dev-create-pitch` then consumes the approved copy/narration artifact paths. If a later orchestration step needs to build a handoff, that should be owned by the orchestrator or a documented handoff-builder surface, not by a leaf subroutine pretending to be a controller.

I also want to tighten Claude's browser-policy framing. Writing the Hyperframes exception into `.claude/docs/browser-default.md` is necessary for durable policy visibility, but the live scanner skips `.claude/docs/**` and still scans skill markdown, hooks, workflow files, and skill scripts (`.claude/docs/browser-default.md`). So the implementation plan must either keep scanner-visible skill text and scripts free of raw forbidden patterns, or intentionally extend the scanner with a narrow, test-covered exception keyed to the Hyperframes surface. A prose exception alone will not make `framework:verify` pass.

Claude's fallback alternatives are useful as emergency cuts, but synthesis should keep them out of the primary plan. The user explicitly wants Hyperframes under `/integrations/`, wants the deploy path to reuse/extend `dev-cf-pages-deploy`, and wants the writing discipline promoted. The primary plan should therefore retain the full scope and reduce risk by ordering and verification, not by pre-authorizing a smaller architecture.

Net: Claude's position mostly converges with mine. The merged plan should adopt Claude's prerequisite ordering and detailed pitch-pipeline shape, while incorporating Codex's stricter requirements for explicit integration runtime changes, explicit `deploy_mode`, blueprint-owned cross-skill sequencing, and scanner-aware browser-policy verification.

### Rebuttal of Claude's Rebuttal

Claude's rebuttal adopts the important corrections: the integration change becomes a runtime-code discriminated union, `write-draft-pitch-copy` moves to a blueprint-owned phase, the `invoke/dev-cf-pages-deploy` subroutine becomes a handoff-builder surface instead of a sibling-skill dispatcher, package identity is verified before pinning, and browser-policy verification becomes scanner-aware. That closes the substantive disagreement. What remains is synthesis polish, not a new architectural fork.

I have one remaining objection to Claude's compatibility framing for `kind`. Claude proposes defaulting missing `kind` to `http-runner` so `lens` and `seo-spider` continue without migration. That is acceptable only as a temporary parser bridge during the implementation pass. The final checked-in configs should include explicit `kind: http-runner` for `lens` and `seo-spider`, and `kind: cli-shellout` for Hyperframes. Otherwise the same hidden-default problem I raised for `deploy_mode` reappears in the integration layer. The framework's integration auto-discovery is runtime-enforced code, so the discriminator should be visible in every config file that participates in that runtime (`.claude/docs/architecture.md`).

I also want to sharpen Claude's browser-scanner mitigation. Avoiding literal forbidden words in skill text can reduce false positives, but the implementation should not rely on wording games. If a real Hyperframes integration surface is scanner-visible and legitimately requires an exception, the scanner should receive a narrow test-covered exception keyed to that surface. The documented exception block records the policy decision; the scanner change, if needed, makes the policy executable. That keeps `framework:verify` honest instead of teaching authors to write around it (`.claude/docs/browser-default.md`).

On `deploy_mode`, Claude's rebuttal accepts explicit phase ownership but does not explicitly retract the default-to-satellite suggestion from the independent position. Synthesis should choose the stricter Codex version: add `deploy_mode` as a required input and update every existing satellite-network handoff producer or blueprint-derived handoff to pass `deploy_mode: satellite`. The manifest and hook contract exists to make required runtime states explicit, not inferred (`.claude/docs/input-manifests.md`).

I agree with Claude's fallback catalog as historical safety notes, but the merged plan should not promote those fallbacks into primary branches. The user chose the full shape: root `integrations/`, shared library promotion, deploy-skill extension, and a sibling writing skill. Fallbacks belong in a "if a prerequisite balloons" section, while the main decision remains one full-scope path.

Final synthesis guidance: adopt Claude's detailed merged structure, but lock these three Codex refinements into the decision brief: explicit `kind` in all integration configs after migration, explicit `deploy_mode` in all deploy handoffs, and executable scanner support for the Hyperframes browser exception if the scanner sees the surface.

## Addendum: Response to Folder-Grouped Integration Shapes

Claude's addendum captures the tradeoff fairly: splitting integrations into `api/` and `cli/` folders is technically possible, and the operator-discoverability argument is real. A human browsing `integrations/api/` and `integrations/cli/` would understand the two shapes faster than a human opening each `config.yaml`. That is a genuine strength of the user's idea.

I do not recommend the full folder migration for v1. The better plan is to adopt the conceptual split while keeping product identity stable at `integrations/<slug>/`: require explicit `kind: http-runner | cli-shellout` in every integration config, split the docs by shape, and split `_internal/` runner helpers by shape only where the implementation benefits from it. In short: split the contracts and machinery, not the integration roots.

My first reason is that the current architecture docs explicitly describe direct-child auto-discovery: `loadRegistry()` scans `integrations/`, finds directories with `config.yaml`, imports `integrations/<slug>/index.ts`, and keys the registry by directory slug (`.claude/docs/architecture.md`). That is not an unchangeable law, but it means the folder split is a framework-shape migration, not merely a cleaner local refactor. The implementation would have to update docs, verifier assumptions, tests, imports, package scripts, and integration prose that currently names `integrations/lens/` or `integrations/seo-spider/`.

My second reason is product identity. `lens`, `seo-spider`, and `hyperframes` are integration identities; `http-runner` and `cli-shellout` are execution shapes. If the path becomes `integrations/api/lens/`, callers now need to know both product and shape to locate code. If `_runner.ts` keeps the existing command shape (`bun integrations/_runner.ts lens doctor`), the visible path split does not actually simplify the command model; the registry still needs a cross-kind slug index. If the command shape changes to include kind (`api lens doctor`), the operator-facing scripts and docs get noisier. The discriminator keeps the human command and artifact identity stable while still making the execution contract explicit.

My third reason is future shape pressure. A third shape such as MCP, local service bridge, native binary, or dual-mode tool extends more cleanly as another discriminator branch than as another top-level taxonomy under `integrations/`. More importantly, a single product can plausibly grow both HTTP and CLI surfaces. Folder grouping forces "which shelf does this product live on?" while a discriminated config can say exactly which runner shape this integration uses today, and can later grow a structured multi-surface config if a real dual-mode integration appears.

Claude asks whether the live machinery has a blocker it missed. I see no hard blocker, but I see one extra cost: test fixtures and internal imports currently assume `../lens/index`, `integrations/<slug>/commands/*`, `.temp/integrations/<slug>/...`, and doc paths like `integrations/seo-spider/docs/...`. Some of those can stay slug-only, some would move, and the mixed result is easy to make inconsistent. That is exactly the kind of churn where the folder split can look simpler in a diagram but become harder to verify in code.

Claude also asks whether the framework docs commit to flat shape. They commit to the current flat integration shape as current behavior, not as a permanent design principle. So the user idea is allowed. But the surrounding framework idiom is flat identity plus encoded kind: skills use prefixes, workspaces use flat package names, and integration docs already define `integration: <slug>` as the identity field (`.claude/docs/framework-overview.md`) (`.claude/docs/naming-convention.md`). Keeping `integrations/<slug>/` and requiring explicit `kind` matches that idiom better.

The hybrid is the right landing zone:

- Keep integration roots flat: `integrations/lens/`, `integrations/seo-spider/`, `integrations/hyperframes/`.
- Require explicit `kind` in every checked-in config: `kind: http-runner` for Lens and SEO Spider, `kind: cli-shellout` for Hyperframes. No final default.
- Rename the conceptual shapes to match runtime behavior: `http-runner` and `cli-shellout`, not generic `api` and `cli`. The existing HTTP shape is specifically runner-managed app API session exchange, not every possible API integration.
- Split docs into shape-specific pages such as `integrations/docs/http-runner.md` and `integrations/docs/cli-shellout.md`, with `integrations/docs/README.md` as the overview.
- Split internals only where there is real ownership separation: for example `_internal/http-runner/profile.ts`, `_internal/http-runner/session.ts`, `_internal/cli-shellout/config.ts`, with shared slug/status parsing kept in `_internal/`.
- Make `loadRegistry`, `loadIntegrationConfig`, and `verify.ts` dispatch on explicit `kind`, with tests covering both shapes and rejecting missing `kind` after the migration bridge is removed.

This preserves the reasonability win the user is after: an implementer can reason about HTTP-runner integrations separately from CLI-shellout integrations. It avoids the higher-risk part: moving every product folder under a taxonomy that may be too narrow once a third integration shape lands.

Net recommendation: accept the user's premise that integrations need a clearer API-vs-CLI mental split, but implement it as explicit discriminated contracts plus shape-specific docs/internal modules. Do not physically move `lens` and `seo-spider` under `integrations/api/` for v1 unless the user explicitly decides that path-level discoverability is worth the migration churn.

## Addendum Log

- 2026-05-12: Codex wrote the independent planning position from `planning/plan.md`, framework docs, and live repo surfaces without reading `planning/claude.md`.
- 2026-05-12: Codex wrote the planning rebuttal addendum after reading `planning/claude.md`'s independent position only, stopping before Claude's rebuttal section.
- 2026-05-12: Codex wrote an explicit second-round rebuttal after the user requested a rebuttal of Claude's rebuttal.
- 2026-05-12: Codex checked Claude's folder-grouped integration-shapes addendum. Recommendation: adopt the user's API-vs-CLI reasoning split as explicit `kind` contracts plus shape-specific docs/internal modules, but keep integration roots flat at `integrations/<slug>/` for v1.
